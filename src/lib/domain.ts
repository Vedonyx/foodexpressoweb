import { weeklyExtras, ordered } from './growth.ts';
import type { State, OrderStatus, Order } from './model';
export type TotalsInput = {
  rows: { price: number; quantity: number }[];
  coupon?: {
    active: boolean;
    type: 'percentage' | 'fixed';
    value: number;
    minimum: number;
    maximum: number;
  };
  points: number;
  redeem: boolean;
  deliveryFee: number;
  freeAbove: number;
};
export function calculateTotals(x: TotalsInput) {
  const subtotal = x.rows.reduce(
    (n, r) => n + Math.max(0, r.price) * Math.max(0, Math.floor(r.quantity)),
    0
  );
  let discount = 0;
  if (x.coupon?.active && subtotal >= x.coupon.minimum)
    discount = Math.min(
      subtotal,
      x.coupon.maximum,
      x.coupon.type === 'percentage' ? Math.floor((subtotal * x.coupon.value) / 100) : x.coupon.value
    );
  const redeemed = x.redeem
    ? Math.max(0, Math.min(Math.floor(x.points), Math.floor((subtotal - discount) * 0.2)))
    : 0;
  const delivery = subtotal > 0 && subtotal < x.freeAbove ? x.deliveryFee : 0;
  return {
    subtotal,
    discount,
    redeemed,
    delivery,
    total: Math.max(0, subtotal - discount - redeemed + delivery),
  };
}
export function dateKey(date: Date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}
export function workdays(start: string, count: number) {
  const d = new Date(start + 'T12:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || !Number.isFinite(d.getTime()) || count < 1) return [];
  const result: string[] = [];
  while (result.length < count) {
    if (d.getUTCDay() !== 0 && d.getUTCDay() !== 6) result.push(d.toISOString().slice(0, 10));
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return result;
}
export function nextWorkday() {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + 1);
  return workdays(d.toISOString().slice(0, 10), 1)[0];
}
export const money = (n: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(n);
export const readableDate = (s: string) =>
  !s
    ? 'Choose date'
    : new Date(s.length === 10 ? s + 'T12:00:00+05:30' : s).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        timeZone: 'Asia/Kolkata',
      });
export function csv(rows: (string | number)[][]) {
  return rows
    .map((row) =>
      row
        .map((v) => {
          const s = String(v);
          const safe = /^[=+@\-]/.test(s) ? `'${s}` : s;
          return `"${safe.replaceAll('"', '""')}"`;
        })
        .join(',')
    )
    .join('\r\n');
}
export function transitionOrder(s: State, id: string, status: OrderStatus): State {
  const old = s.orders.find((o) => o.id === id);
  if (!old || old.status === status || old.status === 'Cancelled' || old.status === 'Delivered')
    return s;
  const cancel = status === 'Cancelled';
  const awarded =
    status === 'Delivered' && !old.pointsAwarded
      ? Math.floor(old.subtotal * s.settings.pointsPerRupee)
      : 0;
  const points = cancel ? old.redeemed : awarded;
  return {
    ...s,
    orders: s.orders.map((o) =>
      o.id === id ? { ...o, status, pointsAwarded: o.pointsAwarded || status === 'Delivered' } : o
    ),
    products: cancel
      ? s.products.map((p) => ({
          ...p,
          stock:
            p.stock + old.items.filter((i) => i.productId === p.id).reduce((n, i) => n + i.quantity, 0),
        }))
      : s.products,
    subscriptions:
      cancel && old.subscriptionId
        ? s.subscriptions.map((a) =>
            a.id === old.subscriptionId
              ? {
                  ...a,
                  remaining: Math.min(a.meals, a.remaining + 1),
                  served: (a.served ?? []).filter((d) => d !== (old.mealKey ?? old.mealDate)),
                  schedule: a.schedule?.map((e) =>
                    e.date + '|' + e.session === old.mealKey ? { ...e, queued: false } : e
                  ),
                }
              : a
          )
        : s.subscriptions,
    profile:
      old.customerId === s.profile.id ? { ...s.profile, points: s.profile.points + points } : s.profile,
    customers: s.customers.map((c) =>
      c.id === old.customerId ? { ...c, points: c.points + points } : c
    ),
  };
}
export function queueMeal(
  s: State,
  id: string,
  orderId: string
): { state: State; order?: Order; error?: string } {
  const plan = s.subscriptions.find((a) => a.id === id);
  if (!plan || plan.status !== 'Active' || plan.remaining < 1)
    return { state: s, error: 'This plan has no active meal credits.' };
  const entry = plan.schedule
    ? ordered(plan.schedule).find((e) => e.date >= dateKey() && !e.skipped && !e.queued)
    : undefined;
  const date =
    entry?.date ??
    (plan.schedule
      ? undefined
      : (plan.dates ?? workdays(plan.start, plan.meals)).find(
          (d) => d >= dateKey() && !plan.skipped.includes(d) && !(plan.served ?? []).includes(d)
        ));
  if (!date)
    return { state: s, error: 'No unqueued days remain. Restore a skipped day to schedule it.' };
  if (date < dateKey() || (plan.expires && date > plan.expires))
    return {
      state: s,
      error: 'This scheduled day has expired. Choose a future date within the plan validity.',
    };
  const p = s.products.find((p) => p.id === (entry?.productId ?? plan.selectedMeals[date]));
  const mealKey = entry ? date + '|' + entry.session : date;
  if (!p || p.archived || !p.available || p.stock < 1)
    return {
      state: s,
      error: 'The selected meal is unavailable. Swap it in the customer meal calendar first.',
    };
  const bonus = entry && weeklyExtras(plan.start, plan.schedule ?? []).includes(entry);
  const prefs = plan.preferences;
  const order: Order = {
    id: orderId,
    customerId: plan.customerId,
    customer: plan.customer,
    items: [{ productId: p.id, name: p.name, price: plan.pricePerMeal, quantity: 1, image: p.image }],
    subtotal: plan.pricePerMeal,
    discount: 0,
    redeemed: 0,
    delivery: 0,
    total: plan.pricePerMeal,
    status: 'Placed',
    date: date + (entry?.session === 'Dinner' ? 'T19:30:00+05:30' : 'T12:00:00+05:30'),
    slot: entry?.session === 'Dinner' ? '7:30–8:00 PM' : plan.slot,
    address: plan.address,
    payment: 'Demo prepaid meal credit',
    notes: [
      'Lunch Club ' + plan.id,
      bonus ? 'Weekly surprise included' : '',
      prefs?.diet,
      prefs?.spice ? prefs.spice + ' spice' : '',
      prefs?.avoid.length ? 'Avoid ' + prefs.avoid.join(', ') : '',
      prefs?.notes,
    ]
      .filter(Boolean)
      .join(' · '),
    pointsAwarded: false,
    subscriptionId: plan.id,
    mealDate: date,
    mealKey,
    mealSession: entry?.session,
  };
  return {
    order,
    state: {
      ...s,
      orders: [order, ...s.orders],
      products: s.products.map((x) => (x.id === p.id ? { ...x, stock: x.stock - 1 } : x)),
      subscriptions: s.subscriptions.map((a) =>
        a.id === id
          ? {
              ...a,
              remaining: a.remaining - 1,
              served: [...(a.served ?? []), mealKey],
              schedule: a.schedule?.map((e) =>
                e.date + '|' + e.session === mealKey ? { ...e, queued: true } : e
              ),
            }
          : a
      ),
    },
  };
}
