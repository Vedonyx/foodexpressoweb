'use client';
import { useState, useRef, useEffect } from 'react';
import { getStories } from '@/lib/campaigns';
import { money } from '@/lib/domain';
import type { Product } from '@/lib/model';
export function CampaignHero({
  items,
  open,
  busy,
}: {
  items: Product[];
  open: (p: Product) => void;
  busy: boolean;
}) {
  const stories = getStories(items);
  const [page, move] = useState(0),
    [hold, pause] = useState(false),
    [reduced, reduce] = useState(false),
    [hidden, hide] = useState(false);
  const start = useRef<number | null>(null),
    skipped = useRef(false);
  const n = stories.length,
    i = page < n ? page : 0,
    t = stories[i];
  const next = (offset: number) => move((i + offset + n) % n);
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => reduce(media.matches),
      focus = () => hide(document.hidden);
    update();
    focus();
    media.addEventListener('change', update);
    document.addEventListener('visibilitychange', focus);
    return () => {
      media.removeEventListener('change', update);
      document.removeEventListener('visibilitychange', focus);
    };
  }, []);
  const still = hold || reduced || busy || hidden;
  useEffect(() => {
    if (still || n < 2) return;
    const timer = setTimeout(() => move((i + 1) % n), 5700);
    return () => clearTimeout(timer);
  }, [still, i, n]);
  if (!t) return null;
  return (
    <section
      className={'tableHero' + (still ? ' held' : '')}
      aria-label="Food Expresso specials"
      style={{ backgroundColor: t.bg }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') next(-1);
        if (e.key === 'ArrowRight') next(1);
      }}
      onPointerDown={() => pause(true)}
      onPointerCancel={() => pause(false)}
      onPointerUp={() => pause(false)}
      onPointerLeave={() => pause(false)}
    >
      <button
        className="tableStory"
        aria-label={'View ' + t.dish.name + ' for ' + money(t.dish.price)}
        onTouchStart={(e) => {
          start.current = e.touches[0].clientX;
          skipped.current = false;
        }}
        onTouchEnd={(e) => {
          if (start.current === null) return;
          const delta = e.changedTouches[0].clientX - start.current;
          if (Math.abs(delta) > 42) {
            skipped.current = true;
            next(delta < 0 ? 1 : -1);
          }
          start.current = null;
        }}
        onClick={(e) => {
          if (!skipped.current || !e.detail) open(t.dish);
          skipped.current = false;
        }}
      >
        <img
          key={t.id}
          src={t.dish.image}
          fetchPriority="high"
          alt={t.dish.name}
          draggable={false}
        />
        <span style={{position:"absolute",inset:"auto 0 0",padding:"18px 20px 40px",background:"linear-gradient(transparent,#140907d9)",color:"white",textAlign:"left",fontSize:"clamp(16px,3vw,30px)",fontWeight:800}}>{t.dish.name} · {money(t.dish.price)}{!!t.dish.discountPercent&&" · "+t.dish.discountPercent+"% OFF"}</span>
      </button>
      {n > 1 && (
        <div className="tableRail">
          {stories.map((s, j) => (
            <button key={s.id} aria-pressed={j === i} aria-label={s.dish.name} onClick={() => move(j)}>
              <i />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
