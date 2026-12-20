import type { Product, ScheduledMeal, Subscription } from './model';
import { ordered } from './growth.ts';
import { dateKey } from './domain.ts';
import { addDays, canChangeMeal, STANDARD_MEALS } from './growth.ts';
export const WEEKDAYS = [
  { id: 1, label: 'Mon' },
  { id: 2, label: 'Tue' },
  { id: 3, label: 'Wed' },
  { id: 4, label: 'Thu' },
  { id: 5, label: 'Fri' },
  { id: 6, label: 'Sat' },
  { id: 0, label: 'Sun' },
];
export function planWindow(start: string, validity: number) {
  return Array.from({ length: validity }, (_, i) => addDays(start, i));
}
export function eligibleMeals(products: Product[], diet: string) {
  return products.filter(
    (p) =>
      p.available &&
      !p.archived &&
      p.stock > 0 &&
      (diet === 'Vegetarian'
        ? STANDARD_MEALS.includes(p.id)
        : diet === 'Non-vegetarian'
        ? ['egg-rice-combo', 'chicken-curry-rice'].includes(p.id)
        : [...STANDARD_MEALS, 'egg-rice-combo', 'chicken-curry-rice'].includes(p.id))
  );
}
export function buildSchedule({
  start,
  validity,
  credits,
  weekdays,
  sessions,
  products,
  diet,
}: {
  start: string;
  validity: number;
  credits: number;
  weekdays: number[];
  sessions: string[];
  products: Product[];
  diet: string;
}) {
  const dishes = eligibleMeals(products, diet);
  if (!dishes.length) return [];
  const result: ScheduledMeal[] = [];
  for (const day of planWindow(start, validity)) {
    if (!weekdays.includes(new Date(day + 'T12:00:00Z').getUTCDay()) || !canChangeMeal(day)) continue;
    for (const session of sessions) {
      if (result.length >= credits) return result;
      result.push({
        date: day,
        session,
        productId: dishes[result.length % dishes.length].id,
        skipped: false,
      });
    }
  }
  return result;
}
export function monthCells(month: string) {
  const first = month.slice(0, 7) + '-01';
  const offset = (new Date(first + 'T12:00:00Z').getUTCDay() + 6) % 7;
  const last = new Date(first + 'T12:00:00Z');
  last.setUTCMonth(last.getUTCMonth() + 1, 0);
  return [
    ...Array.from({ length: offset }, () => null),
    ...Array.from({ length: last.getUTCDate() }, (_, i) => addDays(first, i)),
  ];
}
export function validSchedule(
  schedule: ScheduledMeal[],
  start: string,
  validity: number,
  credits: number
) {
  if (
    !start ||
    !schedule.filter((e) => !e.skipped).length ||
    schedule.filter((e) => !e.skipped).length > credits
  )
    return false;
  const end = addDays(start, validity - 1);
  const keys = schedule.map((x) => x.date + '|' + x.session);
  return (
    new Set(keys).size === keys.length &&
    schedule.every(
      (x) =>
        x.date >= start &&
        x.date <= end &&
        canChangeMeal(x.date) &&
        ['Lunch', 'Dinner'].includes(x.session)
    )
  );
}
export function defaultStart() {
  let d = addDays(dateKey(), 1);
  if (!canChangeMeal(d)) d = addDays(d, 1);
  return d;
}

// Flexible counts are illustrative. Keep the two pilot prices and validity windows intact.
export function mealQuote(count: number) {
  const meals = Math.max(1, Math.min(60, Math.round(count) || 1));
  return {
    meals,
    name: meals + '-meal plan',
    total: meals * (meals >= 20 ? 190 : 200),
    validity: meals === 5 ? 14 : 35,
  };
}
export function entriesFor(plan: Subscription): ScheduledMeal[] {
  return (
    plan.schedule ??
    (plan.dates ?? []).map((date) => ({
      date,
      session: 'Lunch',
      productId: plan.selectedMeals[date],
      skipped: plan.skipped.includes(date),
      queued: plan.served?.includes(date),
    }))
  );
}
export function freeSlots(plan: Subscription) {
  return Math.max(0, plan.remaining - entriesFor(plan).filter((m) => !m.skipped && !m.queued).length);
}
// Apply a change to one subscription. Queued meals remain reserved until the order is cancelled.
export function changeMeals(
  plan: Subscription,
  day: string,
  action: 'skip' | 'restore' | 'swap' | 'add',
  session?: string,
  productId?: string
): Subscription {
  if (
    plan.status === 'Cancelled' ||
    !canChangeMeal(day) ||
    day < plan.start ||
    (plan.expires && day > plan.expires)
  )
    return plan;
  const entries = entriesFor(plan);
  const match = (e: ScheduledMeal) => e.date === day && (!session || session === e.session);
  let schedule: ScheduledMeal[];
  if (action === 'add') {
    if (!session || !['Lunch', 'Dinner'].includes(session) || !productId || entries.some(match))
      return plan;
    schedule = ordered([...entries, { date: day, session, productId, skipped: false }]);
  } else {
    schedule = entries.map((e) => {
      if (!match(e) || e.queued) return e;
      if (action === 'swap') return productId && !e.skipped ? { ...e, productId } : e;
      return { ...e, skipped: action === 'skip' };
    });
  }
  const current = schedule.filter((e) => !e.skipped);
  if (current.length > plan.meals || current.filter((e) => !e.queued).length > plan.remaining)
    return plan;
  const dates = [...new Set(schedule.map((e) => e.date))];
  return {
    ...plan,
    schedule,
    dates,
    selectedMeals: Object.fromEntries(current.map((e) => [e.date, e.productId])),
    skipped: dates.filter((d) => !current.some((e) => e.date === d)),
  };
}
