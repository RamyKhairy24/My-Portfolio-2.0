'use client';

import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import type { SiteContent } from '@/lib/schema';
import { Reveal, SplitWords } from './primitives';

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967295;
}

/** Lays skills out as a constellation: spread left→right, jittered by name hash. */
function layout(items: string[], w: number, h: number) {
  return items.map((name, i) => {
    const t = items.length === 1 ? 0.5 : i / (items.length - 1);
    const x = 24 + t * (w - 48) + (hash(name + 'x') - 0.5) * 30;
    const y = 24 + hash(name) * (h - 48);
    return { name, x, y, r: 1.6 + hash(name + 'r') * 1.8 };
  });
}

function Constellation({ category, items, index }: { category: string; items: string[]; index: number }) {
  const [hover, setHover] = useState<string | null>(null);
  const W = 320, H = 150;
  const stars = useMemo(() => layout(items, W, H), [items]);
  const path = stars.map((s, i) => `${i ? 'L' : 'M'}${s.x.toFixed(1)},${s.y.toFixed(1)}`).join(' ');

  return (
    <div className="group relative h-full overflow-hidden rounded-2xl border border-cream/[0.08] bg-void/55 p-6 backdrop-blur-sm transition-colors duration-500 hover:border-gold/25 sm:p-8">
      <div className="flex items-baseline justify-between">
        <h3 className="font-serif text-3xl italic text-cream">{category}</h3>
        <span className="eyebrow text-cream/30">
          {String(index + 1).padStart(2, '0')} · {items.length} stars
        </span>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="mt-4 h-auto w-full" aria-hidden>
        <motion.path
          d={path}
          fill="none"
          stroke="rgba(201,169,110,0.35)"
          strokeWidth={0.7}
          strokeDasharray="2 3"
          initial={{ pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 2, ease: 'easeInOut' }}
        />
        {stars.map((s, i) => {
          const lit = hover === s.name;
          return (
            <motion.g
              key={s.name}
              initial={{ opacity: 0, scale: 0 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 + i * 0.08, duration: 0.6 }}
              style={{ transformOrigin: `${s.x}px ${s.y}px` }}
            >
              <circle cx={s.x} cy={s.y} r={lit ? 10 : 5} fill={lit ? 'rgba(230,210,168,0.25)' : 'rgba(245,242,237,0.06)'} style={{ transition: 'all .3s' }} />
              <circle cx={s.x} cy={s.y} r={lit ? s.r + 1.4 : s.r} fill={lit ? '#e6d2a8' : '#f5f2ed'} style={{ transition: 'all .3s' }} />
              {lit && (
                <text x={s.x} y={s.y - 12} textAnchor="middle" className="fill-gold-soft font-wide" fontSize="7" letterSpacing="1">
                  {s.name.toUpperCase()}
                </text>
              )}
            </motion.g>
          );
        })}
      </svg>

      <ul className="mt-5 flex flex-wrap gap-x-4 gap-y-2">
        {items.map((s) => (
          <li
            key={s}
            onMouseEnter={() => setHover(s)}
            onMouseLeave={() => setHover(null)}
            className={`cursor-default text-[15px] transition-colors duration-300 ${hover === s ? 'text-gold-soft' : 'text-cream/60'}`}
          >
            {s}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Constellations({ skills }: Pick<SiteContent, 'skills'>) {
  return (
    <section id="skills" className="relative py-28 sm:py-36">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="mb-16 grid items-end gap-8 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <Reveal>
              <div className="mb-8 flex items-center gap-4">
                <span className="h-px w-12 bg-gold/50" />
                <span className="eyebrow text-gold/80">04 — The constellations</span>
              </div>
            </Reveal>
            <h2 className="font-serif text-6xl leading-[0.9] sm:text-8xl">
              <SplitWords text="Technical" className="block" />
              <SplitWords text="night sky." className="block italic text-gold-shine" delay={0.12} />
            </h2>
          </div>
          <Reveal className="lg:col-span-4" delay={0.2}>
            <p className="text-base leading-relaxed text-cream/55">
              The tools I navigate by, mapped as constellations. Hover any skill to find its star.
            </p>
          </Reveal>
        </div>
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {skills.map((g, i) => (
            <Reveal key={g.category} delay={(i % 3) * 0.08}>
              <Constellation category={g.category} items={g.items} index={i} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
