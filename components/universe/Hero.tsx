'use client';

import { useEffect, useRef } from 'react';
import { motion, useMotionValue, useScroll, useSpring, useTransform } from 'motion/react';
import { ArrowDown, Download } from 'lucide-react';
import type { Profile } from '@/lib/schema';
import { useIntroDone } from './Preloader';

const EASE = [0.22, 1, 0.36, 1] as const;

export function Hero({ profile, worlds }: { profile: Profile; worlds: { title: string; accent: string }[] }) {
  const ready = useIntroDone();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const fade = useTransform(scrollYProgress, [0, 0.7], [1, 0]);
  const lift = useTransform(scrollYProgress, [0, 1], [0, -160]);
  const markScale = useTransform(scrollYProgress, [0, 1], [1, 1.6]);

  // gentle pointer parallax for the core
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 60, damping: 20 });
  const sy = useSpring(py, { stiffness: 60, damping: 20 });
  useEffect(() => {
    const on = (e: PointerEvent) => {
      px.set((e.clientX / window.innerWidth - 0.5) * 24);
      py.set((e.clientY / window.innerHeight - 0.5) * 24);
    };
    window.addEventListener('pointermove', on, { passive: true });
    return () => window.removeEventListener('pointermove', on);
  }, [px, py]);

  const show = ready ? 'show' : 'hide';
  const orbiters = worlds.slice(0, 4);

  return (
    <section id="top" ref={ref} className="relative flex min-h-[100svh] flex-col items-center justify-center overflow-hidden px-5 pb-24 pt-24">
      {/* corner coordinates */}
      <motion.div
        className="pointer-events-none absolute left-5 right-5 top-24 hidden justify-between sm:flex lg:left-10 lg:right-10"
        initial={{ opacity: 0 }}
        animate={ready ? { opacity: 1 } : {}}
        transition={{ duration: 1.2, delay: 1.2 }}
      >
        <span className="eyebrow text-cream/35">Sector 01 · {profile.location}</span>
        <span className="eyebrow text-cream/35">31.2001° N — 29.9187° E</span>
      </motion.div>

      <motion.div style={{ opacity: fade, y: lift }} className="relative z-10 flex flex-col items-center text-center">
        {/* the core: monogram inside orbit rings */}
        <motion.div
          style={{ x: sx, y: sy, scale: markScale }}
          className="relative mb-6 flex h-[200px] w-[200px] items-center justify-center sm:mb-8 sm:h-[250px] sm:w-[250px]"
          variants={{ hide: { opacity: 0, scale: 0.6, filter: 'blur(12px)' }, show: { opacity: 1, scale: 1, filter: 'blur(0px)' } }}
          initial="hide"
          animate={show}
          transition={{ duration: 1.6, ease: EASE }}
        >
          <div className="absolute inset-[18%] rounded-full bg-[radial-gradient(circle,rgba(230,210,168,0.22)_0%,rgba(201,169,110,0.06)_45%,transparent_70%)] blur-md" />
          {/* orbit rings */}
          <div className="absolute inset-0 rounded-full border border-cream/10" />
          <div className="absolute inset-[12%] rounded-full border border-dashed border-gold/15 animate-orbit-slow" />
          <div className="absolute -inset-[22%] rounded-full border border-cream/[0.05]" />
          {/* worlds orbiting the core */}
          {orbiters.map((w, i) => (
            <div
              key={w.title}
              className="absolute inset-0"
              style={{ animation: `orbit ${28 + i * 11}s linear infinite`, animationDelay: `-${i * 7}s` }}
            >
              <div
                className="absolute left-1/2 top-0 -ml-1.5 -mt-1.5 h-3 w-3 rounded-full"
                style={{
                  background: `radial-gradient(circle at 35% 35%, #fff, ${w.accent} 60%)`,
                  boxShadow: `0 0 14px ${w.accent}`,
                  transform: `translateY(${i % 2 ? -28 : 0}px)`,
                }}
                title={w.title}
              />
            </div>
          ))}
          <span className="rk-mark rk-gold relative block h-[96px] w-[85px] drop-shadow-[0_0_30px_rgba(201,169,110,0.35)] sm:h-[118px] sm:w-[104px]" />
        </motion.div>

        <motion.p
          className="eyebrow mb-5 text-gold/80"
          variants={{ hide: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } }}
          initial="hide"
          animate={show}
          transition={{ duration: 0.9, delay: 0.35, ease: EASE }}
        >
          {profile.name} · {profile.title}
        </motion.p>

        <h1 className="font-serif leading-[0.82] tracking-[-0.02em]">
          <span className="block overflow-hidden pb-2">
            <motion.span
              className="block text-[15vw] italic text-gold-shine sm:text-[10vw] lg:text-[6.8rem]"
              variants={{ hide: { y: '105%' }, show: { y: '0%' } }}
              initial="hide"
              animate={show}
              transition={{ duration: 1.3, delay: 0.45, ease: EASE }}
            >
              Ramy&apos;s
            </motion.span>
          </span>
          <span className="block overflow-hidden pb-3">
            <motion.span
              className="block text-[17.5vw] font-light uppercase text-cream sm:text-[12.5vw] lg:text-[9.2rem]"
              style={{ letterSpacing: '0.04em' }}
              variants={{ hide: { y: '105%' }, show: { y: '0%' } }}
              initial="hide"
              animate={show}
              transition={{ duration: 1.3, delay: 0.6, ease: EASE }}
            >
              Universe
            </motion.span>
          </span>
        </h1>

        <motion.p
          className="mt-6 max-w-xl text-balance text-base leading-relaxed text-cream/60 sm:text-lg"
          variants={{ hide: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0 } }}
          initial="hide"
          animate={show}
          transition={{ duration: 1, delay: 0.95, ease: EASE }}
        >
          {profile.tagline} Every project is a world of its own. Come explore.
        </motion.p>

        <motion.div
          className="mt-8 flex flex-wrap items-center justify-center gap-3"
          variants={{ hide: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0 } }}
          initial="hide"
          animate={show}
          transition={{ duration: 1, delay: 1.1, ease: EASE }}
        >
          <a
            href="#worlds"
            className="group relative overflow-hidden rounded-full bg-cream px-8 py-4 font-wide text-[11px] font-semibold uppercase tracking-[0.28em] text-void"
          >
            <span className="absolute inset-0 -translate-x-full bg-gold-soft transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0" />
            <span className="relative">Explore the worlds</span>
          </a>
          <a
            href={profile.cv}
            download="Ramy-Khairy-CV.pdf"
            className="group flex items-center gap-2 rounded-full border border-cream/20 px-7 py-4 font-wide text-[11px] font-medium uppercase tracking-[0.28em] text-cream/85 transition-colors hover:border-gold/60 hover:text-gold-soft"
          >
            <Download size={14} className="transition-transform group-hover:translate-y-0.5" />
            Download CV
          </a>
        </motion.div>
      </motion.div>

      {/* bottom bar */}
      <motion.div
        style={{ opacity: fade }}
        className="absolute bottom-6 left-5 right-5 lg:left-10 lg:right-10 [@media(max-height:820px)]:hidden"
      >
      <motion.div
        className="flex items-end justify-between"
        initial={{ opacity: 0 }}
        animate={ready ? { opacity: 1 } : {}}
        transition={{ duration: 1.2, delay: 1.5 }}
      >
        <span className="flex items-center gap-3">
          <span className="relative flex h-2 w-2">
            <span className="absolute inset-0 rounded-full bg-emerald-400" style={{ animation: 'ping-soft 1.8s ease-out infinite' }} />
            <span className="relative h-2 w-2 rounded-full bg-emerald-400" />
          </span>
          <span className="eyebrow text-cream/50">Open to new projects</span>
        </span>
        <a href="#about" className="flex flex-col items-center gap-2 text-cream/40 transition-colors hover:text-gold">
          <span className="eyebrow hidden sm:block">Scroll to travel</span>
          <ArrowDown size={14} className="animate-bounce" />
        </a>
        <span className="eyebrow hidden text-cream/35 sm:block">Portfolio · 2026 Edition</span>
      </motion.div>
      </motion.div>
    </section>
  );
}
