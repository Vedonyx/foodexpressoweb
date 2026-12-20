'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import type { Session } from '@supabase/supabase-js';
import type { State } from './model';
import { supabase } from './supabase';

export type FoodRole = 'customer' | 'admin' | 'rider';
type Snapshot = State & { role: FoodRole };
type Entity = { id: string };
type Change = { table: string; id: string; before: unknown; after: unknown };
const entityTables = ['products','orders','customers','subscriptions','coupons','automations','activity','leads','fleet'] as const;
const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

function diff(before: State, after: State): Change[] {
  const changes: Change[] = [];
  const add = (table: string, id: string, oldValue: unknown, newValue: unknown) => {
    if (!equal(oldValue, newValue)) changes.push({table,id,before:oldValue??null,after:newValue??null});
  };
  for (const table of entityTables) {
    const oldRows = new Map((before[table]??[] as Entity[]).map(row => [row.id,row]));
    const newRows = new Map((after[table]??[] as Entity[]).map(row => [row.id,row]));
    for (const id of new Set([...oldRows.keys(),...newRows.keys()])) add(table,id,oldRows.get(id),newRows.get(id));
  }
  add('profile',before.profile.id,{...before.profile,cart:before.cart,favourites:before.favourites},{...after.profile,cart:after.cart,favourites:after.favourites});
  add('settings','global',before.settings,after.settings);
  for (const id of new Set([...Object.keys(before.assignments??{}),...Object.keys(after.assignments??{})]))
    add('assignments',id,before.assignments?.[id],after.assignments?.[id]);
  return changes;
}

export function useFoodState(expectedRole: FoodRole) {
  const [session,setSession] = useState<Session|null>(null);
  const [checking,setChecking] = useState(true);
  const [state,setRemote] = useState<Snapshot|null>(null);
  const [error,setError] = useState('');
  const [busy,setBusy] = useState(false);
  const current = useRef<Snapshot|null>(null);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const pending = useRef(0);
  const generation = useRef(0);
  const userId = session?.user.id;
  const adopt = useCallback((data: Snapshot) => { current.current=data; setRemote(data); },[]);
  useEffect(() => {
    let active=true;
    supabase.auth.getSession().then(({data,error}) => {
      if (!active) return;
      if(error) setError(error.message);
      setSession(data.session); setChecking(false);
    });
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,next)=>{
      if(active){setSession(next);setChecking(false);}
    });
    return ()=>{active=false;subscription.unsubscribe();};
  },[]);
  const refresh = useCallback(async (force=false) => {
    if(!userId || (!force && pending.current)) return;
    const version=generation.current;
    try {
      const {data,error}=await supabase.rpc('fe_snapshot');
      if(error) throw error;
      if(version!==generation.current || (!force && pending.current)) return;
      const next=data as Snapshot;
      if(next.role!==expectedRole){
        setError('This account is not authorized for this app.');
        await supabase.auth.signOut();
        return;
      }
      if(!equal(current.current,next)) adopt(next);
      setError('');
    } catch(e) { if(version===generation.current) setError(e instanceof Error?e.message:String((e as {message?:string})?.message??e)); }
  },[userId,expectedRole,adopt]);
  useEffect(()=>{
    generation.current++;
    current.current=null;setRemote(null);pending.current=0;setBusy(false);queue.current=Promise.resolve();
    if(!userId) return;
    void refresh(true);
    let debounce: ReturnType<typeof setTimeout> | undefined;
    const channel=supabase.channel('food-expresso-'+userId+'-'+expectedRole)
      .on('postgres_changes',{event:'UPDATE',schema:'public',table:'fe_changes'},()=>{
        clearTimeout(debounce); debounce=setTimeout(()=>void refresh(),250);
      });
    let alive=true;
    void supabase.realtime.setAuth(session?.access_token).then(()=>{if(alive)channel.subscribe();});
    const interval=setInterval(()=>void refresh(),6000);
    return ()=>{alive=false;generation.current++;clearTimeout(debounce);clearInterval(interval);void supabase.removeChannel(channel);};
  },[userId,expectedRole,refresh]);
  const save=useCallback((action:SetStateAction<State>):Promise<State|null>=>{
    const base=current.current;
    if(!base) return Promise.resolve(null);
    const version=generation.current;
    pending.current++;setBusy(true);
    const work=async()=>{
      if(version!==generation.current || !current.current) return null;
      const prior=current.current;
      const changes=typeof action==='function'?diff(prior,action(prior)):diff(base,action);
      if(!changes.length) return prior;
      const {data,error}=await supabase.rpc('fe_commit',{changes});
      if(error) throw error;
      if(version!==generation.current) return null;
      const next=data as Snapshot;adopt(next);setError('');
      return next;
    };
    const result=queue.current.then(work).catch(async e=>{
      if(version===generation.current){
        await refresh(true);
        setError(e?.message??'Could not save changes. Please retry.');
      }
      return null;
    }).finally(()=>{
      if(version===generation.current){pending.current--;setBusy(pending.current>0);}
    });
    queue.current=result;
    return result;
  },[adopt,refresh]);
  const setState:Dispatch<SetStateAction<State>>=useCallback(action=>{void save(action);},[save]);
  const signOut=useCallback(async()=>{await supabase.auth.signOut();},[]);
  return {session,checking,state,error,busy,save,setState,refresh,signOut};
}
