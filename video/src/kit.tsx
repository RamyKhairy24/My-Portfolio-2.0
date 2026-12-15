import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, random, staticFile, useCurrentFrame } from 'remotion';
import { loadFont as loadCormorant } from '@remotion/google-fonts/CormorantGaramond';
import { loadFont as loadMontserrat } from '@remotion/google-fonts/Montserrat';
import { loadFont as loadInter } from '@remotion/google-fonts/Inter';
import { LOGO, MARK } from './brand';

export const { fontFamily: SERIF } = loadCormorant('normal', { weights: ['300', '400', '500'], subsets: ['latin'] });
loadCormorant('italic', { weights: ['400', '500'], subsets: ['latin'] });
export const { fontFamily: WIDE } = loadMontserrat('normal', { weights: ['500', '600'], subsets: ['latin'] });
export const { fontFamily: SANS } = loadInter('normal', { weights: ['400', '500', '600'], subsets: ['latin'] });

export const W = 1080;
export const H = 1920;
export const FPS = 30;
export const BEAT = 15; // 120 BPM
export const BAR = 60;

export const C = {
  void: '#06060a',
  deep: '#0b0b12',
  cream: '#f5f2ed',
  gold: '#c9a96e',
  goldSoft: '#e6d2a8',
  goldDark: '#8a6a35',
};

export const EASE = Easing.bezier(0.22, 1, 0.36, 1);
export const EASE_IO = Easing.bezier(0.76, 0, 0.24, 1);
export const EASE_IN = Easing.bezier(0.55, 0, 1, 0.45);

/** Clamped, eased interpolation shorthand. */
export const tw = (f: number, [a, b]: [number, number], [x, y]: [number, number], ease = EASE) =>
  interpolate(f, [a, b], [x, y], { easing: ease, extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

export const img = (p: string) => staticFile(p.replace(/^\//, ''));

export const GOLD_GRADIENT = 'linear-gradient(115deg, #8a6a35 0%, #e9d6a8 28%, #c9a96e 45%, #fff6e0 55%, #b8935a 70%, #e6d2a8 100%)';

/* ─────────────────────────────── brand ─────────────────────────────── */

type Path = { viewBox: string; d: string };
const Vector: React.FC<{ m: Path; height: number; color?: string; shine?: number; style?: React.CSSProperties; draw?: number }> = ({
  m,
  height,
  color,
  shine,
  style,
  draw,
}) => {
  const [, , w, h] = m.viewBox.split(' ').map(Number);
  const id = React.useId().replace(/:/g, '');
  const width = (height * w) / h;
  // draw: 0..1 → outline traces in, then fill fades in over the last third
  const outline = draw === undefined ? 1 : Math.min(1, draw * 1.5);
  const fill = draw === undefined ? 1 : Math.max(0, (draw - 0.6) / 0.4);
  return (
    <svg viewBox={m.viewBox} style={{ height, width, display: 'block', overflow: 'visible', ...style }}>
      <defs>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="0.35" gradientTransform={`translate(${(shine ?? 0) * 2 - 1} 0)`}>
          <stop offset="0" stopColor="#8a6a35" />
          <stop offset="0.3" stopColor="#e9d6a8" />
          <stop offset="0.45" stopColor="#c9a96e" />
          <stop offset="0.55" stopColor="#fff6e0" />
          <stop offset="0.72" stopColor="#b8935a" />
          <stop offset="1" stopColor="#e6d2a8" />
        </linearGradient>
      </defs>
      {draw !== undefined && outline > 0 && (
        <path
          d={m.d}
          fill="none"
          stroke={color ?? C.goldSoft}
          strokeWidth={w / 260}
          pathLength={1}
          strokeDasharray="1"
          strokeDashoffset={1 - outline}
          opacity={1 - fill * 0.85}
        />
      )}
      <path d={m.d} fillRule="evenodd" fill={color ?? `url(#g${id})`} opacity={fill} />
    </svg>
  );
};
export const Mark = (p: Omit<React.ComponentProps<typeof Vector>, 'm'>) => <Vector m={MARK} {...p} />;
export const Logo = (p: Omit<React.ComponentProps<typeof Vector>, 'm'>) => <Vector m={LOGO} {...p} />;

/* ─────────────────────────────── type ─────────────────────────────── */

/** Masked line-by-line rise, like the website headlines. */
export const Lines: React.FC<{ lines: React.ReactNode[]; start: number; stagger?: number; dur?: number; exitAt?: number; style?: React.CSSProperties }> = ({
  lines,
  start,
  stagger = 5,
  dur = 26,
  exitAt,
  style,
}) => {
  const f = useCurrentFrame();
  return (
    <div style={style}>
      {lines.map((l, i) => {
        const s = start + i * stagger;
        let y = tw(f, [s, s + dur], [115, 0]);
        let r = tw(f, [s, s + dur], [5, 0]);
        if (exitAt !== undefined) {
          const e = exitAt + i * 2;
          y += tw(f, [e, e + 14], [0, -115], EASE_IO);
          r += tw(f, [e, e + 14], [0, -3], EASE_IO);
        }
        return (
          <div key={i} style={{ overflow: 'hidden', paddingBottom: '0.12em', marginBottom: '-0.12em' }}>
            <div style={{ transform: `translateY(${y}%) rotate(${r}deg)`, transformOrigin: '0% 100%' }}>{l}</div>
          </div>
        );
      })}
    </div>
  );
};

export const Eyebrow: React.FC<{ children: React.ReactNode; color?: string; style?: React.CSSProperties }> = ({ children, color = C.gold, style }) => (
  <div style={{ fontFamily: WIDE, fontWeight: 500, fontSize: 26, letterSpacing: '0.42em', textTransform: 'uppercase', color, ...style }}>{children}</div>
);

export const Chapter: React.FC<{ n: string; label: string; start: number }> = ({ n, label, start }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 22, opacity: tw(f, [start, start + 12], [0, 1]), transform: `translateX(${tw(f, [start, start + 20], [-30, 0])}px)` }}>
      <span style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: 40, color: C.gold }}>{n}</span>
      <div style={{ width: tw(f, [start + 4, start + 26], [0, 90], EASE_IO), height: 2, background: C.gold }} />
      <Eyebrow>{label}</Eyebrow>
    </div>
  );
};

