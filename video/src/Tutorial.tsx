import React from 'react';
import { AbsoluteFill, Easing, Img, interpolate, useCurrentFrame } from 'remotion';
import data from '../public/tutorial/steps.json';
import { C, EASE, EASE_IO, Eyebrow, Grain, Mark, SANS, SERIF, WIDE, img, tw } from './kit';

/* "How to add a project" — a tutorial for the portfolio's own admin, as an example of the
   handover tutorial every project ships with (client tutorials stay confidential). 1920×1080. */

export const TW = 1920;
export const TH = 1080;
const INTRO = 60;
const PER = 84; // frames per step
const OUTRO = 90;
const STEPS = data.steps;
export const TUTORIAL_DURATION = INTRO + STEPS.length * PER + OUTRO;

const CHAPTERS = [
  { title: 'Sign in', steps: [0] },
  { title: 'Open your dashboard', steps: [1] },
  { title: 'Add the details', steps: [2, 3] },
  { title: 'Upload media', steps: [4, 5] },
  { title: 'Publish', steps: [6, 7] },
];

// screen placement
const SX = 470;
const SY = 92;
const SW = 1300;
const K = SW / data.viewport.w; // css px → screen px
const SH = data.viewport.h * K;

const Cursor: React.FC<{ x: number; y: number; press: number }> = ({ x, y, press }) => (
  <div style={{ position: 'absolute', left: x, top: y, transform: `scale(${1 - press * 0.15})`, transformOrigin: '0 0', filter: 'drop-shadow(0 4px 6px rgba(0,0,0,0.5))' }}>
    <svg width="34" height="40" viewBox="0 0 34 40">
      <path d="M2 2 L2 32 L10 25 L16 38 L22 35 L16 22 L27 22 Z" fill="#fff" stroke="#111" strokeWidth="2.2" strokeLinejoin="round" />
    </svg>
  </div>
);

