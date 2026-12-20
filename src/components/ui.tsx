'use client';
import {useEffect,useRef} from 'react';
import {X,Plus,Minus,Leaf,Flame,Check,ArrowUpRight} from 'lucide-react';
import {useStore} from '@/lib/store';
import type {Product} from '@/lib/model';
import {money} from '@/lib/domain';
export function Logo({small=false}:{small?:boolean}){return <span className={`logo ${small?'logo-small':''}`} aria-label="Food Expresso"><span>food</span><strong>express<span className="logo-o">o</span><i>.</i></strong></span>;}
export function Modal({title,children,onClose,wide=false}:{title:string;children:React.ReactNode;onClose:()=>void;wide?:boolean}){
 const ref=useRef<HTMLDialogElement>(null);useEffect(()=>{const d=ref.current;d?.showModal();return()=>{d?.close();};},[]);
 return <dialog ref={ref} className={`modal ${wide?'modal-wide':''}`} onCancel={onClose} onClick={e=>{if(e.target===e.currentTarget)onClose();}}><div className="modal-heading"><h2>{title}</h2><button className="icon-button" onClick={onClose} aria-label="Close dialog"><X size={21}/></button></div>{children}</dialog>;
}
export function Veg({veg}:{veg:boolean}){return <span className={`diet-mark ${veg?'veg':'nonveg'}`} aria-label={veg?'Vegetarian':'Non-vegetarian'}><i/></span>;}
export function Quantity({id,quantity}:{id:string;quantity:number}){const{changeQty}=useStore();return <div className="quantity"><button onClick={()=>changeQty(id,-1)} aria-label="Decrease quantity"><Minus size={14}/></button><span>{quantity}</span><button onClick={()=>changeQty(id,1)} aria-label="Increase quantity"><Plus size={14}/></button></div>;}
export function ProductCard({product:p,onOpen,compact=false}:{product:Product;onOpen:()=>void;compact?:boolean}){const{state,addToCart,setState}=useStore();const qty=state.cart.find(c=>c.productId===p.id)?.quantity??0;const favourite=state.favourites.includes(p.id);return <article className={`meal-card ${compact?'compact':''}`}><div className="meal-image"><button className="image-open" onClick={onOpen} aria-label={`View ${p.name}`}><img src={p.image} alt={p.description}/></button>{p.tag&&<span className="meal-tag">{p.tag}</span>}<button className={`favourite ${favourite?'selected':''}`} aria-label={`${favourite?'Unsave':'Save'} ${p.name}`} onClick={()=>setState(s=>({...s,favourites:favourite?s.favourites.filter(id=>id!==p.id):[...s.favourites,p.id]}))}>{favourite?'♥':'♡'}</button></div><div className="meal-body"><div className="meal-meta"><Veg veg={p.veg}/><span>{p.category}</span><span className="meal-spice"><Flame size={12}/>{p.spice}</span></div><button className="meal-name" onClick={onOpen}>{p.name}</button><p>{p.description}</p><div className="meal-bottom"><strong>{money(p.price)}</strong>{!p.available||p.stock===0?<span className="badge muted">Sold out</span>:qty?<Quantity id={p.id} quantity={qty}/>:<button className="add-button" onClick={()=>addToCart(p.id)}>ADD <Plus size={15}/></button>}</div></div></article>;}
export function Empty({icon,title,text,action}:{icon?:React.ReactNode;title:string;text:string;action?:React.ReactNode}){return <div className="empty-state"><div>{icon??<Leaf size={32}/>}</div><h3>{title}</h3><p>{text}</p>{action}</div>;}
export function Badge({children,tone=''}:{children:React.ReactNode;tone?:string}){return <span className={`badge ${tone}`}>{children}</span>;}
export function Field({label,children}:{label:string;children:React.ReactNode}){return <label className="field"><span>{label}</span>{children}</label>;}
export function DownloadButton({onClick,children}:{onClick:()=>void;children:React.ReactNode}){return <button className="button secondary" onClick={onClick}>{children}<ArrowUpRight size={16}/></button>;}
export function CheckItem({children}:{children:React.ReactNode}){return <span className="check-item"><Check size={16}/>{children}</span>;}