/** A floating pill label. */
export const Chip: React.FC<{ children: React.ReactNode; at: number; style?: React.CSSProperties; dark?: boolean }> = ({ children, at, style, dark }) => {
  const f = useCurrentFrame();
  const s = tw(f, [at, at + 16], [0.4, 1], Easing.out(Easing.back(2.2)));
  return (
    <div
      style={{
        position: 'absolute',
        whiteSpace: 'nowrap',
        padding: '22px 36px',
        borderRadius: 999,
        background: dark ? 'rgba(11,11,18,0.82)' : 'rgba(245,242,237,0.94)',
        border: dark ? `1px solid ${C.gold}55` : undefined,
        color: dark ? C.goldSoft : C.void,
        fontFamily: WIDE,
        fontWeight: 600,
        fontSize: 24,
        letterSpacing: '0.18em',
        textTransform: 'uppercase',
        boxShadow: '0 30px 60px -20px rgba(0,0,0,0.6)',
        opacity: tw(f, [at, at + 8], [0, 1]),
        transform: `scale(${s}) translateY(${Math.sin((f + at) / 22) * 8}px)`,
        ...style,
      }}
    >
      <span style={{ color: dark ? C.gold : C.goldDark }}>✦ </span>
      {children}
    </div>
  );
};

/* ───────────────────────────── atmosphere ───────────────────────────── */

/** Animated film grain + vignette. */
export const Grain: React.FC<{ opacity?: number }> = ({ opacity = 0.1 }) => {
  const frame = useCurrentFrame();
  return (
    <>
      <AbsoluteFill style={{ background: 'radial-gradient(120% 78% at 50% 45%, transparent 55%, rgba(0,0,0,0.6) 100%)', pointerEvents: 'none' }} />
      <AbsoluteFill style={{ mixBlendMode: 'overlay', opacity, pointerEvents: 'none' }}>
        <svg width="100%" height="100%">
          <filter id="grain">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={3} seed={Math.floor(frame / 2)} stitchTiles="stitch" />
          </filter>
          <rect width="100%" height="100%" filter="url(#grain)" />
        </svg>
      </AbsoluteFill>
    </>
  );
};

