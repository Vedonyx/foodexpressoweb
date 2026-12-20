'use client';

import type { ReactNode } from 'react';
import { ArrowRight, ArrowUpRight, BriefcaseBusiness, Tag } from 'lucide-react';
import { money } from '@/lib/domain';
import { categoryPreviews, homeCollections, isInStock, type HomeCollection } from '@/lib/home-catalogue';
import type { Product, State } from '@/lib/model';
import { CampaignHero } from './campaign-hero';
import { getStories } from '@/lib/campaigns';

type Props = {
  products: Product[];
  coupons: State['coupons'];
  busy: boolean;
  choose: (category: string, under?: number) => void;
  openPlan: () => void;
  openWork: () => void;
  openProduct: (p: Product) => void;
  renderCard: (p: Product) => ReactNode;
};

export function HomeDiscovery({ products, coupons, busy, choose, openPlan, openWork, openProduct, renderCard }: Props) {
  const available = products.filter(isInStock);
  const previews = categoryPreviews(products);
  const collections = homeCollections(products);
  const thali = available.filter(p => p.category === 'Thalis');
  const spotlight = getStories(products).length > 0;
  const tandoori = available.some(p => p.category === 'Tandoori');
  const activeOffers = coupons.filter(c => c.active && c.value > 0 && c.maximum > 0);
  const featured = collections.filter(section => ['additions', 'discounts', 'thalis', 'bowls'].includes(section.key));
  const more = collections.filter(section => !featured.includes(section));

  const collection = (section: HomeCollection) => (
    <section className="fe-home-collection" key={section.key}>
      <div className="fe-home-heading">
        <h2>{section.title}</h2>
        <button onClick={() => choose(section.category, section.under)}>View menu <ArrowRight size={16}/></button>
      </div>
      <div className="fe-home-dishes">
        {section.items.slice(0,4).map(renderCard)}
      </div>
    </section>
  );

  return <>
    <section className="fe-promo-grid" aria-label="Explore Food Expresso">
      <button className="fe-promo fe-promo-main" onClick={() => choose(thali.length ? 'Thalis' : 'All')}>
        <img src="/images/promotions/everyday-thali.jpg" alt="" fetchPriority="high" />
        <span className="fe-promo-shade"/>
        <span className="fe-promo-content">
          <span className="fe-promo-title">Ghar ka khana.<br/>Har din.</span>
          <span className="fe-promo-description">Comforting Indian meals, made for every day.</span>
          {thali.length > 0 && <span className="fe-promo-price">Thalis from {money(Math.min(...thali.map(p => p.price)))}</span>}
          <span className="fe-promo-cta">{thali.length ? 'Explore thalis' : 'Explore menu'} <ArrowRight size={16}/></span>
        </span>
      </button>
      <div className="fe-promo-side">
        <button className="fe-promo fe-promo-club" onClick={openPlan}>
          <img src="/images/promotions/lunch-club.jpg" alt="" />
          <span className="fe-promo-content">
            <span className="fe-promo-title">Lunch, sorted.</span>
            <span className="fe-promo-description">Plan your meals, your way.</span>
            <span className="fe-promo-cta">Lunch Club <ArrowRight size={14}/></span>
          </span>
        </button>
        <button className="fe-promo fe-promo-tandoor" onClick={() => choose(tandoori ? 'Tandoori' : 'All')}>
          <img src="/images/promotions/tandoor-evening.jpg" alt="" />
          <span className="fe-promo-content">
            <span className="fe-promo-title">From the tandoor</span>
            <span className="fe-promo-description">Smoky, chargrilled favourites.</span>
            <span className="fe-promo-cta">{tandoori ? 'Explore grills' : 'Explore menu'} <ArrowRight size={14}/></span>
          </span>
        </button>
      </div>
    </section>

    <section className="fe-home-categories" aria-label="Browse food categories">
      <div className="fe-home-heading"><h2>What are you craving?</h2><button onClick={() => choose('All')}>Full menu <ArrowRight size={16}/></button></div>
      <div className="fe-category-tiles">
        {previews.map(({ category, label, product }) => (
          <button key={category} onClick={() => choose(category)}>
            <span className="fe-category-picture"><img src={product.image} alt="" loading="lazy"/></span>
            <span>{label}</span>
          </button>
        ))}
      </div>
    </section>

    {activeOffers.length>0&&<section className="fe-home-offers" aria-label="Available offers">
      <div className="fe-home-heading"><h2>Deals for your next order</h2></div>
      <div className="fe-offer-tiles">
        {activeOffers.map((coupon, index) => (
          <button key={coupon.id} className={index % 2 ? 'fe-offer-tile fe-offer-forest' : 'fe-offer-tile'} onClick={() => choose('All')}>
            <span className="fe-offer-icon"><Tag size={22}/></span>
            <span className="fe-offer-copy">
              <strong>{coupon.type==='percentage' ? coupon.value+'% off' : money(coupon.value)+' off'}</strong>
              <small>On {money(coupon.minimum)}+{coupon.type==='percentage' ? ' · up to '+money(coupon.maximum) : ''}</small>
              <span className="fe-offer-code">Use {coupon.code}</span>
            </span>
            <ArrowUpRight size={20}/>
          </button>
        ))}
      </div>
    </section>}

    {featured.map(collection)}

    <section className={"fe-home-spotlight"+(spotlight ? "" : " fe-home-spotlight-single")}>
      {spotlight&&<div>
        <div className="fe-home-heading"><h2>Kitchen spotlight</h2></div>
        <CampaignHero items={products} busy={busy} open={openProduct}/>
      </div>}
      <button className="fe-team-promo" onClick={openWork}>
        <span className="fe-team-icon"><BriefcaseBusiness size={28}/></span>
        <strong>Lunch for your whole team.</strong>
        <span>Office lunches, recurring meal plans and group orders.</span>
        <span className="fe-team-link">Request a quote <ArrowRight size={16}/></span>
      </button>
    </section>

    {more.map(collection)}
    <div className="fe-home-footer">
      <h2>There’s more on the menu.</h2>
      <button className="fe-primary" onClick={() => choose('All')}>Explore all dishes <ArrowRight size={16}/></button>
    </div>
  </>;
}
