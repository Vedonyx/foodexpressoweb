import { calculateTotals, dateKey, money, readableDate, workdays } from './domain.ts';
import type { State } from './model';

export const lunchSlots = ['12:30–1:00 PM', '1:00–1:30 PM', '1:30–2:00 PM'];

export function scheduledDays(now = new Date()) {
  const beforeCutoff =
    Number(
      new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        hourCycle: 'h23',
      }).format(now)
    ) < 11;
  const today = dateKey(now);
  const days = workdays(today, 8);
  return days.filter((day) => day !== today || beforeCutoff).slice(0, 7);
}

export function deliveryLabel(scheduled: boolean, day: string, slot: string, now = new Date()) {
  if (!scheduled) return 'As soon as possible';
  return scheduledDays(now).includes(day) && lunchSlots.includes(slot)
    ? readableDate(day) + ' · ' + slot
    : null;
}

// Price each coupon against the same subtotal as checkout. Only one coupon or
// loyalty reward can apply, and reaching a threshold never redeems a reward.
export function bagOptions(state: State, subtotal: number, discount: number, usingReward: boolean) {
  const { deliveryFee, freeAbove } = state.settings;
  const coupons = state.coupons.filter((c) => c.active && c.maximum > 0 && c.value > 0);
  const quote = (coupon: State['coupons'][number], price: number) =>
    calculateTotals({
      rows: [{ price, quantity: 1 }],
      coupon,
      deliveryFee,
      freeAbove,
      redeem: false,
      points: 0,
    }).discount;
  const best = usingReward
    ? undefined
    : coupons
        .map((c) => ({ code: c.code, amount: quote(c, subtotal) }))
        .filter((c) => c.amount > discount)
        .sort((a, b) => b.amount - a.amount)[0];
  const goals: { target: number; title: string; detail: string }[] = [];
  if (!usingReward)
    for (const c of coupons) {
      if (c.minimum <= subtotal) continue;
      const atMinimum = quote(c, c.minimum);
      const alternative = Math.max(
        0,
        ...coupons.filter((x) => x.minimum < c.minimum).map((x) => quote(x, c.minimum))
      );
      if (atMinimum <= alternative) continue;
      goals.push({
        target: c.minimum,
        title: 'Add ' + money(c.minimum - subtotal) + ' to unlock ' + money(atMinimum) + ' off',
        detail: c.code + ' on orders from ' + money(c.minimum),
      });
    }
  if (deliveryFee > 0 && freeAbove > subtotal)
    goals.push({
      target: freeAbove,
      title: 'Add ' + money(freeAbove - subtotal) + ' for free delivery',
      detail: 'Save ' + money(deliveryFee) + ' on delivery at ' + money(freeAbove),
    });
  const goal = goals.sort((a, b) => a.target - b.target)[0];
  const savedFee = deliveryFee > 0 && subtotal >= freeAbove && subtotal > 0 ? deliveryFee : 0;
  const bag = state.products.filter((p) => state.cart.some((c) => c.productId === p.id));
  const chinese = bag.some((p) => p.category === 'Chinese');
  const breads = bag.some((p) => p.category === 'Breads');
  const pairIds = chinese
    ? ['honey-chilli-potato', 'veg-noodles', 'chilli-paneer-dry', 'veg-fried-rice']
    : breads
    ? ['dal-tadka', 'chole-special', 'kadhai-paneer', 'jeera-rice', 'tawa-roti']
    : ['tawa-roti', 'butter-naan', 'garlic-naan', 'jeera-rice', 'dal-tadka', 'paneer-tikka'];
  const sides = state.products.filter(
    (p) =>
      p.veg &&
      p.stock > 0 &&
      !p.archived &&
      p.available &&
      p.price > 0 &&
      pairIds.includes(p.id) &&
      !bag.includes(p)
  );
  // Closest affordable pairing that reaches the goal, then cheaper alternatives.
  const gap = goal ? goal.target - subtotal : 0;
  const closest = sides.filter((p) => p.price >= gap).sort((a, b) => a.price - b.price)[0];
  sides.sort((a, b) => Number(b === closest) - Number(a === closest) || a.price - b.price);
  return { best, goal, savedFee, sides: sides.slice(0, 4) };
}
