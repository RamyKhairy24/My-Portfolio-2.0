'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useScroll, useSpring } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { Mark, lockScroll, scrollToId } from './primitives';

export const SECTIONS = [
  { id: 'services', label: 'Services' },
  { id: 'work', label: 'Work' },
  { id: 'brand', label: 'Brand & Video' },
  { id: 'process', label: 'Process' },
  { id: 'experience', label: 'Experience' },
  { id: 'certificates', label: 'Certificates' },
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
    const observers = [...SECTIONS, { id: 'contact' }].map(({ id }) => {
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
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
      <motion.div className="fixed left-0 right-0 top-0 z-[70] h-px origin-left bg-gradient-to-r from-gold/40 via-gold to-gold-soft" style={{ scaleX: progress }} />

      <header className="fixed inset-x-0 top-0 z-50 flex justify-center px-3 sm:px-6" style={{ paddingTop: 'max(env(safe-area-inset-top), 0.75rem)' }}>
        <nav
          aria-label="Main"
          className={`flex w-full max-w-6xl items-center justify-between rounded-full py-2.5 pl-4 pr-2.5 transition-all duration-700 sm:pl-6 ${
            scrolled || open ? 'glass shadow-[0_10px_40px_rgba(0,0,0,0.45)]' : 'border border-transparent'
          }`}
        >
          <a href="#top" className="flex min-h-10 items-center gap-3" aria-label="Ramy's Universe, back to top" onClick={() => setOpen(false)}>
            <Mark className="h-7 w-6 text-cream" />
            <span className="hidden font-wide text-[0.625rem] font-medium uppercase tracking-[0.34em] text-cream/80 sm:inline">Ramy&apos;s Universe</span>
          </a>

          <ul className="hidden items-center gap-5 xl:flex">
            {SECTIONS.map(({ id, label }) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  aria-current={active === id ? 'true' : undefined}
                  className={`relative py-2 text-[0.8125rem] transition-colors duration-300 ${active === id ? 'text-cream' : 'text-cream/50 hover:text-cream'}`}
                >
                  {label}
                  {active === id && <motion.span layoutId="nav-line" className="absolute -bottom-0.5 left-0 right-0 h-px bg-gold" />}
                </a>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-2">
            <a
              href="#contact"
              className="hidden rounded-full bg-cream px-5 py-2.5 text-[0.75rem] font-semibold text-void transition-colors hover:bg-gold-soft sm:inline-block"
            >
              Start a project
            </a>
            <button
              onClick={() => setOpen((v) => !v)}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-cream/15 text-cream xl:hidden"
              aria-label={open ? 'Close menu' : 'Open menu'}
              aria-expanded={open}
              aria-controls="mobile-menu"
            >
              {open ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </nav>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            className="fixed inset-0 z-40 flex flex-col justify-center overflow-y-auto bg-void/95 px-8 pb-10 pt-24 backdrop-blur-xl xl:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
          >
            <ul className="space-y-1">
              {[...SECTIONS, { id: 'contact', label: 'Contact' }].map(({ id, label }, i) => (
                <motion.li
                  key={id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.05 + i * 0.04, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                >
                  <a
                    href={`#${id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      setOpen(false);
                      setTimeout(() => scrollToId(id), 60);
                    }}
                    className={`block py-2 font-serif text-[clamp(2rem,9vw,3.4rem)] leading-tight ${active === id ? 'text-gold-soft' : 'text-cream/85'}`}
                  >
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
