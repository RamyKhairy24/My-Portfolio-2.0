'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { lockScroll } from './primitives';

const KEY = 'ru-intro';
export const READY_EVENT = 'ru:ready';

/** Fires once the intro is gone so the hero can start its entrance. */
export function useIntroDone() {
  const [done, setDone] = useState(false);
  useEffect(() => {
    const w = window as unknown as { __ruReady?: boolean };
    if (w.__ruReady) {
      setDone(true);
      return;
    }
    const on = () => setDone(true);
    window.addEventListener(READY_EVENT, on);
    return () => window.removeEventListener(READY_EVENT, on);
  }, []);
  return done;
}

function signalReady() {
  (window as unknown as { __ruReady?: boolean }).__ruReady = true;
  window.dispatchEvent(new Event(READY_EVENT));
}

export function Preloader() {
  const [show, setShow] = useState(true);
  const [count, setCount] = useState(0);

  useEffect(() => {
    const seen = sessionStorage.getItem(KEY);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (seen || reduced) {
      setShow(false);
      signalReady();
      return;
    }
    lockScroll(true);
    const start = performance.now();
    const DURATION = 2300;
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / DURATION);
      setCount(Math.round((1 - Math.pow(1 - p, 3)) * 100));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const t = setTimeout(() => {
      sessionStorage.setItem(KEY, '1');
      setShow(false);
      lockScroll(false);
      signalReady();
    }, 3000);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t);
      lockScroll(false);
    };
  }, []);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="preloader"
          data-preloader
          className="fixed inset-0 z-[10000] flex items-center justify-center overflow-hidden bg-void"
          exit={{ opacity: 0, scale: 1.08, filter: 'blur(8px)', transition: { duration: 0.9, ease: [0.22, 1, 0.36, 1] } }}
        >
          {/* the first spark */}
          <motion.div
            className="absolute h-2 w-2 rounded-full bg-gold-soft"
            style={{ boxShadow: '0 0 30px 8px rgba(230,210,168,0.6)' }}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: [0, 1.4, 1, 60], opacity: [0, 1, 1, 0] }}
            transition={{ duration: 1.5, times: [0, 0.25, 0.45, 1], ease: 'easeIn' }}
          />
          {/* shockwave rings */}
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              className="absolute rounded-full border border-gold/40"
              style={{ width: 40, height: 40 }}
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: [0, 18], opacity: [0.8, 0] }}
              transition={{ duration: 1.8, delay: 0.55 + i * 0.18, ease: [0.22, 1, 0.36, 1] }}
            />
          ))}

          <div className="relative flex flex-col items-center">
            <motion.div
              initial={{ clipPath: 'circle(0% at 50% 50%)', opacity: 0 }}
              animate={{ clipPath: 'circle(75% at 50% 50%)', opacity: 1 }}
              transition={{ duration: 1.1, delay: 0.75, ease: [0.22, 1, 0.36, 1] }}
            >
              <span className="rk-mark rk-gold block h-[120px] w-[106px] sm:h-[150px] sm:w-[133px]" />
            </motion.div>
            <motion.div
              className="mt-8 h-px w-40 origin-center bg-gradient-to-r from-transparent via-gold/60 to-transparent"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.9, delay: 1.3, ease: 'easeOut' }}
            />
            <motion.p
              className="eyebrow mt-6 text-cream/60"
              initial={{ opacity: 0, letterSpacing: '0.9em' }}
              animate={{ opacity: 1, letterSpacing: '0.5em' }}
              transition={{ duration: 1.2, delay: 1.45, ease: [0.22, 1, 0.36, 1] }}
            >
              Ramy&apos;s Universe
            </motion.p>
          </div>

          <div className="absolute bottom-8 left-6 right-6 flex items-end justify-between sm:bottom-10 sm:left-10 sm:right-10">
            <span className="eyebrow text-cream/30">Initialising cosmos</span>
            <span className="font-serif text-5xl italic tabular-nums text-cream/80 sm:text-6xl">
              {String(count).padStart(3, '0')}
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
