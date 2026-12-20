'use client';

import { useMemo, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { Certificate } from '@/lib/schema';
import { CERT_CATEGORIES } from '@/lib/constants';
import { Reveal, SectionHeading } from './primitives';
import { usePortal } from './Portal';

function CertCard({ cert }: { cert: Certificate }) {
  const travel = usePortal();
  const verifiable = /coursera\.org\/verify/.test(cert.link);
  const action = verifiable ? 'Verify' : 'View';
  return (
    <button
      onClick={() => travel(cert.link, '#c9a96e')}
      disabled={!cert.link}
      className="group flex h-full w-full flex-col text-left"
      aria-label={`${action} certificate: ${cert.title}`}
    >
      <div className="relative aspect-[1200/850] w-full overflow-hidden rounded-xl border border-cream/10 bg-[#ece9e2]">
        {cert.image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={cert.image}
            alt=""
            width={1200}
            height={850}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
          />
        )}
        <span className="absolute bottom-3 right-3 flex items-center gap-1 rounded-full bg-void/85 px-3 py-1.5 text-[0.6875rem] font-medium text-cream opacity-100 backdrop-blur transition-opacity duration-300 sm:opacity-0 sm:group-hover:opacity-100">
          {action} <ArrowUpRight size={12} />
        </span>
      </div>
      <h3 className="mt-4 line-clamp-2 min-h-[2.6em] font-serif text-xl leading-[1.3] text-cream transition-colors group-hover:text-gold-soft">{cert.title}</h3>
      <p className="mt-1 text-[0.8125rem] text-cream/45">
        {cert.issuer} · {cert.date}
      </p>
      {cert.note && <p className="mt-1 text-[0.75rem] text-cream/40">{cert.note}</p>}
    </button>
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
    <section id="certificates" className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHeading
          eyebrow="Certificates"
          title="Proof of"
          accent="the craft."
          intro="Professional training and certifications from CIB, ICTHub, NextGen Institute, Google, Meta and IBM. Click any certificate to verify it."
        />

        <div className="mb-10 flex flex-wrap gap-x-7 gap-y-1 border-b border-cream/10 pb-2" role="tablist" aria-label="Filter certificates">
          {tabs.map((t) => {
            const count = t.key === 'all' ? certificates.length : certificates.filter((c) => c.category === t.key).length;
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.key)}
                className={`relative py-2 text-[0.875rem] transition-colors ${active ? 'text-cream' : 'text-cream/45 hover:text-cream/80'}`}
              >
                {t.label} <span className="text-cream/35">{count}</span>
                {active && <span className="absolute -bottom-[9px] left-0 right-0 h-px bg-gold" />}
              </button>
            );
          })}
        </div>

        <div key={tab} className="grid grid-cols-[minmax(0,1fr)] gap-x-6 gap-y-12 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {shown.map((c, i) => (
            <Reveal key={c.id} delay={Math.min(i, 7) * 0.04} y={16}>
              <CertCard cert={c} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
