'use client';
import { useState } from 'react';
import { supabase, testAccountsEnabled } from './supabase';

export function SignIn({ role, error }: {role:'customer'|'admin';error:string}) {
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [name,setName]=useState('');
  const [register,setRegister]=useState(false);
  const [message,setMessage]=useState('');
  const [working,setWorking]=useState(false);
  async function submit(e:React.FormEvent){
    e.preventDefault();setWorking(true);setMessage('');
    try{
      if(register){
        const {data,error}=await supabase.auth.signUp({email:email.trim(),password,options:{data:{name:name.trim()},emailRedirectTo:window.location.origin}});
        if(error) throw error;
        if(!data.session) setMessage('Check your email to confirm your account, then sign in.');
      }else{
        const {error}=await supabase.auth.signInWithPassword({email:email.trim(),password});
        if(error) throw error;
      }
    }catch(e){ setMessage((e as Error).message); }
    finally{setWorking(false);}
  }
  return <main style={{minHeight:'100vh',display:'grid',placeItems:'center',background:'#fcf7ef',padding:24}}>
    <section style={{width:'100%',maxWidth:440,background:'white',padding:32,borderRadius:24,boxShadow:'0 12px 42px #391a1417'}}>
      <p style={{color:'#a12735',fontWeight:800,letterSpacing:2,margin:'0 0 12px'}}>FOOD EXPRESSO</p>
      <h1 style={{fontSize:32,margin:'0 0 8px'}}>{register?'Create your account':role==='admin'?'Operations sign in':'Welcome back'}</h1>
      <p style={{color:'#706b64'}}> {role==='admin'?'Sign in with your administrator credentials.':'Your meals, saved addresses and orders follow your account.'}</p>
      {testAccountsEnabled&&role==='customer'&&!register&&<div style={{display:'flex',gap:8,overflowX:'auto',padding:'12px 0'}} aria-label="Test customer accounts">
        {Array.from({length:10},(_,i)=>{const id=String(i+1).padStart(2,'0');const account='customer'+id+'@foodexpresso.example.com';return <button key={id} type="button" onClick={()=>setEmail(account)} style={{whiteSpace:'nowrap',padding:'9px 12px',border:'1px solid #e4d3cf',background:email===account?'#fbe4dc':'white',borderRadius:20,cursor:'pointer'}}>Customer {id}</button>;})}
      </div>}
      <form onSubmit={submit} style={{display:'grid',gap:12,marginTop:14}}>
        {register&&<label>Name<input required value={name} onChange={e=>setName(e.target.value)} style={inputStyle}/></label>}
        <label>Email<input type="email" required autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} style={inputStyle}/></label>
        <label>Password<input type="password" minLength={8} required autoComplete={register?'new-password':'current-password'} value={password} onChange={e=>setPassword(e.target.value)} style={inputStyle}/></label>
        {(message||error)&&<p role="status" style={{color:'#a12735',margin:0}}>{message||error}</p>}
        <button disabled={working} style={{border:0,background:'#a12735',color:'white',fontWeight:700,padding:15,borderRadius:28,cursor:'pointer'}}>{working?'Please wait…':register?'Create account':'Sign in'}</button>
      </form>
      {role==='customer'&&<button type="button" onClick={()=>{setMessage('');setRegister(v=>!v);}} style={{marginTop:15,background:'none',border:0,color:'#972336',cursor:'pointer'}}>{register?'Already registered? Sign in':'New here? Create an account'}</button>}
    </section>
  </main>;
}
const inputStyle={display:'block',width:'100%',padding:12,marginTop:6,border:'1px solid #e1d8cf',borderRadius:10,font:'inherit',boxSizing:'border-box' as const};
