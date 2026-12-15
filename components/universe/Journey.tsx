'use client';

import { useRef } from 'react';
import { motion, useScroll, useSpring } from 'motion/react';
import type { SiteContent } from '@/lib/schema';
import { Reveal, SectionHeading } from './primitives';

export function Journey({ experience, education }: Pick<SiteContent, 'experience' | 'education'>) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 75%', 'end 60%'] });
  const draw = useSpring(scrollYProgress, { stiffness: 80, damping: 25 });

  return (
    <section id="experience" className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading eyebrow="Experience" title="The journey" accent="so far." />

        <div className="grid grid-cols-[minmax(0,1fr)] gap-16 lg:grid-cols-12">
          <div ref={ref} className="relative lg:col-span-7">
            <div className="absolute bottom-0 left-[7px] top-2 w-px bg-cream/10" />
            <motion.div className="absolute bottom-0 left-[7px] top-2 w-px origin-top bg-gradient-to-b from-gold-soft via-gold to-gold/0" style={{ scaleY: draw }} />
            <ol className="space-y-14">
              {experience.map((e) => (
                <li key={e.id} className="relative pl-10">
                  <span className="absolute left-0 top-2 flex h-[15px] w-[15px] items-center justify-center rounded-full border border-gold/60 bg-void">
                    <span className="h-1.5 w-1.5 rounded-full bg-gold" />
                  </span>
                  <Reveal>
                    <p className="text-[0.8125rem] text-gold-soft/80">
                      {e.period} · {e.location}
                    </p>
                    <h3 className="mt-2 font-serif text-[clamp(1.8rem,3.4vw,2.5rem)] leading-tight text-cream">{e.role}</h3>
                    <p className="mt-1 text-[0.9375rem] text-cream/70">{e.company}</p>
                    <ul className="mt-4 space-y-2 text-[0.875rem] leading-relaxed text-cream/55">
                      {e.points.map((p, j) => (
                        <li key={j} className="flex gap-3">
                          <span className="mt-[9px] h-1 w-1 flex-none rounded-full bg-gold/60" />
                          {p}
                        </li>
                      ))}
                    </ul>
                  </Reveal>
                </li>
              ))}
            </ol>
          </div>

          <div className="space-y-6 lg:col-span-5">
            <Reveal>
              <h3 className="eyebrow text-cream/45">Education</h3>
            </Reveal>
            {education.map((ed, i) => (
              <Reveal key={ed.id} delay={i * 0.08}>
                <div className="group overflow-hidden rounded-2xl border border-cream/10 bg-void/70">
                  <div className="relative h-36 overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={ed.image}
                      alt={ed.school}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover opacity-50 grayscale transition-all duration-1000 group-hover:scale-105 group-hover:opacity-70 group-hover:grayscale-0"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-void via-void/40 to-transparent" />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={ed.logo} alt="" loading="lazy" className="absolute bottom-3 right-4 h-11 w-11 rounded-full bg-white/10 object-contain p-1 backdrop-blur" />
                  </div>
                  <div className="p-6">
                    <p className="text-[0.8125rem] text-gold-soft/80">{ed.period}</p>
                    <h4 className="mt-2 font-serif text-2xl text-cream">{ed.degree}</h4>
                    <p className="mt-1 text-[0.875rem] text-cream/55">
                      {ed.school}, {ed.detail}
                    </p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
