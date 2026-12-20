import type { Order, Product, ScheduledMeal } from './model';
export const PILOT_PLANS = [
  { id: 'week', name: 'The 5-meal pass', meals: 5, total: 1000, validity: 14 },
  { id: 'month', name: 'The 20-meal plan', meals: 20, total: 3800, validity: 35 },
];
export const STANDARD_MEALS = [
  'veg-thali',
  'rajma-rice',
  'chole-rice',
  'kadhi-rice',
  'dal-makhani-with-rice',
];
export function loyalty(orders: Order[], customerId: string) {
  const done = orders.filter(
    (o) => o.customerId === customerId && o.status === 'Delivered' && !o.subscriptionId
  );
  const paid = done.filter((o) => o.rewardQualifying === true).length;
  const claimed = orders.filter(
    (o) => o.customerId === customerId && o.loyaltyReward && o.status !== 'Cancelled'
  ).length;
  return {
    stamps: paid % 5,
    earned: Math.floor(paid / 5),
    available: Math.max(0, Math.floor(paid / 5) - claimed),
    paid,
  };
}
export function rewardDiscount(products: Product[], cart: { productId: string; quantity: number }[]) {
  const eligible = cart
    .map((r) => products.find((p) => p.id === r.productId))
    .filter((p): p is Product => !!p && STANDARD_MEALS.includes(p.id));
  return eligible.length
    ? Math.min(100, Math.floor(Math.max(...eligible.map((p) => p.price)) * 0.5))
    : 0;
}
export function addDays(day: string, days: number) {
  const d = new Date(day + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
export function canChangeMeal(day: string, now = new Date()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(new Date(day + 'T12:00:00Z').getTime()))
    return false;
  return now.getTime() < new Date(addDays(day, -1) + 'T20:00:00+05:30').getTime();
}
export function validPlanDates(dates: string[], start: string, validity: number, credits: number) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || !Number.isFinite(new Date(start + 'T12:00:00Z').getTime()))
    return false;
  const unique = [...new Set(dates)].sort();
  const end = addDays(start, validity - 1);
  return (
    unique.length > 0 &&
    unique.length <= credits &&
    unique.length === dates.length &&
    unique.every(
      (d) =>
        d >= start &&
        d <= end &&
        ![0, 6].includes(new Date(d + 'T12:00:00Z').getUTCDay()) &&
        canChangeMeal(d)
    )
  );
}
export function weeklyExtras(start: string, schedule: ScheduledMeal[]) {
  const weeks = new Map<number, ScheduledMeal>();
  for (const entry of ordered(schedule)) {
    if (entry.skipped) continue;
    const index = Math.floor((Date.parse(entry.date) - Date.parse(start)) / 604800000);
    if (!weeks.has(index) || (!weeks.get(index)?.queued && entry.queued)) weeks.set(index, entry);
  }
  return Array.from(weeks.values());
}
export function ordered(entries: ScheduledMeal[]) {
  return [...entries].sort(
    (a, b) =>
      a.date.localeCompare(b.date) || Number(a.session === 'Dinner') - Number(b.session === 'Dinner')
  );
}
