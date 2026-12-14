'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useScroll, useSpring } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { Mark, lockScroll } from './primitives';

export const SECTIONS = [
  { id: 'about', label: 'Orbit' },
  { id: 'worlds', label: 'Worlds' },
  { id: 'journey', label: 'Journey' },
  { id: 'skills', label: 'Constellations' },
  { id: 'stars', label: 'Stars' },
  { id: 'contact', label: 'Signal' },
];

export function Nav() {
  const [active, setActive] = useState('');
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    const observers = SECTIONS.map(({ id }) => {
      const el = document.getElementById(id);
      if (!el) return null;
      const io = new IntersectionObserver(([e]) => e.isIntersecting && setActive(id), { rootMargin: '-45% 0px -50% 0px' });
      io.observe(el);
      return io;
    });
    return () => {
      window.removeEventListener('scroll', onScroll);
      observers.forEach((o) => o?.disconnect());
    };
  }, []);

  useEffect(() => {
    lockScroll(open);
  }, [open]);

  return (
    <>
      <motion.div className="fixed left-0 right-0 top-0 z-[70] h-px origin-left bg-gradient-to-r from-gold/40 via-gold to-gold-soft" style={{ scaleX: progress }} />

      <header
        className="fixed inset-x-0 top-0 z-50 flex justify-center px-3 sm:px-6"
        style={{ paddingTop: 'max(env(safe-area-inset-top), 0.75rem)' }}
      >
        <nav
          className={`flex w-full max-w-6xl items-center justify-between rounded-full px-4 py-2.5 transition-all duration-700 sm:px-6 ${
            scrolled ? 'glass shadow-[0_10px_40px_rgba(0,0,0,0.45)]' : 'border border-transparent'
          }`}
        >
          <a href="#top" className="flex items-center gap-3" aria-label="Back to top">
            <Mark className="h-7 w-6 text-cream" />
            <span className="hidden font-wide text-[10px] font-medium uppercase tracking-[0.38em] text-cream/80 sm:inline">
              Ramy&apos;s Universe
            </span>
          </a>

          <ul className="hidden items-center gap-1 lg:flex">
            {SECTIONS.map(({ id, label }) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  className={`relative rounded-full px-4 py-2 font-wide text-[10px] uppercase tracking-[0.28em] transition-colors duration-300 ${
                    active === id ? 'text-cream' : 'text-cream/45 hover:text-cream/90'
                  }`}
                >
                  {active === id && (
                    <motion.span
                      layoutId="nav-pill"
                      className="absolute inset-0 rounded-full border border-gold/30 bg-gold/10"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    />
                  )}
                  <span className="relative">{label}</span>
                </a>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-2">
            <a
              href="#contact"
              className="hidden rounded-full bg-cream px-5 py-2.5 font-wide text-[10px] font-semibold uppercase tracking-[0.25em] text-void transition-colors hover:bg-gold-soft sm:inline-block"
            >
              Start a project
            </a>
            <button
              onClick={() => setOpen((v) => !v)}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-cream/15 text-cream lg:hidden"
              aria-label={open ? 'Close menu' : 'Open menu'}
              aria-expanded={open}
            >
              {open ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </nav>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-40 flex flex-col justify-center bg-void/95 px-8 backdrop-blur-xl lg:hidden"
            initial={{ clipPath: 'circle(0% at 100% 0%)' }}
            animate={{ clipPath: 'circle(150% at 100% 0%)' }}
            exit={{ clipPath: 'circle(0% at 100% 0%)' }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          >
            <ul className="space-y-2">
              {SECTIONS.map(({ id, label }, i) => (
                <motion.li
                  key={id}
                  initial={{ opacity: 0, x: 30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.15 + i * 0.06, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                >
                  <a
                    href={`#${id}`}
                    onClick={() => setOpen(false)}
                    className="flex items-baseline gap-4 py-2 font-serif text-5xl italic text-cream/85 sm:text-6xl"
                  >
                    <span className="eyebrow not-italic text-gold/70">{String(i + 1).padStart(2, '0')}</span>
                    {label}
                  </a>
                </motion.li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
