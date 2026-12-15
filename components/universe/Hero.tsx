'use client';

import { useEffect } from 'react';
import { motion, useMotionValue, useScroll, useSpring, useTransform } from 'motion/react';
import { ArrowDown, Download } from 'lucide-react';
import type { Profile } from '@/lib/schema';
import { useIntroDone } from './Preloader';

const EASE = [0.22, 1, 0.36, 1] as const;

export function Hero({ profile, worlds }: { profile: Profile; worlds: { title: string; accent: string }[] }) {
  const ready = useIntroDone();
  const { scrollY } = useScroll();
  const fade = useTransform(scrollY, [0, 520], [1, 0]);
  const lift = useTransform(scrollY, [0, 700], [0, -140]);

  // gentle pointer parallax for the core (mouse only)
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 60, damping: 20 });
  const sy = useSpring(py, { stiffness: 60, damping: 20 });
  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const on = (e: PointerEvent) => {
      px.set((e.clientX / window.innerWidth - 0.5) * 18);
      py.set((e.clientY / window.innerHeight - 0.5) * 18);
    };
    window.addEventListener('pointermove', on, { passive: true });
    return () => window.removeEventListener('pointermove', on);
  }, [px, py]);

  const show = ready ? 'show' : 'hide';
  const orbiters = worlds.slice(0, 4);

  return (
    <section id="top" className="relative flex min-h-[100svh] flex-col items-center justify-center overflow-hidden px-5 pb-24 pt-28">
      <motion.div style={{ opacity: fade, y: lift }} className="relative z-10 flex w-full flex-col items-center text-center">
        {/* the core: an eclipse — a dark disc that keeps the monogram readable over the bright galaxy core */}
        <motion.div
          style={{ x: sx, y: sy }}
          className="relative mb-6 flex h-[clamp(150px,30vw,230px)] w-[clamp(150px,30vw,230px)] items-center justify-center sm:mb-8"
          variants={{ hide: { opacity: 0, scale: 0.6, filter: 'blur(12px)' }, show: { opacity: 1, scale: 1, filter: 'blur(0px)' } }}
          initial="hide"
          animate={show}
          transition={{ duration: 1.6, ease: EASE }}
        >
          <div className="absolute -inset-[30%] rounded-full bg-[radial-gradient(circle,rgba(201,169,110,0.16)_0%,transparent_62%)]" />
          <div className="absolute -inset-[14%] rounded-full border border-cream/[0.07]" />
          <div className="absolute inset-0 animate-orbit-slow rounded-full border border-dashed border-gold/15" />
          {orbiters.map((w, i) => (
            <div key={w.title} className="absolute -inset-[14%]" style={{ animation: `orbit ${30 + i * 12}s linear infinite`, animationDelay: `-${i * 8}s` }}>
              <div
                className="absolute left-1/2 top-0 -ml-[5px] -mt-[5px] h-2.5 w-2.5 rounded-full"
                style={{ background: `radial-gradient(circle at 35% 35%, #fff, ${w.accent} 60%)`, boxShadow: `0 0 12px ${w.accent}` }}
              />
            </div>
          ))}
          {/* eclipse disc */}
          <div
            className="absolute inset-[13%] rounded-full"
            style={{
              background: 'radial-gradient(circle at 50% 45%, #0d0d15 0%, #07070b 62%, #050508 100%)',
              boxShadow: '0 0 0 1px rgba(230,210,168,0.22), 0 0 50px 6px rgba(201,169,110,0.28), inset 0 0 40px rgba(0,0,0,0.9)',
            }}
          />
          <span className="rk-mark rk-gold relative block h-[42%] w-[37%]" />
        </motion.div>

        <motion.p
          className="eyebrow mb-4 text-gold/85"
          variants={{ hide: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } }}
          initial="hide"
          animate={show}
          transition={{ duration: 0.9, delay: 0.35, ease: EASE }}
        >
          {profile.name} · {profile.title}
        </motion.p>

        <h1 className="font-serif leading-[0.85] tracking-[-0.01em]">
          <span className="block overflow-hidden pb-1">
            <motion.span
              className="block text-[clamp(2.8rem,10vw,6.4rem)] italic text-gold-shine"
              variants={{ hide: { y: '105%' }, show: { y: '0%' } }}
              initial="hide"
              animate={show}
              transition={{ duration: 1.3, delay: 0.45, ease: EASE }}
            >
              Ramy&apos;s
            </motion.span>
          </span>
          <span className="block overflow-hidden pb-2">
            <motion.span
              className="block text-[clamp(3.2rem,13vw,8.6rem)] font-light uppercase text-cream"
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
          className="mt-5 max-w-2xl text-balance font-serif text-[clamp(1.25rem,3vw,1.75rem)] italic leading-snug text-cream/85"
          variants={{ hide: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0 } }}
          initial="hide"
          animate={show}
          transition={{ duration: 1, delay: 0.9, ease: EASE }}
        >
          From your logo to a fully working web app.
        </motion.p>
        <motion.p
          className="mt-3 max-w-xl text-balance text-[0.9375rem] leading-relaxed text-cream/55 sm:text-base"
          variants={{ hide: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0 } }}
          initial="hide"
          animate={show}
          transition={{ duration: 1, delay: 1, ease: EASE }}
        >
          Brand identity, promotional videos, websites and business software, designed and built by one person who handles your
          project from start to finish.
        </motion.p>

        <motion.div
          className="mt-8 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row"
          variants={{ hide: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0 } }}
          initial="hide"
          animate={show}
          transition={{ duration: 1, delay: 1.1, ease: EASE }}
        >
          <a
            href="#work"
            className="group relative w-full max-w-xs overflow-hidden rounded-full bg-cream px-8 py-4 text-center text-[0.8125rem] font-semibold text-void sm:w-auto"
          >
            <span className="absolute inset-0 -translate-x-full bg-gold-soft transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0" />
            <span className="relative">See my work</span>
          </a>
          <a
            href="#contact"
            className="w-full max-w-xs rounded-full border border-cream/25 px-8 py-4 text-center text-[0.8125rem] font-medium text-cream transition-colors hover:border-gold/60 hover:text-gold-soft sm:w-auto"
          >
            Start a project
          </a>
          <a
            href={profile.cv}
            download="Ramy-Khairy-CV.pdf"
            className="flex items-center gap-2 px-4 py-3 text-[0.8125rem] text-cream/60 underline-offset-4 transition-colors hover:text-cream hover:underline"
          >
            <Download size={14} /> Download CV
          </a>
        </motion.div>
      </motion.div>

      <motion.div style={{ opacity: fade }} className="absolute bottom-6 left-5 right-5 lg:left-10 lg:right-10 [@media(max-height:760px)]:hidden">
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
            <span className="text-[0.75rem] text-cream/55">Available for new projects</span>
          </span>
          <a href="#about" className="hidden items-center gap-2 text-[0.75rem] text-cream/45 transition-colors hover:text-gold sm:flex" aria-label="Scroll to about">
            Scroll <ArrowDown size={13} className="animate-bounce" />
          </a>
          <span className="hidden text-[0.75rem] text-cream/40 md:block">{profile.location}</span>
        </motion.div>
      </motion.div>
    </section>
  );
}
