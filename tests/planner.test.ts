import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSchedule, monthCells, validSchedule } from '../src/lib/planner.ts';
import { initialState } from '../src/lib/model.ts';
import { queueMeal, transitionOrder } from '../src/lib/domain.ts';
const s = initialState();
const config = {
  start: '2030-12-02',
  validity: 35,
  credits: 20,
  weekdays: [1, 2, 3, 4, 5],
  sessions: ['Lunch'],
  products: s.products,
  diet: 'Vegetarian',
};
test('monthly routine schedules 20 distinct lunches on selected weekdays', () => {
  const meals = buildSchedule(config);
  assert.equal(meals.length, 20);
  assert.equal(new Set(meals.map((m) => m.date)).size, 20);
  assert.ok(meals.every((m) => [1, 2, 3, 4, 5].includes(new Date(m.date + 'T12:00:00Z').getUTCDay())));
});
test('two meals a day uses 20 credits across 10 days', () => {
  const meals = buildSchedule({ ...config, sessions: ['Lunch', 'Dinner'] });
  assert.equal(meals.length, 20);
  assert.equal(new Set(meals.map((m) => m.date)).size, 10);
  assert.deepEqual(
    meals.slice(0, 2).map((m) => m.session),
    ['Lunch', 'Dinner']
  );
});
test('three-day pattern and food preferences constrain suggested rotation', () => {
  const meals = buildSchedule({ ...config, weekdays: [1, 3, 5], diet: 'Non-vegetarian' });
  assert.ok(meals.every((m) => [1, 3, 5].includes(new Date(m.date + 'T12:00:00Z').getUTCDay())));
  assert.ok(meals.every((m) => ['egg-rice-combo', 'chicken-curry-rice'].includes(m.productId)));
});
test('monthly calendar is Monday-first and retains all dates', () => {
  const cells = monthCells('2030-12-01');
  assert.equal(cells.filter(Boolean).length, 31);
  assert.equal(cells[0], null);
  assert.equal(cells[6], '2030-12-01');
});
test('same-day lunch and dinner are distinct reservations, cancellation restores only one', () => {
  const state = initialState();
  const schedule = buildSchedule({ ...config, sessions: ['Lunch', 'Dinner'] });
  state.subscriptions = [
    {
      id: 'pilot',
      customerId: 'c001',
      customer: 'Aarav',
      name: 'Monthly',
      meals: 20,
      remaining: 20,
      pricePerMeal: 190,
      status: 'Active',
      start: config.start,
      expires: '2031-01-05',
      slot: '12:30–1 PM',
      address: 'Office',
      diet: 'Vegetarian',
      selectedMeals: {},
      skipped: [],
      schedule,
    },
  ];
  const one = queueMeal(state, 'pilot', 'A');
  const two = queueMeal(one.state, 'pilot', 'B');
  assert.equal(two.order?.mealSession, 'Dinner');
  assert.equal(two.state.subscriptions[0].remaining, 18);
  const restored = transitionOrder(two.state, 'B', 'Cancelled');
  assert.equal(restored.subscriptions[0].remaining, 19);
  assert.equal(restored.subscriptions[0].schedule?.[0].queued, true);
  assert.equal(restored.subscriptions[0].schedule?.[1].queued, false);
  assert.equal(queueMeal(restored, 'pilot', 'C').order?.mealSession, 'Dinner');
});
test('validation accepts two sessions, rejects duplicate session and over-allocation', () => {
  const schedule = buildSchedule({ ...config, sessions: ['Lunch', 'Dinner'] });
  assert.equal(validSchedule(schedule, config.start, 35, 20), true);
  assert.equal(validSchedule([...schedule, schedule[0]], config.start, 35, 20), false);
  assert.equal(validSchedule(schedule, config.start, 35, 5), false);
});

import { mealQuote, changeMeals, freeSlots } from '../src/lib/planner.ts';
import { weeklyExtras } from '../src/lib/growth.ts';
import type { Subscription } from '../src/lib/model.ts';
function sample(): Subscription {
  const schedule = buildSchedule({ ...config, sessions: ['Lunch', 'Dinner'] });
  return {
    id: 'pilot',
    customerId: 'c001',
    customer: 'Aarav',
    name: 'Monthly',
    meals: 20,
    remaining: 20,
    pricePerMeal: 190,
    status: 'Active',
    start: config.start,
    expires: '2031-01-05',
    slot: '12:30–1 PM',
    address: 'Office',
    diet: 'Vegetarian',
    selectedMeals: {},
    skipped: [],
    schedule,
  };
}
test('custom quote preserves the pilot samples and bounds', () => {
  assert.equal(mealQuote(5).total, 1000);
  assert.equal(mealQuote(20).total, 3800);
  assert.equal(mealQuote(14).total, 2800);
  assert.equal(mealQuote(99).meals, 60);
  assert.equal(mealQuote(0).meals, 1);
});
test('day off, move one slot, prevent restoring beyond the pass', () => {
  const a = sample(),
    b = changeMeals(a, a.start, 'skip');
  assert.equal(freeSlots(b), 2);
  assert.equal(freeSlots(a), 0);
  const c = changeMeals(b, '2030-12-07', 'add', 'Lunch', 'veg-thali');
  assert.equal(freeSlots(c), 1);
  const d = changeMeals(c, a.start, 'restore', 'Dinner');
  assert.equal(freeSlots(d), 0);
  assert.equal(changeMeals(d, a.start, 'restore', 'Lunch'), d);
  assert.equal(d.remaining, 20);
  assert.equal(d.schedule?.filter((x) => x.skipped).length, 1);
});
test('blocked dates and duplicates cannot be added', () => {
  const a = sample(),
    b = changeMeals(a, a.start, 'skip', 'Dinner');
  for (const date of ['2030-12-01', '2031-01-06', a.start])
    assert.equal(changeMeals(b, date, 'add', 'Lunch', 'veg-thali'), b);
});
test('one weekly extra moves with the first delivery, including across months', () => {
  const a = sample();
  assert.equal(weeklyExtras(a.start, a.schedule!).length, 2);
  const b = changeMeals(a, a.start, 'skip');
  assert.equal(weeklyExtras(b.start, b.schedule!)[0].date, '2030-12-03');
  const dates = buildSchedule({ ...config, start: '2030-12-30' });
  assert.equal(weeklyExtras('2030-12-30', dates).length, 4);
});
test('queued lunch remains locked while dinner can be skipped, weekly surprise only once', () => {
  const state = initialState();
  state.subscriptions = [sample(), { ...sample(), id: 'other' }];
  const first = queueMeal(state, 'pilot', 'A');
  const second = queueMeal(first.state, 'pilot', 'B');
  assert.match(first.order!.notes, /Weekly surprise/);
  assert.doesNotMatch(second.order!.notes, /Weekly surprise/);
  const a = first.state.subscriptions[0],
    b = changeMeals(a, a.start, 'skip');
  assert.ok(b.schedule![0].queued && !b.schedule![0].skipped);
  assert.ok(b.schedule![1].skipped);
  assert.equal(first.state.subscriptions[1].remaining, 20);
  assert.equal(b.remaining, 19);
  assert.equal(freeSlots(b), 1);
});
