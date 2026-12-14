'use client';

import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Award, ArrowUpRight } from 'lucide-react';
import { CERT_CATEGORIES, type Certificate } from '@/lib/schema';
import { Reveal, SplitWords } from './primitives';
import { usePortal } from './Portal';

function StarCard({ cert }: { cert: Certificate }) {
  const travel = usePortal();
  const verifiable = /coursera\.org\/verify/.test(cert.link);
  return (
    <motion.button
      layout
      initial={{ opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.94 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      onClick={() => travel(cert.link, '#c9a96e')}
      disabled={!cert.link}
      data-cursor={verifiable ? 'Verify' : 'View'}
      className="group block w-full text-left"
    >
      <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-cream/10 bg-deep">
        {cert.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={cert.image}
            alt={cert.title}
            loading="lazy"
            className="h-full w-full object-cover opacity-80 transition-all duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06] group-hover:opacity-100"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <Award className="h-10 w-10 text-gold/50" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-void/80 via-void/10 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 flex translate-y-full items-center justify-between border-t border-gold/20 bg-void/85 px-4 py-3 backdrop-blur transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-y-0">
          <span className="font-wide text-[9px] font-semibold uppercase tracking-[0.28em] text-gold-soft">
            {verifiable ? 'Verify credential' : 'View certificate'}
          </span>
          <ArrowUpRight size={14} className="text-gold-soft" />
        </div>
        <span className="touch-only absolute right-3 top-3 rounded-full bg-void/70 px-2.5 py-1 font-wide text-[8px] uppercase tracking-[0.25em] text-cream/80 backdrop-blur">
          Tap to {verifiable ? 'verify' : 'view'}
        </span>
        <span className="absolute left-3 top-3 text-gold/80">✦</span>
      </div>
      <div className="mt-4">
        <h3 className="font-serif text-xl leading-snug text-cream transition-colors group-hover:text-gold-soft">{cert.title}</h3>
        <p className="mt-1 font-wide text-[9px] uppercase tracking-[0.22em] text-cream/40">
          {cert.issuer} · {cert.date}
        </p>
        {cert.note && <p className="mt-1.5 text-xs text-cream/45">{cert.note}</p>}
      </div>
    </motion.button>
  );
}

export function Stars({ certificates }: { certificates: Certificate[] }) {
  const tabs = useMemo(
    () => [{ key: 'all' as const, label: 'All' }, ...CERT_CATEGORIES.filter((c) => certificates.some((x) => x.category === c.key))],
    [certificates]
  );
  const [tab, setTab] = useState<(typeof tabs)[number]['key']>('all');
  const shown = tab === 'all' ? certificates : certificates.filter((c) => c.category === tab);

  return (
    <section id="stars" className="relative py-28 sm:py-36">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="mb-14 flex flex-col justify-between gap-10 lg:flex-row lg:items-end">
          <div>
            <Reveal>
              <div className="mb-8 flex items-center gap-4">
                <span className="h-px w-12 bg-gold/50" />
                <span className="eyebrow text-gold/80">05 — The stars</span>
              </div>
            </Reveal>
            <h2 className="font-serif text-6xl leading-[0.9] sm:text-8xl">
              <SplitWords text="Stars" className="block" />
              <SplitWords text="collected." className="block italic text-gold-shine" delay={0.12} />
            </h2>
          </div>
          <Reveal delay={0.15}>
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter certificates">
              {tabs.map((t) => {
                const count = t.key === 'all' ? certificates.length : certificates.filter((c) => c.category === t.key).length;
                return (
                  <button
                    key={t.key}
                    role="tab"
                    aria-selected={tab === t.key}
                    onClick={() => setTab(t.key)}
                    className={`relative rounded-full px-5 py-2.5 font-wide text-[10px] uppercase tracking-[0.25em] transition-colors ${
                      tab === t.key ? 'text-void' : 'text-cream/55 hover:text-cream'
                    }`}
                  >
                    {tab === t.key && <motion.span layoutId="star-tab" className="absolute inset-0 rounded-full bg-cream" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
                    <span className="relative">
                      {t.label} <span className="opacity-50">{count}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </Reveal>
        </div>

        <motion.div layout className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
          <AnimatePresence mode="popLayout">
            {shown.map((c) => (
              <StarCard key={c.id} cert={c} />
            ))}
          </AnimatePresence>
        </motion.div>
      </div>
    </section>
  );
}
