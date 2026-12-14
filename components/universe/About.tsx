'use client';

import { useEffect, useRef, useState } from 'react';
import { animate, motion, useInView, useScroll, useTransform } from 'motion/react';
import type { SiteContent } from '@/lib/schema';
import { Reveal } from './primitives';

function Counter({ to, suffix = '' }: { to: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const c = animate(0, to, { duration: 1.8, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => setValue(Math.round(v)) });
    return () => c.stop();
  }, [inView, to]);
  return (
    <span ref={ref} className="tabular-nums">
      {value}
      {suffix}
    </span>
  );
}

/** Each word brightens as it scrolls through the viewport. */
function ScrollLitText({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 85%', 'end 45%'] });
  const words = text.split(' ');
  return (
    <p ref={ref} className="font-serif text-[2rem] leading-[1.15] sm:text-5xl lg:text-[3.6rem]">
      {words.map((w, i) => (
        <Word key={i} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]}>
          {w}
        </Word>
      ))}
    </p>
  );
}
function Word({ children, progress, range }: { children: string; progress: ReturnType<typeof useScroll>['scrollYProgress']; range: [number, number] }) {
  const opacity = useTransform(progress, range, [0.14, 1]);
  const gold = /^(systems|scale|universe|worlds|ship|secure)/i.test(children);
  return (
    <motion.span style={{ opacity }} className={`mr-[0.25em] inline-block ${gold ? 'italic text-gold-soft' : 'text-cream'}`}>
      {children}
    </motion.span>
  );
}

export function About({ content }: { content: SiteContent }) {
  const { profile, projects, certificates, skills, experience } = content;
  const techCount = new Set(skills.flatMap((s) => s.items)).size;
  const stats = [
    { n: projects.filter((p) => p.featured).length, label: 'Worlds launched', suffix: '' },
    { n: certificates.length, label: 'Stars collected', suffix: '' },
    { n: techCount, label: 'Technologies', suffix: '+' },
    { n: experience.length, label: 'Internships', suffix: '' },
  ];
  const marquee = skills.flatMap((s) => s.items);

  return (
    <section id="about" className="relative py-28 sm:py-40">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <Reveal>
          <div className="mb-12 flex items-center gap-4">
            <span className="h-px w-12 bg-gold/50" />
            <span className="eyebrow text-gold/80">01 — The orbit</span>
          </div>
        </Reveal>

        <ScrollLitText text="I build the systems behind the screen: APIs, data and infrastructure engineered to scale, secure by default, and crafted with the care of a luxury product. Every client gets a universe of its own." />

        <div className="mt-20 grid gap-10 lg:grid-cols-12">
          <Reveal className="lg:col-span-5">
            <p className="text-base leading-relaxed text-cream/60 sm:text-lg">{profile.summary}</p>
            <div className="mt-8 flex flex-wrap gap-2">
              {profile.focus.map((f) => (
                <span key={f} className="rounded-full border border-gold/25 bg-gold/[0.06] px-4 py-2 font-wide text-[10px] uppercase tracking-[0.22em] text-gold-soft/90">
                  {f}
                </span>
              ))}
            </div>
          </Reveal>
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-cream/10 bg-cream/10 lg:col-span-7">
            {stats.map((s, i) => (
              <Reveal key={s.label} delay={i * 0.08} className="bg-void/80 p-6 backdrop-blur-sm sm:p-9">
                <div className="font-serif text-6xl font-light text-cream sm:text-7xl">
                  <Counter to={s.n} suffix={s.suffix} />
                </div>
                <div className="eyebrow mt-3 text-cream/45">{s.label}</div>
              </Reveal>
            ))}
          </div>
        </div>
      </div>

      {/* tech marquee */}
      <div className="relative mt-24 overflow-hidden border-y border-cream/[0.07] py-6 [mask-image:linear-gradient(90deg,transparent,black_12%,black_88%,transparent)]">
        <div className="flex w-max animate-marquee gap-10">
          {[...marquee, ...marquee].map((t, i) => (
            <span key={i} className="flex items-center gap-10 font-serif text-2xl italic text-cream/45 sm:text-3xl">
              {t}
              <span className="text-xs not-italic text-gold/60">✦</span>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
