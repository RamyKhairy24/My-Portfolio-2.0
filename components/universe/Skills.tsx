'use client';

import type { SiteContent } from '@/lib/schema';
import { Reveal, SectionHeading } from './primitives';

export function Skills({ skills }: Pick<SiteContent, 'skills'>) {
  return (
    <section id="skills" className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading
          eyebrow="Tools & technologies"
          title="What I"
          accent="work with."
          intro="Proven, modern tools chosen for speed, security and easy maintenance, so your product keeps working long after launch."
        />
        <dl className="border-t border-cream/10">
          {skills.map((g, i) => (
            <Reveal key={g.category} delay={Math.min(i, 4) * 0.04} className="grid grid-cols-[minmax(0,1fr)] gap-2 border-b border-cream/10 py-6 sm:grid-cols-12 sm:gap-8">
              <dt className="font-serif text-2xl italic text-cream sm:col-span-4 lg:col-span-3">{g.category}</dt>
              <dd className="text-[0.9375rem] leading-relaxed text-cream/60 sm:col-span-8 lg:col-span-9">{g.items.join('  ·  ')}</dd>
            </Reveal>
          ))}
        </dl>
      </div>
    </section>
  );
}