/** Full-frame flash (white-gold) peaking at `at`. */
export const Flash: React.FC<{ at: number; len?: number; color?: string; max?: number }> = ({ at, len = 14, color = '#fff6e4', max = 0.95 }) => {
  const f = useCurrentFrame();
  const o = f < at ? tw(f, [at - 3, at], [0, max]) : tw(f, [at, at + len], [max, 0], EASE);
  if (o <= 0.001) return null;
  return <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 50%, ${color} 0%, ${color} 35%, rgba(201,169,110,0.85) 100%)`, opacity: o, pointerEvents: 'none' }} />;
};

/** Anamorphic light leak sweeping across. */
export const LightLeak: React.FC<{ at: number; dur?: number; tint?: string }> = ({ at, dur = 26, tint = '255,214,150' }) => {
  const f = useCurrentFrame();
  const p = tw(f, [at, at + dur], [-0.4, 1.4], EASE_IO);
  const o = tw(f, [at, at + dur * 0.4], [0, 1]) * tw(f, [at + dur * 0.6, at + dur], [1, 0]);
  if (o <= 0.001) return null;
  return (
    <AbsoluteFill
      style={{
        mixBlendMode: 'screen',
        opacity: o,
        background: `radial-gradient(40% 70% at ${p * 100}% 50%, rgba(${tint},0.75) 0%, rgba(${tint},0.25) 35%, transparent 70%), linear-gradient(90deg, transparent ${p * 100 - 18}%, rgba(${tint},0.35) ${p * 100}%, transparent ${p * 100 + 18}%)`,
        pointerEvents: 'none',
      }}
    />
  );
};

/** Radial warp streaks (portal / hyperspace). */
export const Streaks: React.FC<{ start: number; dur: number; count?: number; inward?: boolean; seed?: string; color?: string }> = ({
  start,
  dur,
  count = 70,
  inward = false,
  seed = 's',
  color = '245,236,214',
}) => {
  const f = useCurrentFrame();
  if (f < start || f > start + dur + 20) return null;
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {Array.from({ length: count }, (_, i) => {
        const a = (i / count) * 360 + random(`${seed}a${i}`) * 6;
        const delay = random(`${seed}d${i}`) * dur * 0.5;
        const len = 220 + random(`${seed}l${i}`) * 520;
        const t = tw(f, [start + delay, start + delay + dur * 0.6], [0, 1], EASE_IO);
        const sx = Math.sin(Math.PI * t);
        const r0 = inward ? (1 - t) * 900 : 60 + t * 820;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: W / 2,
              top: H / 2,
              width: len,
              height: 2 + random(`${seed}w${i}`) * 3,
              transformOrigin: '0 50%',
              transform: `rotate(${a}deg) translateX(${r0}px) scaleX(${sx})`,
              background: `linear-gradient(90deg, transparent, rgba(${color},0.9), transparent)`,
              opacity: sx,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

/** A browser window around a screenshot. */
export const Browser: React.FC<{ src: string; url: string; width: number; accent?: string; live?: boolean; style?: React.CSSProperties }> = ({
  src,
  url,
  width,
  accent = C.gold,
  live = true,
  style,
}) => (
  <div style={{ width, borderRadius: 26, overflow: 'hidden', background: '#111118', boxShadow: `0 60px 120px -30px rgba(0,0,0,0.85), 0 0 0 1.5px rgba(245,242,237,0.12), 0 0 80px -10px ${accent}55`, ...style }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '18px 22px' }}>
      {['#ff5f57', '#febc2e', '#28c840'].map((c) => (
        <span key={c} style={{ width: 16, height: 16, borderRadius: 99, background: c, opacity: 0.85 }} />
      ))}
      <div style={{ flex: 1, marginLeft: 12, borderRadius: 10, background: '#06060a', padding: '10px 18px', display: 'flex', alignItems: 'center', gap: 12 }}>
        <span style={{ width: 9, height: 9, borderRadius: 99, background: accent }} />
        <span style={{ fontFamily: 'ui-monospace, monospace', fontSize: 20, color: 'rgba(245,242,237,0.55)' }}>{url}</span>
      </div>
      {live && (
        <span style={{ fontFamily: WIDE, fontWeight: 600, fontSize: 16, letterSpacing: '0.2em', color: '#6ee7b7', border: '1.5px solid rgba(110,231,183,0.4)', borderRadius: 99, padding: '6px 14px' }}>LIVE</span>
      )}
    </div>
    <Img src={img(src)} style={{ display: 'block', width, aspectRatio: '16 / 10', objectFit: 'cover', objectPosition: 'top' }} />
  </div>
);
