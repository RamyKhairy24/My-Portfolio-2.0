'use client';

import type { SiteContent } from '@/lib/schema';
import { Reveal, SectionHeading } from './primitives';

export function Services({ services }: Pick<SiteContent, 'services'>) {
  return (
    <section id="services" className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHeading
          eyebrow="Services"
          title="Everything your"
          accent="brand needs."
          intro="Pick one service or let me handle all of it. Either way, everything is designed to work together, so your logo, your films and your website tell the same story."
        />
        <div className="grid grid-cols-[minmax(0,1fr)] border-t border-cream/10 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((s, i) => (
            <Reveal
              key={s.id}
              delay={(i % 3) * 0.06}
              className="group relative border-b border-cream/10 py-9 sm:px-7 sm:[&:nth-child(odd)]:border-r lg:[&:nth-child(odd)]:border-r-0 lg:[&:not(:nth-child(3n))]:border-r"
            >
              <div className="flex items-baseline gap-4">
                <span className="font-serif text-lg italic text-gold/80">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="font-serif text-[clamp(1.7rem,3vw,2.2rem)] leading-tight text-cream transition-colors duration-500 group-hover:text-gold-soft">
                  {s.title}
                </h3>
              </div>
              <p className="mt-4 text-[0.9375rem] leading-relaxed text-cream/60">{s.description}</p>
              <p className="mt-5 text-[0.8125rem] leading-relaxed text-cream/40">{s.deliverables.join('  ·  ')}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Process({ process }: Pick<SiteContent, 'process'>) {
  return (
    <section id="process" className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHeading
          eyebrow="How we work together"
          title="One partner,"
          accent="start to finish."
          intro="No hand-offs between agencies and freelancers. You talk to the same person from the first call to launch day, and after."
        />
        <div className="relative">
          <div
            aria-hidden
            className="absolute left-[11px] top-3 h-[calc(100%-1.5rem)] w-px bg-gradient-to-b from-gold/60 via-gold/25 to-transparent lg:left-0 lg:top-[11px] lg:h-px lg:w-full lg:bg-gradient-to-r"
          />
          <ol className="relative grid gap-10 lg:grid-cols-5 lg:gap-6">
            {process.map((step, i) => (
              <li key={step.title} className="relative pl-10 lg:pl-0 lg:pt-10">
                <Reveal delay={i * 0.08}>
                  <span className="absolute left-0 top-0 flex h-6 w-6 items-center justify-center rounded-full border border-gold/60 bg-void">
                    <span className="h-2 w-2 rounded-full bg-gold" />
                  </span>
                  <span className="font-serif text-sm italic text-gold/80">Step {i + 1}</span>
                  <h3 className="mt-1 font-serif text-3xl text-cream">{step.title}</h3>
                  <p className="mt-3 text-[0.9375rem] leading-relaxed text-cream/55">{step.description}</p>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
