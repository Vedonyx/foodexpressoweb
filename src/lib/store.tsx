'use client';
import React,{createContext,useCallback,useContext,useEffect,useState} from 'react';
import type {State,OrderStatus} from './model';
import {transitionOrder,queueMeal} from './domain';
import {useFoodState} from './live-state';
import {SignIn} from './sign-in';
const Context=createContext<null|{
  state:State;
  setState:React.Dispatch<React.SetStateAction<State>>;
  save:(action:React.SetStateAction<State>)=>Promise<State|null>;
  toast:(s:string)=>void;
  log:(s:string,type?:string)=>void;
  addToCart:(id:string)=>void;
  changeQty:(id:string,delta:number)=>void;
  updateOrder:(id:string,status:OrderStatus)=>void;
  reset:()=>void;
  queueSubscriptionMeal:(id:string)=>void;
  signOut:()=>Promise<void>;
}>(null);
export const uid=(prefix:string)=>prefix+'-'+crypto.randomUUID().slice(0,12);
export function StoreProvider({children}:{children:React.ReactNode}){
  const live=useFoodState('customer');
  const {state,setState,save}=live;
  const [message,setMessage]=useState('');
  useEffect(()=>{if(live.error&&state)setMessage(live.error);},[live.error,state]);
  useEffect(()=>{if(!message)return;const t=setTimeout(()=>setMessage(''),5000);return()=>clearTimeout(t);},[message]);
  const toast=useCallback((s:string)=>setMessage(s),[]);
  const log=useCallback((text:string,type='Admin')=>setState(s=>({...s,activity:[{id:uid('ac'),text,time:new Date().toISOString(),type},...s.activity]})),[setState]);
  const changeQty=useCallback((id:string,delta:number)=>setState(s=>{
    const p=s.products.find(x=>x.id===id);
    if(!p||p.archived||!p.available) return delta<0?{...s,cart:s.cart.filter(row=>row.productId!==id)}:s;
    const quantity=Math.max(0,Math.min(20,p.stock,(s.cart.find(row=>row.productId===id)?.quantity??0)+delta));
    return {...s,cart:[...s.cart.filter(row=>row.productId!==id),...(quantity?[{productId:id,quantity}]:[])]};
  }),[setState]);
  const addToCart=useCallback((id:string)=>changeQty(id,1),[changeQty]);
  const updateOrder=useCallback((id:string,status:OrderStatus)=>{
    void save(s=>transitionOrder(s,id,status)).then(result=>{if(result)toast(id+' · '+status);});
  },[save,toast]);
  const queueSubscriptionMeal=useCallback((id:string)=>{
    void save(s=>{const result=queueMeal(s,id,uid('FE').toUpperCase());if(result.error){toast(result.error);return s;}return result.state;});
  },[save,toast]);
  const reset=useCallback(()=>toast('Live database records must be managed individually.'),[toast]);
  if(live.checking||(!state&&live.session&&!live.error))return <main style={{padding:32}}>Connecting to Food Expresso…</main>;
  if(!live.session)return <SignIn role="customer" error={live.error}/>;
  if(!state)return <main style={{padding:32}}><p>{live.error||'Connecting to Food Expresso…'}</p><button onClick={()=>void live.refresh(true)}>Retry</button> <button onClick={()=>void live.signOut()}>Sign out</button></main>;
  return <Context.Provider value={{state,setState,save,toast,log,addToCart,changeQty,updateOrder,reset,queueSubscriptionMeal,signOut:live.signOut}}>
    {children}{message&&<div className="toast" role="status">{message}</div>}
  </Context.Provider>;
}
export function useStore(){const value=useContext(Context);if(!value)throw new Error('StoreProvider missing');return value;}
