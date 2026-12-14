'use client';

import { useRef } from 'react';
import { motion, useScroll, useSpring } from 'motion/react';
import type { SiteContent } from '@/lib/schema';
import { Reveal, SplitWords } from './primitives';

export function Journey({ experience, education }: Pick<SiteContent, 'experience' | 'education'>) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 70%', 'end 60%'] });
  const draw = useSpring(scrollYProgress, { stiffness: 80, damping: 25 });

  return (
    <section id="journey" className="relative py-28 sm:py-36">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <Reveal>
          <div className="mb-8 flex items-center gap-4">
            <span className="h-px w-12 bg-gold/50" />
            <span className="eyebrow text-gold/80">03 — The journey</span>
          </div>
        </Reveal>
        <h2 className="mb-20 font-serif text-6xl leading-[0.9] sm:text-8xl">
          <SplitWords text="Trajectory" className="block" />
        </h2>

        <div ref={ref} className="relative">
          {/* the trajectory line */}
          <div className="absolute bottom-0 left-[7px] top-0 w-px bg-cream/10 md:left-1/2" />
          <motion.div
            className="absolute bottom-0 left-[7px] top-0 w-px origin-top bg-gradient-to-b from-gold-soft via-gold to-gold/0 md:left-1/2"
            style={{ scaleY: draw }}
          />

          <div className="space-y-16">
            {experience.map((e, i) => (
              <div key={e.id} className="relative grid gap-6 pl-10 md:grid-cols-2 md:gap-16 md:pl-0">
                <span className="absolute left-0 top-2 flex h-[15px] w-[15px] items-center justify-center rounded-full border border-gold/60 bg-void md:left-1/2 md:-ml-[7px]">
                  <span className="h-1.5 w-1.5 rounded-full bg-gold shadow-[0_0_12px_#c9a96e]" />
                </span>
                <Reveal className={`md:text-right ${i % 2 ? 'md:order-2 md:text-left' : ''}`}>
                  <div className="eyebrow text-gold/70">{e.period}</div>
                  <div className="mt-2 font-wide text-[10px] uppercase tracking-[0.25em] text-cream/35">{e.location}</div>
                </Reveal>
                <Reveal delay={0.1} className={i % 2 ? 'md:order-1 md:text-right' : ''}>
                  <h3 className="font-serif text-3xl text-cream sm:text-4xl">{e.role}</h3>
                  <p className="mt-1 font-wide text-[11px] uppercase tracking-[0.2em] text-cream/55">{e.company}</p>
                  <ul className={`mt-5 space-y-2.5 text-sm leading-relaxed text-cream/55 ${i % 2 ? 'md:ml-auto' : ''}`}>
                    {e.points.map((p, j) => (
                      <li key={j}>{p}</li>
                    ))}
                  </ul>
                </Reveal>
              </div>
            ))}
          </div>

          <div className="mt-24 grid gap-6 pl-10 md:grid-cols-2 md:pl-0">
            {education.map((ed, i) => (
              <Reveal key={ed.id} delay={i * 0.1}>
                <div className="group relative overflow-hidden rounded-2xl border border-cream/10 bg-void/60">
                  <div className="relative h-40 overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={ed.image}
                      alt={ed.school}
                      loading="lazy"
                      className="h-full w-full object-cover opacity-50 grayscale transition-all duration-1000 group-hover:scale-105 group-hover:opacity-70 group-hover:grayscale-0"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-void via-void/40 to-transparent" />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={ed.logo} alt="" className="absolute bottom-3 right-4 h-12 w-12 rounded-full bg-white/10 object-contain p-1 backdrop-blur" />
                  </div>
                  <div className="p-6 sm:p-8">
                    <div className="eyebrow text-gold/70">{ed.period}</div>
                    <h3 className="mt-3 font-serif text-3xl text-cream">{ed.degree}</h3>
                    <p className="mt-1 font-wide text-[10px] uppercase tracking-[0.22em] text-cream/50">
                      {ed.school} · {ed.detail}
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
