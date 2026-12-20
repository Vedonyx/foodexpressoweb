'use client';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { initialState, type State, type OrderStatus } from './model';
import { transitionOrder, queueMeal } from './domain';
const KEY = 'food-expresso-demo-v2';
const Context = createContext<null | {
  state: State;
  setState: React.Dispatch<React.SetStateAction<State>>;
  toast: (s: string) => void;
  log: (s: string, type?: string) => void;
  addToCart: (id: string) => void;
  changeQty: (id: string, delta: number) => void;
  updateOrder: (id: string, status: OrderStatus) => void;
  reset: () => void;
  queueSubscriptionMeal: (id: string) => void;
}>(null);
export const uid = (prefix: string) => `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
function customerLabels(s: State): State {
  const clean = (v: string) =>
    v
      .replace(/\bDemo (workspace|residence|UPI|prepaid meal credit)/gi, '$1')
      .replace(' · no money charged', '');
  return {
    ...s,
    profile: {
      ...s.profile,
      addresses: s.profile.addresses.map((a) => ({ ...a, line: clean(a.line) })),
    },
    orders: s.orders.map((o) => ({ ...o, address: clean(o.address), payment: clean(o.payment) })),
    subscriptions: s.subscriptions.map((a) => ({ ...a, address: clean(a.address) })),
  };
}
export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>(() => customerLabels(initialState()));
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState('');
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.products && parsed.profile && parsed.settings) setState(customerLabels(parsed));
      }
    } catch {}
    setReady(true);
    const sync = (e: StorageEvent) => {
      if (e.key === KEY && e.newValue)
        try {
          setState(customerLabels(JSON.parse(e.newValue)));
        } catch {}
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  useEffect(() => {
    if (ready)
      try {
        localStorage.setItem(KEY, JSON.stringify(state));
      } catch {
        setMessage('Browser storage is full. Changes will last for this session.');
      }
  }, [state, ready]);
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(''), 3600);
    return () => clearTimeout(t);
  }, [message]);
  const toast = useCallback((s: string) => setMessage(s), []);
  const log = useCallback(
    (text: string, type = 'Admin') =>
      setState((s) => ({
        ...s,
        activity: [{ id: uid('ac'), text, time: new Date().toISOString(), type }, ...s.activity].slice(
          0,
          100
        ),
      })),
    []
  );
  const addToCart = useCallback((id: string) => {
    setState((s) => {
      const p = s.products.find((p) => p.id === id);
      if (!p || !p.available || p.archived || p.stock < 1) return s;
      const existing = s.cart.find((r) => r.productId === id);
      if (existing && existing.quantity >= Math.min(p.stock, 20)) return s;
      return {
        ...s,
        cart: existing
          ? s.cart.map((r) => (r.productId === id ? { ...r, quantity: r.quantity + 1 } : r))
          : [...s.cart, { productId: id, quantity: 1 }],
      };
    });
  }, []);
  const changeQty = useCallback(
    (id: string, delta: number) =>
      setState((s) => ({
        ...s,
        cart: s.cart
          .map((r) =>
            r.productId === id
              ? {
                  ...r,
                  quantity: Math.max(
                    0,
                    Math.min(20, s.products.find((p) => p.id === id)?.stock ?? 0, r.quantity + delta)
                  ),
                }
              : r
          )
          .filter((r) => r.quantity > 0),
      })),
    []
  );
  const updateOrder = useCallback(
    (id: string, status: OrderStatus) =>
      setState((s) => {
        const next = transitionOrder(s, id, status);
        if (next === s) return s;
        return {
          ...next,
          activity: [
            {
              id: uid('ac'),
              text: id + ' marked ' + status.toLowerCase() + '.',
              time: new Date().toISOString(),
              type: 'Order',
            },
            ...s.activity,
          ],
        };
      }),
    []
  );
  const queueSubscriptionMeal = useCallback((id: string) => {
    setState((s) => {
      const result = queueMeal(s, id, uid('FE').toUpperCase());
      if (result.error) {
        setMessage(result.error);
        return s;
      }
      setMessage('Meal scheduled. See it in Orders.');
      return {
        ...customerLabels(result.state),
        activity: [
          {
            id: uid('ac'),
            text: result.order?.id + ' queued from ' + id + '.',
            time: new Date().toISOString(),
            type: 'Subscription',
          },
          ...s.activity,
        ],
      };
    });
  }, []);
  const reset = useCallback(() => {
    setState(customerLabels(initialState()));
    toast('Workspace reset.');
  }, [toast]);
  return (
    <Context.Provider
      value={{
        state,
        setState,
        toast,
        log,
        addToCart,
        changeQty,
        updateOrder,
        reset,
        queueSubscriptionMeal,
      }}
    >
      {children}
      {message && (
        <div className="toast" role="status">
          {message}
        </div>
      )}
    </Context.Provider>
  );
}
export function useStore() {
  const c = useContext(Context);
  if (!c) throw new Error('StoreProvider missing');
  return c;
}
