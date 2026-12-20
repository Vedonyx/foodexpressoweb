'use client';
import { useEffect, useState } from 'react';
import { CalendarDays, Check, ChevronLeft, ChevronRight, Clock, Leaf } from 'lucide-react';
import { useStore, uid } from '@/lib/store';
import { money, readableDate } from '@/lib/domain';
import { weeklyExtras, addDays, canChangeMeal } from '@/lib/growth';
import {
  mealQuote,
  changeMeals,
  entriesFor,
  freeSlots,
  WEEKDAYS,
  buildSchedule,
  monthCells,
  eligibleMeals,
  defaultStart,
  validSchedule,
} from '@/lib/planner';
import type { ScheduledMeal, Subscription } from '@/lib/model';
export default function MonthlyPlanner() {
  const { state, setState, save:saveState, toast, queueSubscriptionMeal } = useStore();
  const [step, setStep] = useState(0);
  const [saving,setSaving]=useState(false);
  const [count, setCount] = useState(20);
  const [nickname, rename] = useState('');
  const [start, setStart] = useState(defaultStart());
  const [weekdays, setWeekdays] = useState([1, 2, 3, 4, 5]);
  const [sessions, setSessions] = useState(['Lunch']);
  const [diet, setDiet] = useState('Vegetarian');
  const [spice, setSpice] = useState('Medium');
  const [avoid, setAvoid] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [address, setAddress] = useState(state.profile.addresses[0]?.id ?? '');
  const [month, setMonth] = useState(start);
  const [focused, setFocused] = useState(start);
  const [schedule, setSchedule] = useState<ScheduledMeal[]>([]);
  useEffect(() => {
    if (step > 0)
      document.getElementById('mp-builder')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [step]);
  const plan = mealQuote(count);
  const capacity = (weekdays.length * sessions.length * plan.validity) / 7;
  const expiry = start ? addDays(start, plan.validity - 1) : '';
  const meals = eligibleMeals(state.products, diet);
  const mine = state.subscriptions.filter((p) => p.customerId === state.profile.id);
  useEffect(() => {
    if (!start) return;
    const next = buildSchedule({
      start,
      validity: plan.validity,
      credits: plan.meals,
      weekdays,
      sessions,
      products: state.products,
      diet,
    });
    setSchedule(next);
    setMonth(next[0]?.date ?? start);
    setFocused(next[0]?.date ?? start);
  }, [start, count, weekdays.join(','), sessions.join(','), diet]);
  const planned = schedule.filter((e) => !e.skipped);
  const days = [...new Set(planned.map((e) => e.date))];
  const edit = (id: string, fn: (p: Subscription) => Subscription) =>
    setState((s) => ({ ...s, subscriptions: s.subscriptions.map((p) => (p.id === id ? fn(p) : p)) }));
  async function save() {
    if(saving)return;
    const a = state.profile.addresses.find((a) => a.id === address);
    if (!a || !validSchedule(schedule, start, plan.validity, plan.meals))
      return toast('Choose a delivery address and valid future meals.');
    const p: Subscription = {
      id: uid('LC'),
      customerId: state.profile.id,
      customer: state.profile.name,
      name: nickname.trim() || plan.name,
      meals: plan.meals,
      remaining: plan.meals,
      pricePerMeal: plan.total / plan.meals,
      status: 'Active',
      start,
      expires: expiry,
      slot: '12:30–1:00 PM',
      address: a.label + ', ' + a.line + ', ' + a.sector,
      addressId:a.id,
      diet,
      weekdays,
      sessions,
      preferences: { diet, spice, avoid, notes },
      schedule,
      dates: days,
      selectedMeals: Object.fromEntries(schedule.map((e) => [e.date, e.productId])),
      skipped: [],
    };
    setSaving(true);
    const result=await saveState((s) => ({ ...s, subscriptions: [p, ...s.subscriptions] }));
    setSaving(false);
    if(!result?.subscriptions.some(a=>a.id===p.id))return;
    setStep(0);
    rename('');
    setCount(20);
    setWeekdays([1, 2, 3, 4, 5]);
    setSessions(['Lunch']);
    setDiet('Vegetarian');
    setSpice('Medium');
    setAvoid([]);
    setStart(defaultStart());
    setNotes('');
    toast('Your plan is ready.');
    document.getElementById('my-meal-plans')?.scrollIntoView({ behavior: 'smooth' });
  }
  function moveMonth(n: number) {
    const d = new Date(month.slice(0, 7) + '-01T12:00:00Z');
    d.setUTCMonth(d.getUTCMonth() + n);
    setMonth(d.toISOString().slice(0, 10));
  }
  const choices = (values: string[], value: string, change: (s: string) => void) => (
    <div className="mp-choices">
      {values.map((v) => (
        <button
          type="button"
          key={v}
          aria-pressed={v === value}
          className={v === value ? 'selected' : ''}
          onClick={() => change(v)}
        >
          {v}
        </button>
      ))}
    </div>
  );
  return (
    <div className="mp">
      <div className="mp-layout">
        <section id="mp-builder" className="mp-builder">
          <div className="mp-stepper">
            {['Meal count', 'Your routine', 'Your meals', 'Your calendar'].map((l, i) => (
              <button
                key={l}
                disabled={i > step}
                className={i === step ? 'current' : i < step ? 'complete' : ''}
                onClick={() => setStep(i)}
              >
                <span>{i < step ? <Check size={15} /> : i + 1}</span>
                {l}
              </button>
            ))}
          </div>

          {step === 0 && (
            <>
              <p className="mp-kicker">FOOD EXPRESSO LUNCH CLUB</p>
              <h2>How many meals this month?</h2>
              <p className="mp-copy">
                One lunch or dinner counts as one meal. Choose a number, then adjust it to suit you.
              </p>
              <div className="meal-count">
                <button
                  aria-label="One fewer meal"
                  disabled={count <= 1}
                  onClick={() => setCount(count - 1)}
                >
                  −
                </button>
                <strong key={count}>{count}</strong>
                <button
                  aria-label="One more meal"
                  disabled={count >= 60}
                  onClick={() => setCount(count + 1)}
                >
                  +
                </button>
              </div>
              {choices(['5', '10', '20', '30', '40', '60'], String(count), (n) => setCount(Number(n)))}
              <p className="mp-summary">
                {money(plan.total / plan.meals)} per meal · {plan.validity} days · {money(plan.total)}{' '}
                total
              </p>
              <p className="weekly-treat">
                <b>✿ A little extra, every week</b>Enjoy a surprise with the first delivery of each plan
                week. No extra credit needed.
              </p>
            </>
          )}
          {step === 1 && (
            <>
              <p className="mp-kicker">YOUR WEEK, YOUR WAY</p>
              <h2>When shall we start?</h2>
              <p className="mp-copy">
                Choose the days you usually need us. You can fine-tune individual dates in your monthly
                calendar.
              </p>
              <label className="mp-field">
                Pass starts
                <input
                  type="date"
                  value={start}
                  min={defaultStart()}
                  max={addDays(defaultStart(), 90)}
                  onChange={(e) => setStart(e.target.value)}
                />
              </label>
              <h3>How many days a week?</h3>
              {choices(
                ['3 days', '5 days', 'Every day', 'Custom'],
                weekdays.length === 7
                  ? 'Every day'
                  : weekdays.join(',') === '1,2,3,4,5'
                  ? '5 days'
                  : weekdays.join(',') === '1,3,5'
                  ? '3 days'
                  : 'Custom',
                (v) =>
                  setWeekdays(
                    v === '3 days'
                      ? [1, 3, 5]
                      : v === '5 days'
                      ? [1, 2, 3, 4, 5]
                      : v === 'Every day'
                      ? [1, 2, 3, 4, 5, 6, 0]
                      : []
                  )
              )}
              <div className="mp-weekdays">
                {WEEKDAYS.map((d) => (
                  <button
                    key={d.id}
                    aria-pressed={weekdays.includes(d.id)}
                    className={weekdays.includes(d.id) ? 'selected' : ''}
                    onClick={() =>
                      setWeekdays((x) => (x.includes(d.id) ? x.filter((i) => i !== d.id) : [...x, d.id]))
                    }
                  >
                    {d.label}
                  </button>
                ))}
              </div>
              <h3>What do you need each day?</h3>
              <div className="mp-sessions">
                {['Lunch', 'Dinner'].map((m) => (
                  <button
                    key={m}
                    className={sessions.includes(m) ? 'selected' : ''}
                    onClick={() =>
                      setSessions((s) => (s.includes(m) ? s.filter((x) => x !== m) : [...s, m]))
                    }
                  >
                    <Clock size={21} />
                    <b>{m}</b>
                    <small>{m === 'Lunch' ? '12:30–1 PM' : '7:30–8 PM'}</small>
                    <span className="mp-radio">{sessions.includes(m) && <Check size={13} />}</span>
                  </button>
                ))}
              </div>
              <p className="mp-summary">
                {weekdays.length} days / week · {sessions.length} meals / day
              </p>
              <p className="mp-fine">
                {capacity < count
                  ? 'Only ' + capacity + ' meals fit. Add more days or meal times, or reduce the count.'
                  : 'First delivery ' +
                    (days[0] ? readableDate(days[0]) : 'pending') +
                    ' · ' +
                    days.length +
                    ' delivery days'}
              </p>
            </>
          )}
          {step === 2 && (
            <>
              <p className="mp-kicker">MAKE IT YOUR KIND OF MEAL</p>
              <h2>A little more you.</h2>
              <p className="mp-copy">
                These preferences shape your suggested rotation. You can swap any upcoming meal before
                its cutoff.
              </p>
              <h3>Food preference</h3>
              {choices(['Vegetarian', 'Non-vegetarian', 'Mixed'], diet, setDiet)}
              <h3>Spice preference</h3>
              {choices(['Mild', 'Medium', 'Hot'], spice, setSpice)}
              <h3>Ingredients you prefer to avoid</h3>
              <div className="mp-choices">
                {['Onion', 'Garlic', 'Dairy', 'Nuts'].map((a) => (
                  <button
                    key={a}
                    className={avoid.includes(a) ? 'selected' : ''}
                    onClick={() =>
                      setAvoid((x) => (x.includes(a) ? x.filter((i) => i !== a) : [...x, a]))
                    }
                  >
                    {avoid.includes(a) ? '✓ ' : ''}
                    {a}
                  </button>
                ))}
              </div>
              <p className="mp-fine">
                Kitchen requests, not allergy guarantees. Please confirm allergies with the kitchen.
              </p>
              <label className="mp-field">
                Anything else?
                <textarea
                  placeholder="Less oil, no pickle, call at reception…"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </label>
              <h3>Your suggested rotation</h3>
              <div className="mp-rotation">
                {meals.map((m) => (
                  <div key={m.id}>
                    <img src={m.image} alt={m.name} />
                    <b>{m.name}</b>
                  </div>
                ))}
              </div>
            </>
          )}
          {step === 3 && (
            <>
              <p className="mp-kicker">YOUR MONTH, LOOKING GOOD</p>
              <h2>A meal plan you can actually see.</h2>
              <p className="mp-copy">
                Choose a day to view its meals. Add an empty date, remove a planned day or swap its
                dishes below.
              </p>
              <div className="mp-stats">
                {[
                  [days.length, 'delivery days'],
                  [planned.length, 'meals planned'],
                  [plan.meals - planned.length, 'to plan later'],
                ].map(([n, l]) => (
                  <div key={l}>
                    <b>{n}</b>
                    <span>{l}</span>
                  </div>
                ))}
              </div>
              <div className="mp-calendar">
                <div className="mp-month">
                  <button aria-label="Previous month" onClick={() => moveMonth(-1)}>
                    <ChevronLeft size={20} />
                  </button>
                  <h3>
                    {new Date(month.slice(0, 7) + '-01T12:00:00Z').toLocaleDateString('en-IN', {
                      month: 'long',
                      year: 'numeric',
                    })}
                  </h3>
                  <button aria-label="Next month" onClick={() => moveMonth(1)}>
                    <ChevronRight size={20} />
                  </button>
                </div>
                <div className="mp-calendar-grid">
                  {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x, i) => (
                    <span key={'h' + i}>{x}</span>
                  ))}
                  {monthCells(month).map((d, i) => {
                    const entry = schedule.filter((e) => e.date === d && !e.skipped);
                    return (
                      <button
                        key={d ?? 'empty' + i}
                        aria-label={d ? readableDate(d) + ', ' + entry.length + ' meals' : 'Empty day'}
                        disabled={!d || d < start || d > expiry}
                        className={(entry.length ? 'planned ' : '') + (d === focused ? 'focused' : '')}
                        onClick={() => {
                          if (!d) return;
                          setFocused(d);
                          if (!entry.length && planned.length < plan.meals && canChangeMeal(d))
                            setSchedule((s) =>
                              [
                                ...s,
                                ...sessions.slice(0, plan.meals - planned.length).map((session, i) => ({
                                  date: d,
                                  session,
                                  productId: meals[(s.length + i) % meals.length].id,
                                  skipped: false,
                                })),
                              ].sort((a, b) => a.date.localeCompare(b.date))
                            );
                        }}
                      >
                        {d && (
                          <>
                            <b>{Number(d.slice(-2))}</b>
                            <div>
                              {entry.map((e) => (
                                <i key={e.session} className={e.session === 'Dinner' ? 'dinner' : ''} />
                              ))}
                            </div>
                          </>
                        )}
                      </button>
                    );
                  })}
                </div>
                <div className="mp-legend">
                  <span>● Lunch</span>
                  <span>● Dinner</span>
                  <span>Tap a date to edit</span>
                </div>
              </div>
              <div className="mp-section-head">
                <h3>{readableDate(focused)} · Your meals</h3>
                {schedule.some((e) => e.date === focused) && (
                  <button onClick={() => setSchedule((s) => s.filter((e) => e.date !== focused))}>
                    Remove day
                  </button>
                )}
              </div>
              {schedule
                .filter((e) => e.date === focused)
                .map((e) => (
                  <div className="mp-meal" key={e.date + e.session}>
                    <img src={state.products.find((p) => p.id === e.productId)?.image} alt="" />
                    <div>
                      <small>{e.session.toUpperCase()}</small>
                      <select
                        aria-label={'Meal for ' + e.date + ' ' + e.session}
                        value={e.productId}
                        onChange={(a) =>
                          setSchedule((s) =>
                            s.map((x) =>
                              x.date === e.date && x.session === e.session
                                ? { ...x, productId: a.target.value }
                                : x
                            )
                          )
                        }
                      >
                        {meals.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                      <p>{state.products.find((p) => p.id === e.productId)?.contents}</p>
                    </div>
                  </div>
                ))}
              <p className="weekly-treat">
                {weeklyExtras(start, schedule).length} weekly surprises included
              </p>
              <label className="mp-field">
                Plan name
                <input
                  placeholder="Office lunches"
                  maxLength={30}
                  value={nickname}
                  onChange={(e) => rename(e.target.value)}
                />
              </label>
              <label className="mp-field">
                Deliver to
                <select value={address} onChange={(e) => setAddress(e.target.value)}>
                  <option value="">Choose address</option>
                  {state.profile.addresses.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.label} · {a.line} · {a.sector}
                    </option>
                  ))}
                </select>
              </label>
              <p className="mp-fine">
                Change meals by 8 PM IST the day before. Pausing keeps the same expiry date.
              </p>
            </>
          )}
          <div className="mp-buttons">
            {step > 0 && (
              <button className="fe-primary mp-back" onClick={() => setStep(step - 1)}>
                Back
              </button>
            )}
            <button
              className="fe-primary"
              disabled={
                (step === 1 &&
                  (!start ||
                    start < defaultStart() ||
                    start > addDays(defaultStart(), 90) ||
                    capacity < count ||
                    !weekdays.length ||
                    !sessions.length)) ||
                (step === 2 && !meals.length) ||
                (step === 3 && (!planned.length || !address || saving))
              }
              onClick={() => (step === 3 ? save() : setStep(step + 1))}
            >
              {['Choose my days →', 'Choose my meals', 'See my monthly planner', 'Create my plan'][step]}
            </button>
          </div>
        </section>
        <aside className="mp-aside">
          <img src="/images/menu/deluxe-thali.jpg" alt="A complete thali" />
          <div>
            <p className="mp-kicker">THE FOOD EXPRESSO LUNCH CLUB</p>
            <h2>
              Your calendar.
              <br />
              Your comfort food.
            </h2>
            <p>{plan.name}</p>
            <strong>{money(plan.total)}</strong>
            <span>
              {plan.meals} meal credits · {plan.validity}-day validity
            </span>
            <hr />
            <p>
              <CalendarDays size={17} />
              {start ? readableDate(start) : 'Choose start'} –{' '}
              {start ? readableDate(expiry) : 'Choose start'}
            </p>
            <p>
              <Clock size={17} />
              {weekdays.length} days / week · {sessions.length} meals / day
            </p>
            <p>
              <Leaf size={17} />
              {diet} · {spice} spice
            </p>
            <small>One-time plan · No auto-renewal</small>
          </div>
        </aside>
      </div>
      <section id="my-meal-plans" className="mp-myplans">
        <h2>My meal plans</h2>
        <button
          className="fe-text"
          onClick={() => {
            setStep(0);
            document.getElementById('mp-builder')?.scrollIntoView({ behavior: 'smooth' });
          }}
        >
          + New plan
        </button>
        {!mine.length && (
          <p className="mp-copy">Your pass and monthly calendar will appear here once created.</p>
        )}
        {mine.map((a) => {
          const entries = entriesFor(a),
            extras = weeklyExtras(a.start, entries);
          return (
            <article key={a.id} className="fe-panel">
              <div className="mp-section-head">
                <div>
                  <p className="mp-kicker">
                    {a.id} · {a.status}
                  </p>
                  <h2>{a.name}</h2>
                  <p>
                    {a.remaining}/{a.meals} credits · {freeSlots(a)} to schedule · {extras.length} weekly
                    surprises · Expires {readableDate(a.expires ?? addDays(a.start, 14))}
                  </p>
                  <p>
                    {a.preferences?.diet ?? a.diet} · {(a.sessions ?? ['Lunch']).join(' + ')}
                  </p>
                </div>
                <button
                  className="fe-text"
                  disabled={a.status === 'Cancelled'}
                  onClick={() =>
                    edit(a.id, (p) => ({ ...p, status: p.status === 'Paused' ? 'Active' : 'Paused' }))
                  }
                >
                  {a.status === 'Paused' ? 'Resume' : 'Pause'} pass
                </button>
              </div>
              <div className="mp-scheduled-list">
                {entries.map((e) => (
                  <div className={'mp-meal ' + (e.skipped ? 'skipped' : '')} key={e.date + e.session}>
                    <img src={state.products.find((p) => p.id === e.productId)?.image} alt="" />
                    <div>
                      <small>
                        {readableDate(e.date)} · {e.session}
                        {extras.includes(e) ? ' · Weekly surprise' : ''}
                      </small>
                      <select
                        aria-label={'Scheduled meal ' + a.id + e.date + e.session}
                        disabled={e.queued || e.skipped || !canChangeMeal(e.date)}
                        value={e.productId}
                        onChange={(x) =>
                          edit(a.id, (p) => changeMeals(p, e.date, 'swap', e.session, x.target.value))
                        }
                      >
                        {eligibleMeals(state.products, a.diet).map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                      <p>
                        {e.queued
                          ? 'Scheduled · 1 credit used'
                          : e.skipped
                          ? 'Skipped · no credit used'
                          : state.products.find((p) => p.id === e.productId)?.contents}
                      </p>
                    </div>
                    <button
                      disabled={
                        a.status === 'Cancelled' ||
                        e.queued ||
                        !canChangeMeal(e.date) ||
                        (e.skipped && !freeSlots(a))
                      }
                      className="fe-text"
                      onClick={() =>
                        edit(a.id, (p) =>
                          changeMeals(p, e.date, e.skipped ? 'restore' : 'skip', e.session)
                        )
                      }
                    >
                      {e.skipped ? 'Restore' : 'Skip'}
                    </button>
                  </div>
                ))}
              </div>
              {freeSlots(a) > 0 && a.status !== 'Cancelled' && (
                <label className="mp-field">
                  Move a free credit to a date
                  <input
                    type="date"
                    min={a.start > defaultStart() ? a.start : defaultStart()}
                    max={a.expires}
                    onChange={(e) => {
                      const date = e.target.value;
                      if (!date) return;
                      const session = (a.sessions ?? ['Lunch']).find(
                        (t) => !entries.some((m) => m.date === date && m.session === t)
                      );
                      const dish = eligibleMeals(state.products, a.diet)[0];
                      if (!session || !dish || changeMeals(a, date, 'add', session, dish.id) === a)
                        return toast('Pick an empty date within this plan.');
                      edit(a.id, (p) => changeMeals(p, date, 'add', session, dish.id));
                      toast(session + ' added.');
                    }}
                  />
                </label>
              )}
              <button
                className="fe-primary"
                disabled={a.status !== 'Active' || a.remaining < 1}
                onClick={() => queueSubscriptionMeal(a.id)}
              >
                Order next meal
              </button>
            </article>
          );
        })}
      </section>
    </div>
  );
}