export const Tutorial: React.FC = () => {
  const f = useCurrentFrame();
  const s = f - INTRO;
  const i = Math.max(0, Math.min(STEPS.length - 1, Math.floor(s / PER)));
  const local = s - i * PER;
  const step = STEPS[i];
  const prev = STEPS[Math.max(0, i - 1)];
  const intro = tw(f, [INTRO - 14, INTRO + 6], [0, 1], EASE_IO);
  const outro = tw(f, [INTRO + STEPS.length * PER, INTRO + STEPS.length * PER + 18], [0, 1], EASE_IO);

  // cursor travels from the previous target to this one, then clicks
  const from = prev.target ?? { x: 800, y: 500 };
  const to = step.target ?? from;
  const mv = tw(local, [6, 34], [0, 1], Easing.inOut(Easing.cubic));
  const arc = Math.sin(mv * Math.PI) * -60;
  const cx = SX + (from.x + (to.x - from.x) * mv) * K;
  const cy = SY + 52 + (from.y + (to.y - from.y) * mv) * K + arc * (i > 0 ? 1 : 0);
  const press = local > 40 && local < 50 ? Math.sin(((local - 40) / 10) * Math.PI) : 0;
  const ripple = tw(local, [42, 66], [0, 1], EASE);

  // camera: zoom into the area that matters for this step
  const z = step.zoom;
  const zoomIn = z ? tw(local, [10, 32], [0, 1], EASE_IO) * tw(local, [PER - 14, PER], [1, 0], EASE_IO) : 0;
  const scale = 1 + zoomIn * 0.55;
  const zx = z ? (z.x + z.w / 2) * K : SW / 2;
  const zy = z ? (z.y + z.h / 2) * K : SH / 2;

  const chapterIdx = CHAPTERS.findIndex((c) => c.steps.includes(i));
  const progress = interpolate(f, [INTRO, INTRO + STEPS.length * PER], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const secs = (fr: number) => `${String(Math.floor(fr / 30 / 60)).padStart(2, '0')}:${String(Math.floor(fr / 30) % 60).padStart(2, '0')}`;

  return (
    <AbsoluteFill style={{ background: 'radial-gradient(70% 80% at 30% 20%, #15131d 0%, #07070b 70%)', fontFamily: SANS }}>
      {/* sidebar */}
      <div style={{ position: 'absolute', left: 64, top: 110, width: 360, opacity: intro }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <Mark height={44} />
          <Eyebrow style={{ fontSize: 16 }}>Tutorial</Eyebrow>
        </div>
        <div style={{ marginTop: 26, fontFamily: SERIF, fontSize: 56, lineHeight: 1.02, color: C.cream }}>
          How to add
          <br />
          <em style={{ color: C.goldSoft }}>a new project</em>
        </div>
        <div style={{ marginTop: 18, fontSize: 19, lineHeight: 1.5, color: `${C.cream}88` }}>Your website, your updates. No code needed.</div>
        <div style={{ marginTop: 46, display: 'flex', flexDirection: 'column', gap: 6 }}>
          {CHAPTERS.map((c, k) => {
            const active = k === chapterIdx && f >= INTRO;
            const done = k < chapterIdx;
            return (
              <div key={c.title} style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '14px 18px', borderRadius: 14, background: active ? 'rgba(201,169,110,0.12)' : 'transparent', border: `1px solid ${active ? 'rgba(201,169,110,0.4)' : 'transparent'}` }}>
                <span
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 99,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: WIDE,
                    fontWeight: 600,
                    fontSize: 14,
                    background: done ? C.gold : active ? C.cream : 'transparent',
                    color: done || active ? C.void : `${C.cream}66`,
                    border: done || active ? 'none' : `1.5px solid ${C.cream}33`,
                  }}
                >
                  {done ? '✓' : k + 1}
                </span>
                <span style={{ fontSize: 21, color: active ? C.cream : done ? `${C.cream}aa` : `${C.cream}55` }}>{c.title}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* browser with the app */}
      <div style={{ position: 'absolute', left: SX, top: SY, width: SW, borderRadius: 18, overflow: 'hidden', background: '#111118', boxShadow: '0 50px 120px -30px rgba(0,0,0,0.9), 0 0 0 1.5px rgba(245,242,237,0.12)', opacity: intro, transform: `translateY(${(1 - intro) * 60}px)` }}>
        <div style={{ height: 52, display: 'flex', alignItems: 'center', gap: 10, padding: '0 20px' }}>
          {['#ff5f57', '#febc2e', '#28c840'].map((c) => (
            <span key={c} style={{ width: 13, height: 13, borderRadius: 99, background: c, opacity: 0.85 }} />
          ))}
          <div style={{ marginLeft: 16, flex: 1, maxWidth: 560, borderRadius: 8, background: '#06060a', padding: '7px 16px', fontFamily: 'ui-monospace, monospace', fontSize: 16, color: `${C.cream}88` }}>
            yourwebsite.com/admin
          </div>
        </div>
        <div style={{ position: 'relative', width: SW, height: SH, overflow: 'hidden' }}>
          <div style={{ position: 'absolute', inset: 0, transform: `scale(${scale})`, transformOrigin: `${zx}px ${zy}px` }}>
            {STEPS.map((st, k) => {
              const o = k === i ? tw(local, [0, 8], [k === 0 ? 1 : 0, 1]) : k === i - 1 ? tw(local, [0, 8], [1, 0]) : 0;
              return o > 0 ? <Img key={st.name} src={img(`tutorial/${st.name}.jpg`)} style={{ position: 'absolute', inset: 0, width: SW, height: SH, opacity: o }} /> : null;
            })}
          </div>
        </div>
      </div>

      {/* cursor + click ripple (drawn in screen space, follows the zoom) */}
      {f >= INTRO && f < INTRO + STEPS.length * PER && step.target && (
        <>
          <div
            style={{
              position: 'absolute',
              left: SX + zx + (cx - SX - zx) * scale - 30,
              top: SY + 52 + zy + (cy - SY - 52 - zy) * scale - 30,
              width: 60,
              height: 60,
              borderRadius: 99,
              border: `3px solid ${C.gold}`,
              opacity: (1 - ripple) * (ripple > 0 ? 1 : 0),
              transform: `scale(${0.4 + ripple * 1.6})`,
            }}
          />
          <Cursor x={SX + zx + (cx - SX - zx) * scale} y={SY + 52 + zy + (cy - SY - 52 - zy) * scale} press={press} />
        </>
      )}

      {/* caption */}
      {f >= INTRO && f < INTRO + STEPS.length * PER && (
        <div style={{ position: 'absolute', left: SX, width: SW, top: SY + 52 + SH - 104, display: 'flex', justifyContent: 'center' }}>
          <div
            style={{
              padding: '16px 30px',
              borderRadius: 14,
              background: 'rgba(6,6,10,0.9)', boxShadow: '0 20px 40px -10px rgba(0,0,0,0.7)',
              border: '1px solid rgba(201,169,110,0.25)',
              fontSize: 26,
              color: C.cream,
              opacity: tw(local, [2, 10], [0, 1]) * tw(local, [PER - 6, PER], [1, 0]),
              transform: `translateY(${tw(local, [2, 12], [12, 0])}px)`,
            }}
          >
            <span style={{ color: C.gold, fontFamily: WIDE, fontWeight: 600, fontSize: 18, letterSpacing: '0.2em', marginRight: 14 }}>STEP {i + 1}</span>
            {step.caption}
          </div>
        </div>
      )}

      {/* player bar */}
      <div style={{ position: 'absolute', left: 64, right: 64, bottom: 34, display: 'flex', alignItems: 'center', gap: 18, color: `${C.cream}99`, fontSize: 16, fontFamily: 'ui-monospace, monospace', opacity: intro * (1 - outro) }}>
        <span style={{ color: C.cream }}>▶</span>
        <span>{secs(f)}</span>
        <div style={{ flex: 1, height: 4, borderRadius: 4, background: `${C.cream}22` }}>
          <div style={{ width: `${progress * 100}%`, height: '100%', borderRadius: 4, background: C.gold }} />
        </div>
        <span>{secs(TUTORIAL_DURATION)}</span>
      </div>

      {/* intro / outro cards */}
      {f < INTRO + 4 && (
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', background: C.void, opacity: 1 - intro }}>
          <Mark height={120} draw={tw(f, [0, 34], [0, 1], EASE_IO)} />
          <Eyebrow style={{ marginTop: 34, fontSize: 18 }}>Tutorial · How to add a new project</Eyebrow>
        </AbsoluteFill>
      )}
      {outro > 0 && (
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', background: `rgba(6,6,10,${outro * 0.94})`, opacity: outro }}>
          <div style={{ textAlign: 'center', transform: `translateY(${(1 - outro) * 30}px)` }}>
            <Mark height={110} />
            <div style={{ marginTop: 36, fontFamily: SERIF, fontSize: 70, color: C.cream, lineHeight: 1.05 }}>
              Every project ships
              <br />
              <em style={{ color: C.goldSoft }}>with a tutorial like this.</em>
            </div>
            <Eyebrow style={{ marginTop: 34, fontSize: 18 }}>Ramy&apos;s Universe · ramykhairy.vercel.app</Eyebrow>
          </div>
        </AbsoluteFill>
      )}
      <Grain opacity={0.06} />
    </AbsoluteFill>
  );
};
