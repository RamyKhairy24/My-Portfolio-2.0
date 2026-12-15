'use client';

import { useEffect, useRef, useState } from 'react';
import { animate, motion, useInView, useScroll, useTransform, type MotionValue } from 'motion/react';
import type { SiteContent } from '@/lib/schema';
import { Reveal } from './primitives';

function Counter({ to, suffix = '' }: { to: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const c = animate(0, to, { duration: 1.6, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => setValue(Math.round(v)) });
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
function ScrollLitText({ text, highlight }: { text: string; highlight: RegExp }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 85%', 'end 50%'] });
  const words = text.split(' ');
  return (
    <p ref={ref} className="font-serif text-[clamp(1.75rem,4.6vw,3.5rem)] leading-[1.18]">
      {words.map((w, i) => (
        <Word key={i} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]} gold={highlight.test(w)}>
          {w}
        </Word>
      ))}
    </p>
  );
}
function Word({ children, progress, range, gold }: { children: string; progress: MotionValue<number>; range: [number, number]; gold: boolean }) {
  const opacity = useTransform(progress, range, [0.18, 1]);
  return (
    <motion.span style={{ opacity }} className={`mr-[0.25em] inline-block ${gold ? 'italic text-gold-soft' : 'text-cream'}`}>
      {children}
    </motion.span>
  );
}

export function About({ content }: { content: SiteContent }) {
  const { profile, projects, certificates, skills, brandWork } = content;
  const techCount = new Set(skills.flatMap((s) => s.items)).size;
  const stats = [
    { n: projects.filter((p) => p.featured).length, label: 'Products launched' },
    { n: brandWork.length, label: 'Brand & video projects' },
    { n: certificates.length, label: 'Certificates' },
    { n: techCount, label: 'Tools & technologies', suffix: '+' },
  ];
  const marquee = skills.flatMap((s) => s.items);

  return (
    <section id="about" className="relative py-24 sm:py-36">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <Reveal>
          <div className="mb-10 flex items-center gap-4">
            <span className="h-px w-10 bg-gold/50" />
            <span className="eyebrow text-gold/85">About</span>
          </div>
        </Reveal>

        <ScrollLitText
          highlight={/^(logo|brand|film|website|system|one|start|finish\.)/i}
          text="Most businesses juggle a designer, a video editor and a developer. With me you get one partner for the whole journey: your logo and brand, the film that launches it, and the website or system that runs it, from the first sketch to the finish."
        />

        <div className="mt-16 grid grid-cols-[minmax(0,1fr)] gap-12 sm:mt-20 lg:grid-cols-12">
          <Reveal className="lg:col-span-5">
            <p className="text-base leading-relaxed text-cream/65 sm:text-lg">{profile.summary}</p>
            <ol className="mt-8 divide-y divide-cream/10 border-y border-cream/10">
              {profile.focus.map((f, i) => (
                <li key={f} className="flex items-baseline gap-5 py-4">
                  <span className="font-serif text-sm italic text-gold/80">{String(i + 1).padStart(2, '0')}</span>
                  <span className="text-[0.9375rem] text-cream/85">{f}</span>
                </li>
              ))}
            </ol>
          </Reveal>
          <div className="grid grid-cols-2 gap-x-6 gap-y-10 self-start lg:col-span-6 lg:col-start-7">
            {stats.map((s, i) => (
              <Reveal key={s.label} delay={i * 0.08} className="border-t border-cream/15 pt-5">
                <div className="font-serif text-[clamp(3rem,7vw,4.5rem)] font-light leading-none text-cream">
                  <Counter to={s.n} suffix={s.suffix} />
                </div>
                <div className="mt-3 text-[0.8125rem] text-cream/50">{s.label}</div>
              </Reveal>
            ))}
          </div>
        </div>
      </div>

      <div className="relative mt-20 overflow-hidden border-y border-cream/[0.07] py-5 [mask-image:linear-gradient(90deg,transparent,black_12%,black_88%,transparent)] sm:mt-24">
        <div className="flex w-max animate-marquee gap-10" aria-hidden>
          {[...marquee, ...marquee].map((t, i) => (
            <span key={i} className="flex items-center gap-10 whitespace-nowrap font-serif text-xl italic text-cream/40 sm:text-2xl">
              {t}
              <span className="text-[0.625rem] not-italic text-gold/50">✦</span>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
