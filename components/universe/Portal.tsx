'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, type TargetAndTransition, type Transition } from 'motion/react';

/* ─────────────────────────────────────────────────────────────
   One shared "portal" for the whole page.
   travel(url, accent) → stars collapse into a ring, a flash,
   then the browser navigates. Coming back (incl. BFCache restore)
   plays the reverse "emerge" animation.
   ───────────────────────────────────────────────────────────── */

type Travel = (url: string, accent?: string) => void;
const PortalContext = createContext<Travel>(() => {});
export const usePortal = () => useContext(PortalContext);

const RETURN_KEY = 'ru-portal-return';

interface Particle {
  id: number;
  x: number;
  y: number;
  size: number;
  delay: number;
  dur: number;
}
interface Streak {
  id: number;
  angle: number;
  len: number;
  width: number;
  delay: number;
}

const rgba = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

function makeParticles(n: number, delayBase: number, delaySpread: number): Particle[] {
  return Array.from({ length: n }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    y: Math.random() * 100,
    size: Math.random() * 3 + 1,
    delay: delayBase + Math.random() * delaySpread,
    dur: 0.3 + Math.random() * 0.22,
  }));
}
function makeStreaks(n: number, delayBase: number, delaySpread: number, lenBase: number): Streak[] {
  return Array.from({ length: n }, (_, i) => ({
    id: i,
    angle: (360 / n) * i + (Math.random() - 0.5) * 3,
    len: Math.random() * 180 + lenBase,
    width: Math.random() * 1.5 + 0.5,
    delay: delayBase + Math.random() * delaySpread,
  }));
}

export function PortalProvider({ children }: { children: React.ReactNode }) {
  const [trip, setTrip] = useState<{ accent: string; key: number } | null>(null);
  const [arrival, setArrival] = useState<{ accent: string; key: number } | null>(null);
  const navTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const travel = useCallback<Travel>((url, accent = '#c9a96e') => {
    if (!url || url === '#') return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    sessionStorage.setItem(RETURN_KEY, accent);
    if (reduced) {
      window.location.href = url;
      return;
    }
    setTrip({ accent, key: Date.now() });
    navTimer.current = setTimeout(() => {
      window.location.href = url;
    }, 950);
  }, []);

  useEffect(() => {
    const playReturn = () => {
      const accent = sessionStorage.getItem(RETURN_KEY);
      if (!accent) return;
      sessionStorage.removeItem(RETURN_KEY);
      setTrip(null);
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      setArrival({ accent, key: Date.now() });
      setTimeout(() => setArrival(null), 1300);
    };
    playReturn();
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) {
        // restored from the back/forward cache: clear the outbound overlay
        if (navTimer.current) clearTimeout(navTimer.current);
        setTrip(null);
        playReturn();
      }
    };
    window.addEventListener('pageshow', onShow);
    return () => window.removeEventListener('pageshow', onShow);
  }, []);

  return (
    <PortalContext.Provider value={travel}>
      {children}
      <AnimatePresence>{trip && <Outbound key={trip.key} accent={trip.accent} />}</AnimatePresence>
      <AnimatePresence>{arrival && <Inbound key={arrival.key} accent={arrival.accent} />}</AnimatePresence>
    </PortalContext.Provider>
  );
}

function Ring({ accent, animate, transition, initial }: { accent: string; animate: TargetAndTransition; transition: Transition; initial: TargetAndTransition }) {
  return (
    <motion.div
      initial={initial}
      animate={animate}
      transition={transition}
      style={{
        position: 'absolute',
        left: '50%',
        top: '50%',
        width: 96,
        height: 96,
        marginLeft: -48,
        marginTop: -48,
        borderRadius: '50%',
        border: `2px solid ${rgba(accent, 0.95)}`,
        boxShadow: `0 0 36px ${rgba(accent, 0.55)}, inset 0 0 26px ${rgba(accent, 0.25)}`,
      }}
    />
  );
}

