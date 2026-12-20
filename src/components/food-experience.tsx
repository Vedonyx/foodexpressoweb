'use client';
import {CampaignHero} from './campaign-hero';
import { bagOptions, scheduledDays, deliveryLabel, lunchSlots } from '@/lib/checkout';
import MonthlyPlanner from './monthly-planner';
import { useState } from 'react';

import {
  Home,
  UtensilsCrossed,
  CalendarDays,
  ShoppingBag,
  UserRound,
  MapPin,
  Search,
  SlidersHorizontal,
  Heart,
  Plus,
  Minus,
  Check,
  Clock,
  Gift,
  ChevronRight,
  Leaf,
  BriefcaseBusiness,
  Package,
  Headphones,
  LogOut,
  Bell,
  X,
} from 'lucide-react';
import { useStore, uid } from '@/lib/store';
import { money, readableDate, calculateTotals } from '@/lib/domain';
import { STANDARD_MEALS, loyalty, rewardDiscount } from '@/lib/growth';
import type { Product, Order } from '@/lib/model';
import { Modal, Veg, Logo, Empty, Quantity } from './ui';
import { AddressBook, OrderDetails, WorkForm } from './customer-app';
type Tab = 'home' | 'menu' | 'plan' | 'cart' | 'profile' | 'saved' | 'orders';
const categories = [
  'All',
  'Thalis',
  'Rice bowls',
  'Curries',
  'Breads',
  'Chinese',
  'Tandoori',
  'Rice & biryani',
];
const categoryImages = [
  'veg-thali',
  'deluxe-thali',
  'rajma-rice',
  'kadhai-paneer',
  'garlic-naan',
  'veg-noodles',
  'paneer-tikka',
  'chicken-biryani',
];
export default function FoodExperience() {
  const { state, setState, addToCart, changeQty, toast } = useStore();
  const [tab, setTab] = useState<Tab>('home');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [diet, setDiet] = useState('All');
  const [single, setSingle] = useState(false);
  const [under, setUnder] = useState(false);
  const [success, placed] = useState<Order | null>(null);
  const [extras, pick] = useState<string[]>([]);
  const [sort, setSort] = useState('Recommended');
  const [filters, setFilters] = useState(false);
  const [detail, setDetail] = useState<Product | null>(null);
  const [sheet, setSheet] = useState('');
  const [order, setOrder] = useState<Order | null>(null);

  const items = state.products.filter((p) => !p.archived);
  const count = state.cart.reduce((n, r) => n + r.quantity, 0);
  const subtotal = state.cart.reduce(
    (n, r) => n + (items.find((p) => p.id === r.productId)?.price ?? 0) * r.quantity,
    0
  );
  const rewards = loyalty(state.orders, state.profile.id);
  const fav = (id: string) =>
    setState((s) => ({
      ...s,
      favourites: s.favourites.includes(id)
        ? s.favourites.filter((x) => x !== id)
        : [...s.favourites, id],
    }));
  const go = (t: Tab) => {
    if (t !== 'orders') placed(null);
    setTab(t);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const choose = (c: string) => {
    setCategory(c);
    setUnder(false);
    setDiet('All');
    setUnder(false);
    setSearch('');
    go('menu');
  };
  const filtered = items
    .filter(
      (p) =>
        (!under || p.price < 200) &&
        (category === 'All' || p.category === category) &&
        (diet === 'All' || p.veg === (diet === 'Veg')) &&
        (!search || (p.name + ' ' + p.contents).toLowerCase().includes(search.toLowerCase()))
    )
    .sort((a, b) =>
      sort === 'Price: low to high'
        ? a.price - b.price
        : sort === 'Price: high to low'
        ? b.price - a.price
        : 0
    );
  function Card({ p }: { p: Product }) {
    const qty = state.cart.find((r) => r.productId === p.id)?.quantity ?? 0;
    return (
      <article className="fe-dish">
        <div className="fe-photo">
          <button
            className="fe-photo-open"
            onClick={() => {
              pick([]);
              setDetail(p);
            }}
            aria-label={'View ' + p.name}
          >
            <img src={p.image} alt={p.name} loading="lazy" />
          </button>
          <button
            className={'fe-save ' + (state.favourites.includes(p.id) ? 'is-saved' : '')}
            onClick={() => fav(p.id)}
            aria-label={(state.favourites.includes(p.id) ? 'Unsave ' : 'Save ') + p.name}
          >
            <Heart size={18} fill={state.favourites.includes(p.id) ? 'currentColor' : 'none'} />
          </button>
          {p.category === 'Thalis' && <span className="fe-photo-label">Complete meal</span>}
        </div>
        <div className="fe-dish-info">
          <div className="fe-micro">
            <Veg veg={p.veg} />
            <span>{p.category}</span>
          </div>
          <button
            className="fe-dish-name"
            onClick={() => {
              pick([]);
              setDetail(p);
            }}
          >
            {p.name}
          </button>
          <p>{p.contents}</p>
          {p.category === 'Thalis' && (
            <button
              className="fe-included"
              onClick={() => {
                pick([]);
                setDetail(p);
              }}
            >
              See what’s in your thali <ChevronRight size={14} />
            </button>
          )}
          <div className="fe-dish-bottom">
            <b>{money(p.price)}</b>
            {!p.available || p.stock < 1 ? (
              <span className="fe-muted">Sold out</span>
            ) : qty ? (
              <Quantity id={p.id} quantity={qty} />
            ) : (
              <button className="fe-add" onClick={() => addToCart(p.id)}>
                ADD <Plus size={15} />
              </button>
            )}
          </div>
        </div>
      </article>
    );
  }
  const headings: Record<Tab, [string, string]> = {
    home: ['Aaj kya khayenge?', 'Roz ka khana. Roz ka saath.'],
    menu: ['Find your kind of comfort.', 'Fresh choices for every appetite.'],
    plan: ['Plan your month.', 'Your days, your meals and a little surprise every week.'],
    cart: ['Your bag', ''],
    profile: ['My account', 'Meals, little wins and the details that matter.'],
    saved: ['Saved for your next craving.', 'Your favourites, all in one place.'],
    orders: ['Your orders', 'Track a meal or bring back a favourite.'],
  };
  return (
    <div className={tab === 'cart' ? 'fe-app fe-shopping' : 'fe-app'}>
      <header className="fe-header">
        <button className="fe-brand-button" onClick={() => go('home')}>
          <Logo />
        </button>
        <button className="fe-location" onClick={() => setSheet('addresses')}>
          <MapPin size={20} />
          <span>
            <small>DELIVERING TO</small>
            <strong>
              {state.profile.addresses[0]?.label ?? 'Add an address'} ·{' '}
              {state.profile.addresses[0]?.sector ?? 'Gurugram'}
            </strong>
          </span>
          <ChevronRight size={16} />
        </button>
        <div className="fe-header-right">
          <button
            className="fe-icon"
            onClick={() => setSheet('notifications')}
            aria-label="Notifications"
          >
            <Bell size={21} />
          </button>
          <button
            className="fe-bag"
            onClick={() => go('cart')}
            aria-label={'Open bag, ' + count + ' items'}
          >
            <ShoppingBag size={21} />
            <span>{count}</span>
          </button>
          <button className="fe-avatar" onClick={() => go('profile')} aria-label="Your profile">
            {state.profile.name[0]}
          </button>
        </div>
      </header>
      <div className="fe-desktop-nav">
        {(['home', 'menu', 'plan', 'orders', 'saved'] as Tab[]).map((t) => (
          <button key={t} className={tab === t ? 'active' : ''} onClick={() => go(t)}>
            {t === 'plan' ? 'Lunch Club' : t[0].toUpperCase() + t.slice(1)}
          </button>
        ))}
        <button onClick={() => setSheet('work')}>
          <BriefcaseBusiness size={16} /> Meals for your team
        </button>
      </div>
      <main className="fe-main">
        {tab!=='home'&&<div className="fe-page-title"><div><p className="fe-eyebrow">{tab==='plan'?'THE LUNCH CLUB':'FOOD EXPRESSO'}</p><h1>{headings[tab][0]}</h1><p>{headings[tab][1]}</p></div></div>}
{(tab === 'home' || tab === 'menu') && (
          <>
            <form
              className="fe-search"
              onSubmit={(e) => {
                e.preventDefault();
                go('menu');
              }}
            >
              <Search size={21} />
              <input
                aria-label="Search the menu"
                placeholder="Thali, rajma rice, a little paneer…"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setTab('menu');
                }}
              />
              {search && (
                <button type="button" aria-label="Clear search" onClick={() => setSearch('')}>
                  <X size={18} />
                </button>
              )}
              <button
                type="button"
                className="fe-filter"
                aria-label="Filter menu"
                onClick={() => setFilters(!filters)}
              >
                <SlidersHorizontal size={19} />
                <span>Filters</span>
              </button>
            </form>
            {filters && (
              <div className="fe-filter-panel">
                <label>
                  Budget
                  <select
                    value={under ? 'under' : 'any'}
                    onChange={(e) => setUnder(e.target.value === 'under')}
                  >
                    <option value="any">Any price</option>
                    <option value="under">Under ₹200</option>
                  </select>
                </label>
                <label>
                  Preference
                  <select value={diet} onChange={(e) => setDiet(e.target.value)}>
                    <option>All</option>
                    <option>Veg</option>
                    <option>Non-veg</option>
                  </select>
                </label>
                <label>
                  Sort by
                  <select value={sort} onChange={(e) => setSort(e.target.value)}>
                    <option>Recommended</option>
                    <option>Price: low to high</option>
                    <option>Price: high to low</option>
                  </select>
                </label>
                <button
                  className="fe-text"
                  onClick={() => {
                    setDiet('All');
                    setUnder(false);
                    setSort('Recommended');
                    setCategory('All');
                    setSearch('');
                  }}
                >
                  Reset
                </button>
              </div>
            )}
          </>
        )}
        {tab === 'home' && (
          <>
            <CampaignHero items={items} busy={!!detail||!!sheet||filters} open={p=>{pick([]);setDetail(p)}}/>
            <div className="fe-section-heading">
              <h2>What are you in the mood for?</h2>
              <button onClick={() => choose('All')}>Full menu</button>
            </div>
            <div className="fe-category-rail">
              {categories.slice(1).map((c, i) => (
                <button key={c} onClick={() => choose(c)}>
                  <span>
                    <img src={'/images/menu/' + categoryImages[i + 1] + '.jpg'} alt="" />
                  </span>
                  {c === 'Rice bowls' ? 'Rice combos' : c}
                </button>
              ))}
            </div>
            <div className="fe-moods">
              <button onClick={() => choose('Thalis')}>
                <UtensilsCrossed size={21} />
                <span>
                  A full meal<small>Thalis, made complete</small>
                </span>
              </button>
              <button onClick={() => choose('Rice bowls')}>
                <Leaf size={21} />
                <span>
                  Comfort in a bowl<small>Rajma, chole & more</small>
                </span>
              </button>
              <button onClick={() => setSheet('work')}>
                <BriefcaseBusiness size={21} />
                <span>
                  Lunch for the team<small>Office meal enquiries</small>
                </span>
              </button>
            </div>
            <div className="fe-section-heading">
              <div>
                <p className="fe-eyebrow">THE THALI EDIT</p>
                <h2>A little of everything you love.</h2>
              </div>
              <button onClick={() => choose('Thalis')}>View all thalis</button>
            </div>
            <div className="fe-grid fe-home-grid">
              {['veg-thali', 'special-veg-thali', 'butter-chicken-thali', 'amritsari-thali']
                .map((id) => items.find((x) => x.id === id))
                .filter((p): p is Product => !!p)
                .map((p) => (
                  <Card key={p.id} p={p} />
                ))}
            </div>
            <section className="fe-club-banner">
              <div className="fe-club-icon">
                <CalendarDays size={30} />
              </div>
              <div>
                <span className="fe-eyebrow">MAKE LUNCH A HABIT</span>
                <h2>Your calendar. Your lunch.</h2>
                <p>Choose your meal count, skip busy days and enjoy a surprise every week.</p>
              </div>
              <button className="fe-primary" onClick={() => go('plan')}>
                Explore Lunch Club
              </button>
            </section>
            <div className="fe-section-heading">
              <h2>For your next comfort craving.</h2>
              <button onClick={() => choose('All')}>Explore menu</button>
            </div>
            <div className="fe-grid fe-home-grid">
              {['rajma-rice', 'kadhai-paneer', 'paneer-tikka', 'chole-rice']
                .map((id) => items.find((x) => x.id === id))
                .filter((p): p is Product => !!p)
                .map((p) => (
                  <Card key={p.id} p={p} />
                ))}
            </div>
            <div className="fe-signoff">
              <span>Good food belongs in your everyday.</span>
              <Logo small />
              <p>From our kitchen in Gurugram, to your lunch break.</p>
            </div>
          </>
        )}
        {tab === 'menu' && (
          <>
            <div className="fe-chips">
              {categories.map((c) => (
                <button
                  key={c}
                  className={category === c ? 'active' : ''}
                  onClick={() => setCategory(c)}
                >
                  {c}
                </button>
              ))}
            </div>
            <div className="fe-section-heading">
              <h2>
                {search
                  ? 'Results for “' + search + '”'
                  : category === 'All'
                  ? 'Something for every appetite.'
                  : category}
              </h2>
              <div className="fe-flow-tabs">
                <button aria-pressed={single} onClick={() => setSingle(true)}>
                  List
                </button>
                <button aria-pressed={!single} onClick={() => setSingle(false)}>
                  Grid
                </button>
              </div>
            </div>
            {filtered.length ? (
              <div className={single ? 'fe-grid fe-single' : 'fe-grid fe-dual'}>
                {filtered.map((p) => (
                  <Card key={p.id} p={p} />
                ))}
              </div>
            ) : (
              <Empty
                title="Let’s try something else"
                text="No dishes match these filters."
                action={
                  <button
                    className="fe-primary"
                    onClick={() => {
                      setSearch('');
                      setCategory('All');
                      setDiet('All');
                      setUnder(false);
                    }}
                  >
                    Show every dish
                  </button>
                }
              />
            )}
          </>
        )}
        {tab === 'saved' && (
          <>
            {items.filter((p) => state.favourites.includes(p.id)).length ? (
              <div className="fe-grid">
                {items
                  .filter((p) => state.favourites.includes(p.id))
                  .map((p) => (
                    <Card key={p.id} p={p} />
                  ))}
              </div>
            ) : (
              <Empty
                icon={<Heart />}
                title="Keep the good ones close"
                text="Tap a heart on a dish to save it here."
                action={
                  <button className="fe-primary" onClick={() => choose('All')}>
                    Find a favourite
                  </button>
                }
              />
            )}
          </>
        )}
        {tab === 'plan' && <MonthlyPlanner />}
        {tab === 'cart' && (
          <Checkout
            onMenu={() => choose('All')}
            onPlaced={(o) => {
              placed(o);
              go('orders');
            }}
          />
        )}
        {tab === 'orders' && success && (
          <section className="fe-panel fe-success">
            <span className="fe-seal">
              <Check size={37} strokeWidth={3} />
            </span>
            <h2>Order placed!</h2>
            <p>
              {success.slot} · {money(success.total)}
            </p>
            <p>{success.address}</p>
            <button
              className="fe-primary"
              onClick={() => {
                setOrder(success);
                placed(null);
              }}
            >
              Track order
            </button>
          </section>
        )}
        {tab === 'orders' && !success && (
          <div className="fe-order-list">
            {state.orders
              .filter((o) => o.customerId === state.profile.id)
              .map((o) => (
                <button key={o.id} className="fe-order" onClick={() => setOrder(o)}>
                  <img src={o.items[0]?.image} alt="" />
                  <div>
                    <span className="fe-eyebrow">
                      {o.id} · {readableDate(o.date)}
                    </span>
                    <h3>{o.items.map((i) => i.name).join(', ')}</h3>
                    <p>
                      {o.slot} · {money(o.total)}
                    </p>
                    <span className={'fe-status status-' + o.status.toLowerCase().replaceAll(' ', '-')}>
                      {o.status}
                    </span>
                  </div>
                  <ChevronRight size={20} />
                </button>
              ))}
            {!state.orders.some((o) => o.customerId === state.profile.id) && (
              <Empty
                icon={<Package />}
                title="Your first meal is waiting"
                text="Placed orders will appear here."
                action={
                  <button className="fe-primary" onClick={() => choose('Thalis')}>
                    Explore thalis
                  </button>
                }
              />
            )}
          </div>
        )}
        {tab === 'profile' && (
          <>
            <section className="fe-profile-card">
              <div className="fe-profile-avatar">{state.profile.name[0]}</div>
              <div>
                <h2>{state.profile.name}</h2>
                <p>{state.profile.email}</p>
              </div>
              <button className="fe-text" onClick={() => setSheet('edit-profile')}>
                Edit profile
              </button>
            </section>
            <button className="fe-rewards-card" onClick={() => setSheet('rewards')}>
              <Gift size={30} />
              <div>
                <h2>A little thank-you for lunch.</h2>
                <p>
                  {rewards.available
                    ? 'You have ' + rewards.available + ' lunch reward ready.'
                    : rewards.stamps + ' of 5 qualifying lunches. Your next treat is on its way.'}
                </p>
                <div className="fe-stamps">
                  {[0, 1, 2, 3, 4].map((i) => (
                    <span key={i} className={i < rewards.stamps ? 'stamped' : ''}>
                      {i < rewards.stamps ? <Check size={19} /> : <UtensilsCrossed size={17} />}
                    </span>
                  ))}
                  <span className="fe-stamp-gift">
                    <Gift size={20} />
                  </span>
                </div>
              </div>
              <ChevronRight />
            </button>
            <div className="fe-profile-grid">
              {[
                {
                  icon: Package,
                  label: 'Your orders',
                  text: 'Track, view details & reorder',
                  action: () => go('orders'),
                },
                {
                  icon: CalendarDays,
                  label: 'Your Lunch Club',
                  text: 'Calendar, swaps & meal credits',
                  action: () => go('plan'),
                },
                {
                  icon: Heart,
                  label: 'Saved favourites',
                  text: 'All your comfort picks',
                  action: () => go('saved'),
                },
                {
                  icon: MapPin,
                  label: 'Delivery addresses',
                  text: 'Home, office & instructions',
                  action: () => setSheet('addresses'),
                },
                {
                  icon: BriefcaseBusiness,
                  label: 'Food Expresso for Work',
                  text: 'Plan lunch for your team',
                  action: () => setSheet('work'),
                },
                {
                  icon: Headphones,
                  label: 'Help & support',
                  text: 'Get help with your meal',
                  action: () => setSheet('help'),
                },
              ].map(({ icon: Icon, label, text, action }) => (
                <button key={label} onClick={action}>
                  <Icon />
                  <span>
                    <b>{label}</b>
                    <small>{text}</small>
                  </span>
                  <ChevronRight size={18} />
                </button>
              ))}
            </div>
            <label className="fe-consent">
              <input
                type="checkbox"
                checked={!!state.profile.updatesConsent}
                onChange={(e) => {
                  setState((s) => ({
                    ...s,
                    profile: { ...s.profile, updatesConsent: e.target.checked },
                  }));
                  toast('Communication preference saved on this browser.');
                }}
              />
              <span>
                <b>Meal reminders & offers</b>
                <small>Optional. You can turn these off anytime.</small>
              </span>
            </label>
          </>
        )}
      </main>
      <nav className="fe-bottom-nav" aria-label="Main navigation">
        {[
          { id: 'home', icon: Home, label: 'Home' },
          { id: 'menu', icon: UtensilsCrossed, label: 'Menu' },
          { id: 'plan', icon: CalendarDays, label: 'Lunch Club' },
          { id: 'cart', icon: ShoppingBag, label: 'Bag' + (count ? ' · ' + count : '') },
          { id: 'profile', icon: UserRound, label: 'You' },
        ].map(({ id, icon: Icon, label }) => (
          <button
            key={id}
            className={id === 'cart' && count ? 'fe-full-bag' : tab === id ? 'active' : ''}
            onClick={() => go(id as Tab)}
          >
            <span>{id === 'cart' && count ? money(subtotal) : <Icon size={21} />}</span>
            {label}
          </button>
        ))}
      </nav>
      {detail && (
        <Modal title={detail.name} onClose={() => setDetail(null)} wide>
          <div className="fe-detail">
            <img className="fe-detail-photo" src={detail.image} alt={detail.name} />
            <div className="fe-detail-body">
              <div className="fe-micro">
                <Veg veg={detail.veg} />
                {detail.category}
              </div>
              <h2>{detail.name}</h2>

              <h3>{detail.category === 'Thalis' ? 'Inside your thali' : 'About your dish'}</h3>
              <div className="fe-ingredients">
                {detail.contents
                  .replace(/\.$/, '')
                  .split(/, | and /)
                  .map((x, i) => (
                    <span key={i}>
                      <Check size={16} />
                      {x.charAt(0).toUpperCase() + x.slice(1)}
                    </span>
                  ))}
              </div>
              <p className="fe-note">Confirm allergies with the kitchen before ordering.</p>
              <h3>Make it your kind of meal</h3>
              <div className="fe-pairings">
                {items
                  .filter(
                    (p) =>
                      (detail.category === 'Curries'
                        ? ['tawa-roti', 'jeera-rice']
                        : ['butter-naan', 'dal-tadka']
                      ).includes(p.id) &&
                      p.id !== detail.id &&
                      p.available &&
                      p.stock > (state.cart.find((c) => c.productId === p.id)?.quantity ?? 0)
                  )
                  .map((p) => (
                    <button
                      key={p.id}
                      aria-pressed={extras.includes(p.id)}
                      onClick={() => {
                        pick((v) => (v.includes(p.id) ? v.filter((id) => id !== p.id) : [...v, p.id]));
                      }}
                    >
                      <img src={p.image} alt="" />
                      <span>
                        {p.name}
                        <small>
                          {extras.includes(p.id) ? 'Added' : 'Extra'} · {money(p.price)}
                        </small>
                      </span>
                      {extras.includes(p.id) ? <Check size={19} /> : <Plus size={17} />}
                    </button>
                  ))}
              </div>
              <p className="fe-note">
                <b>Allergens:</b> {detail.allergens}
              </p>
              <div className="fe-detail-footer">
                <b key={extras.length} aria-live="polite">
                  {money(
                    detail.price +
                      items.filter((p) => extras.includes(p.id)).reduce((n, p) => n + p.price, 0)
                  )}
                </b>
                <button
                  className="fe-primary"
                  disabled={
                    !detail.available ||
                    detail.stock <= (state.cart.find((c) => c.productId === detail.id)?.quantity ?? 0)
                  }
                  onClick={() => {
                    addToCart(detail.id);
                    extras.forEach(addToCart);
                    setDetail(null);
                    pick([]);
                    toast(detail.name + ' added to your bag.');
                  }}
                >
                  {detail.available && detail.stock > 0 ? 'Add to bag' : 'Unavailable'}{' '}
                  <Plus size={18} />
                </button>
              </div>
            </div>
          </div>
        </Modal>
      )}
      {sheet === 'addresses' && <AddressBook onClose={() => setSheet('')} />}
      {sheet === 'work' && <WorkForm onClose={() => setSheet('')} />}
      {order && (
        <OrderDetails
          order={state.orders.find((o) => o.id === order.id) ?? order}
          onClose={() => setOrder(null)}
        />
      )}
      {sheet === 'rewards' && (
        <Modal title="Lunch tastes better with a little reward." onClose={() => setSheet('')}>
          <div className="fe-reward-explain">
            <Gift size={44} />
            <h2>Five lunches. A treat on the sixth.</h2>
            <p>
              Every paid, fulfilled standard lunch earns one stamp. After five qualifying lunches, get
              50% off one standard lunch, capped at ₹100.
            </p>
            <ul>
              <li>Choose an eligible thali or rice combo.</li>
              <li>Redeem one reward at checkout when it is ready.</li>
              <li>No stacking with coupons, meal passes or office deals.</li>
              <li>Cancelled meals never earn stamps. A cancelled reward order returns the reward.</li>
            </ul>

            <p>
              {rewards.paid} qualifying lunches · {rewards.available} rewards available
            </p>
          </div>
        </Modal>
      )}
      {sheet === 'notifications' && (
        <Modal title="Your updates" onClose={() => setSheet('')}>
          <Empty
            icon={<Bell />}
            title="You’re all caught up"
            text="Check your orders for meal updates."
            action={
              <button
                className="fe-primary"
                onClick={() => {
                  setSheet('');
                  go('orders');
                }}
              >
                View orders
              </button>
            }
          />
        </Modal>
      )}
      {sheet === 'edit-profile' && (
        <Modal title="Your details" onClose={() => setSheet('')}>
          <form
            className="fe-form"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              setState((s) => ({
                ...s,
                profile: {
                  ...s.profile,
                  name: String(f.get('name')),
                  email: String(f.get('email')),
                  phone: String(f.get('phone')),
                  preferences: String(f.get('diet')),
                },
              }));
              setSheet('');
              toast('Profile updated.');
            }}
          >
            <label>
              Name
              <input name="name" required defaultValue={state.profile.name} />
            </label>
            <label>
              Email
              <input name="email" type="email" required defaultValue={state.profile.email} />
            </label>
            <label>
              Phone
              <input
                name="phone"
                inputMode="tel"
                pattern="[0-9]{10}"
                required
                defaultValue={state.profile.phone}
              />
            </label>
            <label>
              Food preference
              <select name="diet" defaultValue={state.profile.preferences}>
                <option>Vegetarian</option>
                <option>Non-vegetarian</option>
                <option>No preference</option>
              </select>
            </label>
            <button className="fe-primary">Save details</button>
          </form>
        </Modal>
      )}
      {sheet === 'help' && (
        <Modal title="A little help with your meal" onClose={() => setSheet('')}>
          <p>
            Choose an order in Your orders for its status and cancellation options. For allergies or
            portion details, confirm with the kitchen before ordering.
          </p>
          <form
            className="fe-form"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              setState((s) => ({
                ...s,
                activity: [
                  {
                    id: uid('help'),
                    text: 'Support request from ' + s.profile.name + ': ' + String(f.get('message')),
                    time: new Date().toISOString(),
                    type: 'Support',
                  },
                  ...s.activity,
                ],
              }));
              toast('Support request saved.');
              setSheet('');
            }}
          >
            <label>
              What can we help with?
              <textarea
                required
                name="message"
                placeholder="Tell us the order number and what happened…"
              />
            </label>
            <button className="fe-primary">Save support request</button>
          </form>
        </Modal>
      )}
    </div>
  );
}
function Checkout({ onMenu, onPlaced }: { onMenu: () => void; onPlaced: (o: Order) => void }) {
  const { state, setState, addToCart, toast } = useStore();
  const [address, setAddress] = useState(state.profile.addresses[0]?.id ?? '');
  const days = scheduledDays();
  const [scheduled, setScheduled] = useState(false);
  const [day, setDay] = useState(days[0]);
  const [slot, setSlot] = useState('12:30–1:00 PM');
  const [code, setCode] = useState('');
  const [applied, setApplied] = useState('');
  const [reward, setReward] = useState(false);
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [addAddress, setAddAddress] = useState(false);
  const rows = state.cart
    .map((r) => ({ ...r, p: state.products.find((p) => p.id === r.productId) }))
    .filter((r) => !!r.p);
  const coupon = state.coupons.find((c) => c.code === applied);
  const t = calculateTotals({
    rows: rows.map((r) => ({ price: r.p!.price, quantity: r.quantity })),
    coupon: reward ? undefined : coupon,
    points: 0,
    redeem: false,
    deliveryFee: state.settings.deliveryFee,
    freeAbove: state.settings.freeAbove,
  });
  const points = loyalty(state.orders, state.profile.id);
  const rd = reward && points.available > 0 ? rewardDiscount(state.products, state.cart) : 0;
  const total = t.total - rd;
  const { goal, best, savedFee, sides } = bagOptions(state, t.subtotal, t.discount + rd, reward);
  function place() {
    if (busy) return;
    const delivery = deliveryLabel(scheduled, day, slot);
    if (!delivery) {
      toast('Choose an available time or deliver now.');
      return;
    }
    const a = state.profile.addresses.find((a) => a.id === address);
    if (!a) {
      toast('Choose a delivery address.');
      return;
    }
    if (
      !state.settings.sectors
        .split(',')
        .map((x) => x.trim())
        .includes(a.sector)
    ) {
      toast('That sector is outside our delivery area.');
      return;
    }
    if (!state.settings.accepting) {
      toast('The kitchen is not accepting orders right now.');
      return;
    }
    if (rows.some((r) => !r.p!.available || r.p!.archived || r.p!.stock < r.quantity)) {
      toast('A dish is no longer available in that quantity. Please update your bag.');
      return;
    }
    setBusy(true);
    const o: Order = {
      id: uid('FE').toUpperCase(),
      customerId: state.profile.id,
      customer: state.profile.name,
      items: rows.map((r) => ({
        productId: r.p!.id,
        name: r.p!.name,
        price: r.p!.price,
        quantity: r.quantity,
        image: r.p!.image,
      })),
      subtotal: t.subtotal,
      discount: t.discount + rd,
      redeemed: 0,
      delivery: t.delivery,
      total,
      status: 'Placed',
      date: new Date().toISOString(),
      slot: delivery,
      address: a.label + ', ' + a.line + ', ' + a.sector,
      payment: 'Pay on delivery',
      notes,
      pointsAwarded: false,
      loyaltyReward: rd > 0,
      rewardQualifying: !rd && !t.discount && rows.some((r) => STANDARD_MEALS.includes(r.productId)),
    };
    setState((s) => ({
      ...s,
      cart: [],
      orders: [o, ...s.orders],
      products: s.products.map((p) => ({
        ...p,
        stock: p.stock - (rows.find((r) => r.productId === p.id)?.quantity ?? 0),
      })),
      activity: [
        {
          id: uid('ac'),
          text: o.id + ' placed.',
          time: new Date().toISOString(),
          type: 'Order',
        },
        ...s.activity,
      ],
    }));
    onPlaced(o);
  }
  if (!rows.length)
    return (
      <Empty
        icon={<ShoppingBag />}
        title="A good meal starts here"
        text="Your bag is waiting for a little comfort."
        action={
          <button className="fe-primary" onClick={onMenu}>
            Explore the menu
          </button>
        }
      />
    );
  return (
    <div className="fe-flow fe-quick">
      <section className="fe-panel fe-form">
        <div className="fe-destination">
          <MapPin size={19} />
          <select
            aria-label="Delivery address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
          >
            <option value="">Choose address</option>
            {state.profile.addresses.map((a) => (
              <option key={a.id} value={a.id}>
                {a.label} · {a.line} · {a.sector}
              </option>
            ))}
          </select>
          <button className="fe-text" onClick={() => setAddAddress(true)}>
            + Add
          </button>
        </div>
        <div className="fe-flow-tabs">
          <button aria-pressed={!scheduled} onClick={() => setScheduled(false)}>
            Deliver now
          </button>
          <button
            aria-pressed={scheduled}
            onClick={() => {
              if (!days.includes(day)) setDay(days[0]);
              setScheduled(true);
            }}
          >
            Schedule
          </button>
        </div>
        {scheduled && (
          <div className="fe-form-pair">
            <label>
              Delivery day
              <select value={day} onChange={(e) => setDay(e.target.value)}>
                {days.map((v) => (
                  <option key={v} value={v}>
                    {readableDate(v)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Lunch slot
              <select value={slot} onChange={(e) => setSlot(e.target.value)}>
                {lunchSlots.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
          </div>
        )}
      </section>
      <section className="fe-panel">
        <div className="fe-bag-heading">
          <h2>Your meal</h2>
          <button className="fe-text" onClick={onMenu}>
            + Add more
          </button>
        </div>
        {rows.map((r) => (
          <div className="fe-cart-row" key={r.productId}>
            <img src={r.p!.image} alt="" />
            <div>
              <Veg veg={r.p!.veg} />
              <b>{r.p!.name}</b>
              <p>{money(r.p!.price)}</p>
            </div>
            <Quantity id={r.productId} quantity={r.quantity} />
          </div>
        ))}

        <details>
          <summary>Cooking instructions</summary>
          <textarea
            aria-label="Kitchen instructions"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Less spicy, call at reception…"
          />
        </details>
      </section>
      <section className="fe-panel fe-deals">
        {(goal || !!savedFee) && (
          <div className="fe-goal" aria-live="polite">
            <b>{goal?.title ?? 'Free delivery unlocked'}</b>
            <small>{goal?.detail ?? 'You saved ' + money(savedFee) + ' on delivery'}</small>
            <div>
              <i style={{ transform: 'scaleX(' + (goal ? t.subtotal / goal.target : 1) + ')' }} />
            </div>
          </div>
        )}
        {best ? (
          <div className="fe-bag-heading">
            <b>
              {best.code} · Save {money(best.amount)}
            </b>
            <button
              className="fe-text"
              onClick={() => {
                setReward(false);
                setApplied(best.code);
              }}
            >
              {t.discount ? 'Switch' : 'Apply'}
            </button>
          </div>
        ) : (
          !!(t.discount + rd) && (
            <div className="fe-bag-heading fe-green">
              <b>{rd ? 'Lunch reward' : applied} applied</b>
              <button
                className="fe-text"
                onClick={() => {
                  setApplied('');
                  setReward(false);
                }}
              >
                Remove
              </button>
            </div>
          )
        )}
        <details>
          <summary>Offers & rewards</summary>{' '}
          <form
            className="fe-coupon"
            onSubmit={(e) => {
              e.preventDefault();
              const c = state.coupons.find((c) => c.active && c.code === code.trim().toUpperCase());
              if (!c || t.subtotal < c.minimum) {
                toast('Code unavailable or minimum spend not met.');
                return;
              }
              setApplied(c.code);
              setReward(false);
              toast('Offer applied.');
            }}
          >
            <input
              aria-label="Offer code"
              placeholder="Offer code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
            <button>Apply</button>
          </form>
          {applied && (
            <button
              className="fe-text"
              onClick={() => {
                setApplied('');
                setCode('');
              }}
            >
              Remove {applied}
            </button>
          )}
          {state.coupons
            .filter((c) => c.active)
            .map((c) => (
              <p className="fe-note" key={c.id}>
                {c.code} ·{' '}
                {c.type === 'percentage'
                  ? c.value + '% off up to ' + money(c.maximum)
                  : money(Math.min(c.value, c.maximum)) + ' off'}{' '}
                · Min {money(c.minimum)}
              </p>
            ))}
          <label className="fe-consent">
            <input
              type="checkbox"
              checked={reward}
              disabled={points.available < 1 || !rewardDiscount(state.products, state.cart)}
              onChange={(e) => {
                setReward(e.target.checked);
                setApplied('');
              }}
            />
            <span>
              Use a lunch reward
              <small>
                {points.available
                  ? points.available + ' available · 50% off one eligible lunch, up to ₹100'
                  : 'Earn 5 qualifying fulfilled lunches to unlock.'}
              </small>
            </span>
          </label>
        </details>
      </section>
      {!!sides.length && (
        <section className="fe-sides">
          <h3>Goes well with your meal</h3>
          <div>
            {sides.map((p) => (
              <button key={p.id} onClick={() => addToCart(p.id)}>
                <img src={p.image} alt="" />
                <span>
                  {p.name}
                  <b>+ {money(p.price)}</b>
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
      <section className="fe-panel fe-bill" id="bag-total">
        <h2>Bill details</h2>
        <p>
          <span>Item total</span>
          <b>{money(t.subtotal)}</b>
        </p>
        <p>
          <span>Delivery fee</span>
          <b>
            {!!savedFee && <del>{money(savedFee)} </del>}
            {t.delivery ? money(t.delivery) : 'Free'}
          </b>
        </p>
        {!!(t.discount + rd) && (
          <p className="fe-green">
            <span>{rd ? 'Lunch reward' : applied}</span>
            <b>−{money(t.discount + rd)}</b>
          </p>
        )}
        <p className="fe-total">
          <b>To pay</b>
          <b>{money(total)}</b>
        </p>
        {!!(t.discount + rd + savedFee) && (
          <div className="fe-save-note">You save {money(t.discount + rd + savedFee)} on this order</div>
        )}
      </section>
      <div className="fe-place">
        <a href="#bag-total" key={total}>
          <b>{money(total)} ↑</b>
          <small>Pay on delivery</small>
        </a>
        <button
          className="fe-primary"
          disabled={busy}
          onClick={() => (address ? place() : setAddAddress(true))}
        >
          {address ? 'Place order →' : 'Add address'}
        </button>
      </div>
      {addAddress && <AddressBook onClose={() => setAddAddress(false)} />}
    </div>
  );
}
