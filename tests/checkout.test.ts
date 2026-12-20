import test from 'node:test';
import assert from 'node:assert/strict';
import { bagOptions, deliveryLabel, scheduledDays, lunchSlots } from '../src/lib/checkout.ts';
import { initialState } from '../src/lib/model.ts';

test('deliver now ignores a stale scheduled date and the lunch cutoff', () => {
  const late = new Date('2026-12-14T15:00:00Z');
  assert.equal(deliveryLabel(false, '2020-01-01', '', late), 'As soon as possible');
  assert.equal(deliveryLabel(true, '2026-12-14', lunchSlots[0], late), null);
  assert.ok(deliveryLabel(true, '2026-12-15', lunchSlots[1], late)?.includes('1:00'));
  assert.equal(deliveryLabel(true, '2026-12-15', 'invalid', late), null);
});
test('scheduling excludes weekends and applies the 11 AM IST cutoff', () => {
  assert.equal(scheduledDays(new Date('2026-12-14T05:29:00Z'))[0], '2026-12-14');
  assert.equal(scheduledDays(new Date('2026-12-14T05:30:00Z'))[0], '2026-12-15');
  assert.equal(scheduledDays(new Date('2026-12-12T04:00:00Z'))[0], '2026-12-14');
});
test('offer suggestions match checkout discounts and switch to delivery after unlock', () => {
  const state = initialState();
  assert.equal(bagOptions(state, 170, 0, false).goal?.target, 199);
  assert.deepEqual(bagOptions(state, 264, 0, false).best, { code: 'LUNCH10', amount: 26 });
  assert.equal(bagOptions(state, 264, 26, false).best, undefined);
  assert.equal(bagOptions(state, 324, 32, false).goal?.target, 349);
  assert.deepEqual(bagOptions(state, 349, 34, false).best, { code: 'FOOD50', amount: 50 });
  assert.equal(bagOptions(state, 349, 50, false).goal?.target, 499);
  assert.equal(bagOptions(state, 499, 50, false).savedFee, 29);
  assert.equal(bagOptions(state, 600, 50, false).best?.amount, 60);
});
test('no stacking, paused promotions, unavailable items or duplicate pairings', () => {
  const s = initialState();
  s.cart = [{ productId: 'butter-naan', quantity: 1 }];
  s.products.forEach((p) => {
    if (p.id === 'dal-tadka') p.stock = 0;
  });
  s.coupons.forEach((c) => (c.active = false));
  const options = bagOptions(s, 264, 0, false);
  assert.equal(options.best, undefined);
  assert.equal(options.goal?.target, 499);
  assert.ok(options.sides.length > 0);
  assert.ok(
    options.sides.every(
      (p) => p.id !== 'butter-naan' && p.id !== 'dal-tadka' && p.available && p.stock > 0
    )
  );
  assert.equal(bagOptions(initialState(), 264, 100, true).best, undefined);
  assert.equal(bagOptions(initialState(), 264, 100, true).goal?.target, 499);
});
