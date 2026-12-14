'use client';

import React, { useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import { motion, useInView } from 'motion/react';

/* ── Smooth scrolling (Lenis) ─────────────────────────────── */
export function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const lenis = new Lenis({ duration: 1.15, smoothWheel: true, anchors: { offset: -80 } });
    (window as unknown as { __lenis?: Lenis }).__lenis = lenis;
    let raf = 0;
    const loop = (t: number) => {
      lenis.raf(t);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      lenis.destroy();
    };
  }, []);
  return null;
}

export function lockScroll(locked: boolean) {
  const lenis = (window as unknown as { __lenis?: Lenis }).__lenis;
  if (locked) lenis?.stop();
  else lenis?.start();
  document.documentElement.style.overflow = locked ? 'hidden' : '';
}

/* ── Custom cursor (fine pointers only) ───────────────────── */
export function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState('');
  const [hover, setHover] = useState(false);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!fine || reduced) return;
    setEnabled(true);
    document.documentElement.classList.add('has-cursor');

    let x = -100, y = -100, rx = -100, ry = -100, raf = 0;
    const move = (e: PointerEvent) => {
      x = e.clientX;
      y = e.clientY;
      const el = (e.target as HTMLElement | null)?.closest<HTMLElement>('a, button, [data-cursor]');
      setHover(!!el);
      setLabel(el?.dataset.cursor ?? '');
    };
    const loop = () => {
      rx += (x - rx) * 0.16;
      ry += (y - ry) * 0.16;
      if (dot.current) dot.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      if (ring.current) ring.current.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      raf = requestAnimationFrame(loop);
    };
    window.addEventListener('pointermove', move, { passive: true });
    raf = requestAnimationFrame(loop);
    return () => {
      window.removeEventListener('pointermove', move);
      cancelAnimationFrame(raf);
      document.documentElement.classList.remove('has-cursor');
    };
  }, []);

  if (!enabled) return null;
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[9998]">
      <div ref={dot} className="absolute left-0 top-0">
        <div className="-ml-[3px] -mt-[3px] h-[6px] w-[6px] rounded-full bg-gold" />
      </div>
      <div ref={ring} className="absolute left-0 top-0">
        <div
          className={`flex items-center justify-center rounded-full border transition-all duration-300 ease-out ${
            label
              ? '-ml-11 -mt-11 h-22 w-22 border-gold bg-gold/90 text-void'
              : hover
                ? '-ml-7 -mt-7 h-14 w-14 border-gold/80 bg-gold/5'
                : '-ml-5 -mt-5 h-10 w-10 border-cream/30'
          }`}
        >
          {label && <span className="font-wide text-[9px] font-semibold uppercase tracking-[0.25em]">{label}</span>}
        </div>
      </div>
    </div>
  );
}

/* ── Reveal on scroll ─────────────────────────────────────── */
export function Reveal({
  children,
  delay = 0,
  y = 28,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.9, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

/** Splits a line into words that rise from a mask, one after another. */
export function SplitWords({
  text,
  className,
  delay = 0,
  stagger = 0.06,
  as: Tag = 'span',
}: {
  text: string;
  className?: string;
  delay?: number;
  stagger?: number;
  as?: 'span' | 'h1' | 'h2' | 'h3' | 'p';
}) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, margin: '-60px' });
  const words = text.split(' ');
  return (
    <Tag ref={ref as never} className={className} aria-label={text}>
      {words.map((w, i) => (
        <span key={i} aria-hidden className="inline-block overflow-hidden pb-[0.12em] align-bottom">
          <motion.span
            className="inline-block"
            initial={{ y: '110%' }}
            animate={inView ? { y: '0%' } : undefined}
            transition={{ duration: 1, delay: delay + i * stagger, ease: [0.22, 1, 0.36, 1] }}
          >
            {w}
            {i < words.length - 1 ? ' ' : ''}
          </motion.span>
        </span>
      ))}
    </Tag>
  );
}

/* ── Brand mark ───────────────────────────────────────────── */
export function Mark({ className = 'h-8 w-7', gold = false }: { className?: string; gold?: boolean }) {
  return <span role="img" aria-label="Ramy Khairy" className={`rk-mark inline-block ${gold ? 'rk-gold' : ''} ${className}`} />;
}

/* ── A small CSS planet tinted by a project's colours ─────── */
export function Planet({
  base,
  accent,
  size = 120,
  ring = true,
  className = '',
}: {
  base: string;
  accent: string;
  size?: number;
  ring?: boolean;
  className?: string;
}) {
  return (
    <div className={`relative ${className}`} style={{ width: size, height: size }} aria-hidden>
      {/* atmosphere glow */}
      <div className="absolute -inset-[30%] rounded-full blur-2xl" style={{ background: `radial-gradient(circle, ${accent}40 0%, transparent 65%)` }} />
      <div
        className="absolute inset-0 overflow-hidden rounded-full"
        style={{
          background: `radial-gradient(circle at 32% 30%, ${accent} 0%, ${base} 45%, #05050a 100%)`,
          boxShadow: `inset -${size * 0.12}px -${size * 0.1}px ${size * 0.25}px rgba(0,0,0,0.85), inset ${size * 0.04}px ${size * 0.04}px ${size * 0.12}px ${accent}55, 0 0 ${size * 0.4}px ${accent}25`,
        }}
      >
        {/* drifting surface bands */}
        <div
          className="absolute inset-0 opacity-40 mix-blend-overlay"
          style={{
            background: `repeating-linear-gradient(170deg, transparent 0 ${size * 0.06}px, ${accent}66 ${size * 0.06}px ${size * 0.09}px, transparent ${size * 0.09}px ${size * 0.16}px)`,
            backgroundSize: '200% 100%',
            animation: 'planet-spin 26s linear infinite',
          }}
        />
      </div>
      {ring && (
        <div
          className="absolute left-1/2 top-1/2 rounded-[50%] border"
          style={{
            width: size * 1.9,
            height: size * 0.5,
            marginLeft: -(size * 1.9) / 2,
            marginTop: -(size * 0.5) / 2,
            borderColor: `${accent}70`,
            transform: 'rotate(-18deg)',
            boxShadow: `0 0 18px ${accent}30`,
            clipPath: 'polygon(0 50%, 100% 50%, 100% 100%, 0 100%)',
          }}
        />
      )}
    </div>
  );
}