function StreakLayer({ streaks, accent, duration, peak }: { streaks: Streak[]; accent: string; duration: number; peak: number }) {
  return (
    <>
      {streaks.map((s) => (
        <motion.div
          key={s.id}
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            width: s.len,
            height: s.width,
            marginTop: -s.width / 2,
            transformOrigin: 'left center',
            background: `linear-gradient(to right, transparent, ${rgba(accent, 0.6)} 20%, rgba(255,248,232,0.95) 50%, ${rgba(accent, 0.6)} 80%, transparent)`,
          }}
          initial={{ rotate: s.angle, scaleX: 0, opacity: 0 }}
          animate={{ scaleX: [0, 1, 0], opacity: [0, peak, 0] }}
          transition={{ duration, delay: s.delay, ease: [0.2, 0, 0.88, 1], times: [0, 0.45, 1] }}
        />
      ))}
    </>
  );
}

function Outbound({ accent }: { accent: string }) {
  const dots = useMemo(() => makeParticles(60, 0, 0.35), []);
  const streaks = useMemo(() => makeStreaks(56, 0.32, 0.22, 60), []);
  return (
    <motion.div className="pointer-events-auto fixed inset-0 z-[9999] overflow-hidden" initial={{ opacity: 1 }}>
      <motion.div
        className="absolute inset-0"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        style={{ background: 'radial-gradient(ellipse 55% 55% at 50% 50%, transparent 8%, rgba(3,3,6,0.98) 100%)' }}
      />
      {dots.map((d) => (
        <motion.div
          key={d.id}
          className="absolute rounded-full"
          style={{ width: d.size, height: d.size, background: d.id % 4 === 0 ? accent : '#f5f2ed' }}
          initial={{ left: `${d.x}%`, top: `${d.y}%`, opacity: 0.95, scale: 1 }}
          animate={{ left: '50%', top: '50%', opacity: 0, scale: 0 }}
          transition={{ duration: d.dur, delay: d.delay, ease: [0.4, 0, 1, 1] }}
        />
      ))}
      <Ring
        accent={accent}
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: [0, 2, 1.2, 0], opacity: [0, 0.95, 0.8, 0] }}
        transition={{ duration: 0.88, delay: 0.26, times: [0, 0.24, 0.7, 1] }}
      />
      <StreakLayer streaks={streaks} accent={accent} duration={0.62} peak={1} />
      <motion.div
        className="absolute inset-0"
        style={{ background: `radial-gradient(circle, #fff8ea 0%, ${rgba(accent, 0.9)} 60%, ${rgba(accent, 0.6)} 100%)` }}
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 0.9, 0] }}
        transition={{ duration: 0.38, delay: 0.52, ease: [0.4, 0, 0.6, 1], times: [0, 0.35, 1] }}
      />
      <motion.div
        className="absolute inset-0 flex items-center justify-center bg-void"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.2, delay: 0.7 }}
      >
        <span className="eyebrow animate-pulse text-cream/40">Entering orbit</span>
      </motion.div>
    </motion.div>
  );
}

function Inbound({ accent }: { accent: string }) {
  const dots = useMemo(() => makeParticles(60, 0.28, 0.3), []);
  const streaks = useMemo(() => makeStreaks(48, 0.04, 0.2, 40), []);
  return (
    <motion.div
      className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.4 } }}
    >
      <motion.div
        className="absolute inset-0 bg-void"
        initial={{ opacity: 1 }}
        animate={{ opacity: 0 }}
        transition={{ duration: 0.55, delay: 0.5, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute inset-0"
        style={{ background: '#fff8ea' }}
        initial={{ opacity: 0.75 }}
        animate={{ opacity: 0 }}
        transition={{ duration: 0.3, ease: [0.4, 0, 1, 1] }}
      />
      <Ring
        accent={accent}
        initial={{ scale: 1.7, opacity: 0.9 }}
        animate={{ scale: 0.1, opacity: 0 }}
        transition={{ duration: 0.65, delay: 0.04, ease: [0.5, 0, 0.9, 1] }}
      />
      <StreakLayer streaks={streaks} accent={accent} duration={0.55} peak={0.85} />
      {dots.map((d) => (
        <motion.div
          key={d.id}
          className="absolute rounded-full"
          style={{ width: d.size, height: d.size, background: d.id % 4 === 0 ? accent : '#f5f2ed' }}
          initial={{ left: '50%', top: '50%', opacity: 0, scale: 0 }}
          animate={{ left: `${d.x}%`, top: `${d.y}%`, opacity: [0, 0.9, 0], scale: [0, 1.6, 0] }}
          transition={{ duration: d.dur, delay: d.delay, ease: [0, 0.55, 1, 1] }}
        />
      ))}
    </motion.div>
  );
}
