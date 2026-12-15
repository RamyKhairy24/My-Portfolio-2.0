import React from 'react';
import { AbsoluteFill, Easing, Img, OffthreadVideo, Sequence, interpolate, useCurrentFrame } from 'remotion';
import { Galaxy } from './Galaxy';
import { C, Chapter, Chip, EASE, EASE_IN, EASE_IO, Eyebrow, Flash, Grain, H, LightLeak, Lines, Mark, SANS, SERIF, Streaks, W, WIDE, img, tw } from './kit';

/* Ramy's Universe — 30 s launch film. Web apps lead; brand, films and tutorials follow.
   30 fps, 120 BPM (15 frames a beat): every cut sits on the beat grid (see audio/score.py). */
export const T = {
  hook: 0,
  bang: 60,
  web: 150, // Mayfair
  qst: 270,
  more: 360, // GamesHub + pharmacy
  wall: 450,
  tutorial: 510,
  brand: 570,
  films: 660,
  portal: 750,
  end: 900,
};
export const LAUNCH_DURATION = T.end;

const kf = (f: number, keys: [number, number][], ease = EASE_IO) =>
  interpolate(f, keys.map((k) => k[0]), keys.map((k) => k[1]), { easing: ease, extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

const GOLD_TEXT: React.CSSProperties = {
  backgroundImage: 'linear-gradient(110deg,#b8935a,#f3e4bf 40%,#c9a96e 60%,#fff4da 75%,#b8935a)',
  WebkitBackgroundClip: 'text',
  color: 'transparent',
};

/* ───────────────────────────── the galaxy, keyframed ───────────────────────────── */
const Universe: React.FC = () => {
  const f = useCurrentFrame();
  const expand = f < T.portal ? tw(f, [T.bang, T.bang + 40], [0, 1], Easing.out(Easing.exp)) : tw(f, [T.portal + 2, T.portal + 40], [0.05, 1], Easing.out(Easing.exp));
  const suck = tw(f, [T.portal - 26, T.portal], [0, 1], EASE_IN) * (f < T.portal + 2 ? 1 : 0);
  const alpha = kf(f, [
    [T.bang - 2, 0],
    [T.bang, 1],
    [T.web - 10, 1],
    [T.web + 10, 0.28],
    [T.portal - 30, 0.5],
    [T.portal - 2, 1],
    [T.portal + 30, 1],
  ]);
  const lensY = kf(f, [
    [0, 0.26],
    [T.web - 10, 0.26],
    [T.web + 20, -0.78],
    [T.portal - 30, -0.78],
    [T.portal - 6, 0],
    [T.portal + 40, 0.27],
  ]);
  const lensX = kf(f, [
    [T.web + 20, 0.9],
    [T.wall, -0.9],
    [T.brand, 0.9],
    [T.films, -0.9],
    [T.portal - 30, 0],
  ]);
  const dist = kf(f, [
    [T.bang, 15],
    [T.bang + 80, 10.5],
    [T.portal - 30, 9],
    [T.portal, 7],
    [T.portal + 30, 11],
    [T.end, 9.5],
  ]);
  return <Galaxy t={f / 30 + suck * 2} expand={expand} suck={suck} alpha={alpha} dist={dist} height={kf(f, [[0, 6], [T.portal, 4], [T.end, 5]])} orbit={(f / 30) * 0.12} lens={[lensX, lensY]} />;
};

/* ─────────────────────────────── shared devices ─────────────────────────────── */
const Laptop: React.FC<{ src: string; width: number; scroll: number; style?: React.CSSProperties; url?: string }> = ({ src, width, scroll, style, url }) => {
  const sw = width * 0.9;
  const sh = (sw * 10) / 16;
  return (
    <div style={{ width, ...style }}>
      <div style={{ margin: '0 auto', width: sw + 24, padding: 12, borderRadius: 22, background: '#121216', boxShadow: '0 0 0 2px #2b2b30, 0 60px 120px -30px rgba(0,0,0,0.9), 0 0 120px -30px rgba(201,169,110,0.35)' }}>
        <div style={{ position: 'relative', width: sw, height: sh, borderRadius: 8, overflow: 'hidden', background: '#000' }}>
          {url && (
            <div style={{ position: 'absolute', zIndex: 2, left: 0, right: 0, top: 0, height: 30, background: '#1a1a20', display: 'flex', alignItems: 'center', gap: 6, padding: '0 10px' }}>
              {['#ff5f57', '#febc2e', '#28c840'].map((c) => (
                <span key={c} style={{ width: 9, height: 9, borderRadius: 9, background: c }} />
              ))}
              <span style={{ marginLeft: 10, fontFamily: 'ui-monospace, monospace', fontSize: 13, color: '#aaa' }}>{url}</span>
            </div>
          )}
          <Img src={img(src)} style={{ position: 'absolute', top: url ? 30 : 0, left: 0, width: sw, transform: `translateY(${-scroll * sw}px)` }} />
        </div>
      </div>
      <div style={{ margin: '0 auto', width: width, height: 22, borderRadius: '0 0 26px 26px', background: 'linear-gradient(180deg,#2c2c32,#141418)', boxShadow: '0 30px 40px -20px rgba(0,0,0,0.8)' }} />
    </div>
  );
};

const Phone: React.FC<{ src: string; width: number; scroll: number; style?: React.CSSProperties; children?: React.ReactNode }> = ({ src, width, scroll, style, children }) => {
  const r = width * 0.14;
  return (
    <div style={{ width: width + 24, padding: 12, borderRadius: r + 12, background: '#0b0b0b', boxShadow: 'inset 0 0 0 3px #2a2a2a, 0 60px 110px -30px rgba(0,0,0,0.85)', ...style }}>
      <div style={{ position: 'relative', width, height: width * 2.16, borderRadius: r, overflow: 'hidden', background: '#000' }}>
        {children ?? <Img src={img(src)} style={{ position: 'absolute', top: 0, left: 0, width, transform: `translateY(${-scroll * width}px)` }} />}
        <div style={{ position: 'absolute', top: width * 0.03, left: '50%', transform: 'translateX(-50%)', width: width * 0.28, height: width * 0.075, borderRadius: 30, background: '#000' }} />
      </div>
    </div>
  );
};

/** Cycling kinetic headline: "I build web apps" + a rotating last line. */
const Headline: React.FC<{ word: string; start: number; sub?: string }> = ({ word, start, sub }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ position: 'absolute', left: 90, right: 90, top: 210 }}>
      <Chapter n="01" label="Web apps" start={start} />
      <div style={{ height: 26 }} />
      <div style={{ fontFamily: SERIF, fontSize: 112, lineHeight: 1, color: C.cream }}>I build web apps</div>
      <div style={{ overflow: 'hidden', height: 130 }}>
        <div
          style={{
            fontFamily: SERIF,
            fontStyle: 'italic',
            fontSize: 112,
            lineHeight: 1.12,
            ...GOLD_TEXT,
            transform: `translateY(${tw(f, [start, start + 18], [110, 0])}%)`,
          }}
        >
          {word}
        </div>
      </div>
      {sub && <div style={{ marginTop: 8, fontFamily: SANS, fontSize: 30, color: `${C.cream}aa`, opacity: tw(f, [start + 10, start + 22], [0, 1]) }}>{sub}</div>}
    </div>
  );
};

/* ─────────────────────────────────── hook ─────────────────────────────────── */
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const collapse = tw(f, [42, 58], [0, 1], EASE_IN);
  const spark = tw(f, [36, 58], [0, 1], EASE_IN);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center', transform: `translateY(${-collapse * 40}px) scale(${1 - collapse * 0.85})`, filter: `blur(${collapse * 14}px)`, opacity: 1 - collapse }}>
          <Lines
            start={2}
            stagger={14}
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}
            lines={[
              <span key="a" style={{ fontFamily: SERIF, fontSize: 150, lineHeight: 1, color: C.cream }}>Got an idea?</span>,
              <span key="b" style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: 110, lineHeight: 1.1, color: C.goldSoft }}>Let&apos;s build the app.</span>,
            ]}
          />
        </div>
      </AbsoluteFill>
      <div
        style={{
          position: 'absolute',
          left: W / 2 - 8,
          top: H / 2 - 8,
          width: 16,
          height: 16,
          borderRadius: 99,
          background: '#fff6e0',
          opacity: spark,
          transform: `scale(${0.3 + spark * 1.6 + Math.sin(f * 0.9) * 0.15 * spark})`,
          boxShadow: `0 0 ${40 + spark * 120}px ${10 + spark * 40}px rgba(230,210,168,${0.5 + spark * 0.4})`,
        }}
      />
    </AbsoluteFill>
  );
};

/* ─────────────────────────────── big bang + title ─────────────────────────────── */
export const Eclipse: React.FC<{ size: number; draw: number; shine: number }> = ({ size, draw, shine }) => (
  <div style={{ position: 'relative', width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
    <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: 'radial-gradient(circle at 50% 45%, #0d0d15 0%, #07070b 62%, #050508 100%)', boxShadow: '0 0 0 2px rgba(230,210,168,0.3), 0 0 120px 24px rgba(201,169,110,0.4), inset 0 0 70px rgba(0,0,0,0.9)' }} />
    <div style={{ position: 'relative', zIndex: 1 }}>
      <Mark height={size * 0.46} draw={draw} shine={shine} />
    </div>
  </div>
);

const Bang: React.FC = () => {
  const f = useCurrentFrame(); // 0 = T.bang
  const disc = tw(f, [4, 30], [0, 1], Easing.out(Easing.back(1.6)));
  const zoom = tw(f, [76, 90], [1, 9], EASE_IN);
  const fade = tw(f, [82, 90], [1, 0]);
  return (
    <AbsoluteFill style={{ opacity: fade }}>
      {[0, 1, 2].map((i) => {
        const p = tw(f, [i * 5, 50 + i * 5], [0, 1], EASE);
        return <div key={i} style={{ position: 'absolute', left: W / 2 - 100, top: H / 2 - 100, width: 200, height: 200, borderRadius: '50%', border: `${3 - i}px solid rgba(230,210,168,${(1 - p) * 0.8})`, transform: `scale(${p * 12})` }} />;
      })}
      <AbsoluteFill style={{ transform: `scale(${zoom})`, transformOrigin: '50% 34%' }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 400, display: 'flex', justifyContent: 'center', transform: `scale(${disc})` }}>
          <Eclipse size={420} draw={tw(f, [8, 48], [0, 1], Easing.inOut(Easing.cubic))} shine={tw(f, [44, 80], [0, 1], EASE_IO)} />
        </div>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 930, textAlign: 'center' }}>
          <Lines
            start={22}
            stagger={6}
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}
            lines={[
              <span key="a" style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: 150, lineHeight: 0.95, ...GOLD_TEXT }}>Ramy&apos;s</span>,
              <span key="b" style={{ fontFamily: SERIF, fontWeight: 300, fontSize: 196, letterSpacing: '0.04em', lineHeight: 0.95, color: C.cream }}>UNIVERSE</span>,
            ]}
          />
          <div style={{ height: 44 }} />
          <div style={{ opacity: tw(f, [44, 58], [0, 1]), transform: `translateY(${tw(f, [44, 60], [20, 0])}px)` }}>
            <span style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: 60, color: `${C.cream}ee` }}>I build web apps that run businesses.</span>
          </div>
        </div>
      </AbsoluteFill>
      <Streaks start={0} dur={30} count={80} seed="bang" />
    </AbsoluteFill>
  );
};

/* ───────────────────────────── 01 · web apps: Mayfair ───────────────────────────── */
const URL_TEXT = 'mayfairstrap.com';
const Mayfair: React.FC = () => {
  const f = useCurrentFrame(); // 0 = T.web (120 frames)
  const typed = URL_TEXT.slice(0, Math.max(0, Math.floor((f - 4) / 1.1)));
  const bar = tw(f, [0, 8], [0, 1], EASE) * tw(f, [26, 34], [1, 0], EASE_IN);
  const dive = tw(f, [26, 40], [0, 1], EASE_IO); // address bar dives into the laptop
  const scroll = kf(f, [[40, 0], [70, 0.8], [78, 0.8], [108, 1.9]]);
  const phoneIn = tw(f, [46, 70], [0, 1], Easing.out(Easing.back(1.1)));
  const out = tw(f, [110, 120], [0, 1], EASE_IN);
  return (
    <AbsoluteFill style={{ transform: `translateX(${-out * W}px)`, filter: `blur(${out * 16}px)` }}>
      <AbsoluteFill style={{ background: 'radial-gradient(80% 50% at 50% 55%, rgba(31,74,54,0.45), rgba(6,6,10,0.9) 70%)' }} />
      <Headline word="that sell." start={30} sub="Mayfair Straps · luxury online store" />
      {/* typing the address */}
      {bar > 0 && (
        <div style={{ position: 'absolute', left: 90, right: 90, top: 860, opacity: bar, transform: `scale(${1 + dive * 0.4})` }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 22, padding: '34px 44px', borderRadius: 999, background: 'rgba(245,242,237,0.96)', boxShadow: '0 40px 90px -20px rgba(0,0,0,0.7)' }}>
            <span style={{ width: 22, height: 22, borderRadius: 99, border: '3px solid #8a6a35' }} />
            <span style={{ fontFamily: SANS, fontSize: 58, fontWeight: 500, color: C.void }}>
              {typed}
              <span style={{ opacity: Math.floor(f / 8) % 2 ? 1 : 0, color: '#8a6a35' }}>|</span>
            </span>
          </div>
        </div>
      )}
      <div style={{ position: 'absolute', left: 30, top: 760, perspective: 2400, opacity: dive }}>
        <div style={{ transform: `rotateX(${(1 - dive) * 30 + 6}deg) rotateY(${-10 + Math.sin(f / 40) * 3}deg) scale(${0.7 + dive * 0.3})`, transformOrigin: '50% 80%' }}>
          <Laptop src="sites/mayfair-desktop.webp" width={860} scroll={scroll * 0.55} url={URL_TEXT} />
        </div>
      </div>
      <div style={{ position: 'absolute', right: 60, top: 1060, transform: `translateY(${(1 - phoneIn) * 900}px) rotate(${(1 - phoneIn) * 10 + 5}deg)` }}>
        <Phone src="sites/mayfair-mobile.webp" width={280} scroll={scroll * 1.2} />
      </div>
      <Chip at={62} style={{ left: 70, top: 1440 }}>Stripe checkout</Chip>
      <Chip at={70} dark style={{ left: 70, top: 1550 }}>Multi-currency</Chip>
      <Chip at={78} style={{ left: 70, top: 1660 }}>Admin dashboard</Chip>
    </AbsoluteFill>
  );
};

/* ─────────────────────────── 01 · web apps: QST (EN ⇄ AR) ─────────────────────────── */
const Qst: React.FC = () => {
  const f = useCurrentFrame(); // 0 = T.qst (90 frames)
  const inn = tw(f, [0, 14], [1, 0], Easing.out(Easing.cubic));
  const flip = tw(f, [40, 58], [0, 180], EASE_IO);
  const scroll = kf(f, [[8, 0], [40, 0.6], [60, 0.6], [86, 1.3]]);
  const out = tw(f, [82, 90], [0, 1], EASE_IN);
  return (
    <AbsoluteFill style={{ transform: `translateX(${inn * W - out * W}px)`, filter: `blur(${(inn + out) * 16}px)` }}>
      <AbsoluteFill style={{ background: 'radial-gradient(80% 50% at 50% 55%, rgba(16,33,63,0.6), rgba(6,6,10,0.9) 70%)' }} />
      <Headline word="that manage." start={4} sub="QST · website + ERP system" />
      <div style={{ position: 'absolute', left: 40, top: 760, perspective: 2400 }}>
        <div style={{ transform: `rotateY(12deg) rotateX(6deg)` }}>
          <Laptop src="sites/qst-desktop.webp" width={720} scroll={scroll * 0.5} url="qstglobe.com" />
        </div>
      </div>
      {/* the phone flips from English to Arabic */}
      <div style={{ position: 'absolute', right: 70, top: 900, perspective: 1800 }}>
        <div style={{ position: 'relative', transformStyle: 'preserve-3d', transform: `rotateY(${flip}deg)` }}>
          <div style={{ backfaceVisibility: 'hidden' }}>
            <Phone src="sites/qst-mobile.webp" width={300} scroll={scroll} />
          </div>
          <div style={{ position: 'absolute', inset: 0, backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}>
            <Phone src="sites/qst-ar-mobile.webp" width={300} scroll={scroll} />
          </div>
        </div>
        <div style={{ marginTop: 24, textAlign: 'center', fontFamily: WIDE, fontWeight: 600, fontSize: 26, letterSpacing: '0.2em', color: C.goldSoft }}>
          {flip < 90 ? 'ENGLISH' : 'العربية'}
        </div>
      </div>
      <Chip at={20} style={{ left: 70, top: 1340 }}>ERP system</Chip>
      <Chip at={28} dark style={{ left: 70, top: 1450 }}>Client portal</Chip>
      <Chip at={44} style={{ left: 70, top: 1560 }}>Arabic & English</Chip>
    </AbsoluteFill>
  );
};

/* ─────────────────────── 01 · web apps: GamesHub + Pharmacy ─────────────────────── */
const More: React.FC = () => {
  const f = useCurrentFrame(); // 0 = T.more (90 frames)
  const wipe = tw(f, [0, 16], [0, 1], EASE_IO);
  const s1 = kf(f, [[10, 0], [86, 1.4]], Easing.inOut(Easing.quad));
  const s2 = kf(f, [[10, 1.4], [86, 0]], Easing.inOut(Easing.quad));
  const out = tw(f, [80, 90], [0, 1], EASE_IN);
  return (
    <AbsoluteFill style={{ clipPath: `polygon(0 0, ${wipe * 140}% 0, ${wipe * 140 - 40}% 100%, 0 100%)`, opacity: 1 - out, transform: `scale(${1 + out * 0.2})` }}>
      <AbsoluteFill style={{ background: 'linear-gradient(115deg, rgba(42,18,80,0.75) 0%, rgba(6,6,10,0.92) 50%, rgba(11,59,68,0.75) 100%)' }} />
      <Headline word="that scale." start={2} sub="GamesHub · Ahmed Gamal Pharmacy" />
      <div style={{ position: 'absolute', left: 90, top: 760, transform: `rotate(-6deg) translateY(${(1 - wipe) * 300}px)` }}>
        <Phone src="sites/gameshub-mobile.webp" width={360} scroll={s1} />
        <div style={{ marginTop: 22, fontFamily: SERIF, fontSize: 52, color: C.cream }}>GamesHub</div>
        <Eyebrow color="#c084fc" style={{ fontSize: 20 }}>Gaming marketplace</Eyebrow>
      </div>
      <div style={{ position: 'absolute', right: 90, top: 840, transform: `rotate(6deg) translateY(${(1 - wipe) * -300}px)` }}>
        <Phone src="sites/pharmacy-mobile.webp" width={360} scroll={s2} />
        <div style={{ marginTop: 22, fontFamily: SERIF, fontSize: 52, color: C.cream, textAlign: 'right' }}>Pharmacy</div>
        <Eyebrow color="#2dd4bf" style={{ fontSize: 20, textAlign: 'right' }}>Store + POS</Eyebrow>
      </div>
    </AbsoluteFill>
  );
};

/* ───────────────────────────── the wall of live products ───────────────────────────── */
const WALL = ['mayfair', 'qst', 'gameshub', 'pharmacy'];
const Wall: React.FC = () => {
  const f = useCurrentFrame(); // 0 = T.wall (60 frames)
  const o = tw(f, [0, 10], [0, 1]) * tw(f, [56, 62], [1, 0]);
  const drift = f * 9;
  return (
    <AbsoluteFill style={{ opacity: o }}>
      <AbsoluteFill style={{ transform: `rotate(-14deg) scale(1.5)`, transformOrigin: '50% 50%' }}>
        {[0, 1, 2, 3].map((col) => (
          <div key={col} style={{ position: 'absolute', left: -180 + col * 420, top: -900 + ((col % 2 ? -drift : drift) % 640), display: 'flex', flexDirection: 'column', gap: 30 }}>
            {Array.from({ length: 8 }, (_, k) => {
              const id = WALL[(col + k) % 4];
              return (
                <div key={k} style={{ width: 390, height: 250, borderRadius: 14, overflow: 'hidden', boxShadow: '0 20px 50px rgba(0,0,0,0.6)', opacity: 0.85 }}>
                  <Img src={img(`sites/${id}-desktop.webp`)} style={{ width: 390, display: 'block' }} />
                </div>
              );
            })}
          </div>
        ))}
      </AbsoluteFill>
      <AbsoluteFill style={{ background: 'radial-gradient(55% 32% at 50% 50%, rgba(6,6,10,0.94), rgba(6,6,10,0.4) 100%)' }} />
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
        <div style={{ fontFamily: SERIF, fontSize: 300, lineHeight: 0.9, ...GOLD_TEXT, transform: `scale(${tw(f, [0, 16], [1.4, 1], EASE)})` }}>{Math.round(tw(f, [2, 20], [0, 4]))}</div>
        <div style={{ fontFamily: SERIF, fontSize: 96, color: C.cream, lineHeight: 1 }}>live products.</div>
        <div style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: 60, color: C.goldSoft, marginTop: 14 }}>Real clients, running today.</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ─────────────────────────────── 02 · tutorial handover ─────────────────────────────── */
const Handover: React.FC = () => {
  const f = useCurrentFrame(); // 0 = T.tutorial (60 frames)
  const inn = tw(f, [0, 14], [0, 1], Easing.out(Easing.back(1.2)));
  const out = tw(f, [52, 60], [0, 1], EASE_IN);
  return (
    <AbsoluteFill style={{ opacity: 1 - out, transform: `translateY(${-out * 200}px)` }}>
      <AbsoluteFill style={{ background: 'radial-gradient(80% 50% at 50% 55%, rgba(30,26,40,0.6), rgba(6,6,10,0.92) 70%)' }} />
      <div style={{ position: 'absolute', left: 90, right: 90, top: 230 }}>
        <Chapter n="02" label="Handover" start={0} />
        <div style={{ height: 30 }} />
        <Lines
          start={2}
          stagger={5}
          lines={[
            <span key="a" style={{ fontFamily: SERIF, fontSize: 104, lineHeight: 1, color: C.cream }}>Every project ships</span>,
            <span key="b" style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: 104, lineHeight: 1.05, color: C.goldSoft }}>with a tutorial.</span>,
          ]}
        />
      </div>
      <div style={{ position: 'absolute', left: 60, right: 60, top: 760, transform: `scale(${0.6 + inn * 0.4}) rotateX(${(1 - inn) * 20}deg)`, opacity: inn }}>
        <div style={{ borderRadius: 22, overflow: 'hidden', boxShadow: '0 60px 120px -30px rgba(0,0,0,0.9), 0 0 0 2px rgba(245,242,237,0.14)' }}>
          <OffthreadVideo src={img('films/tutorial.mp4')} startFrom={150} muted style={{ width: '100%', display: 'block' }} />
        </div>
      </div>
      <Chip at={14} style={{ left: 90, top: 1400 }}>Step-by-step guides</Chip>
      <Chip at={22} dark style={{ left: 90, top: 1510 }}>Arabic & English</Chip>
    </AbsoluteFill>
  );
};

/* ─────────────────────────────────── 03 · brand ─────────────────────────────────── */
const Guides: React.FC<{ p: number }> = ({ p }) => (
  <svg viewBox="0 0 1080 1080" style={{ position: 'absolute', inset: 0, width: 1080, height: 1080, overflow: 'visible' }}>
    {[
      ['c', 540, 540, 360],
      ['c', 540, 540, 222],
      ['l', 60, 540, 1020, 540],
      ['l', 540, 60, 540, 1020],
      ['l', 160, 160, 920, 920],
      ['l', 920, 160, 160, 920],
    ].map((g, i) => {
      const t = Math.max(0, Math.min(1, p * 1.6 - i * 0.08));
      const common = { fill: 'none', stroke: 'rgba(201,169,110,0.35)', strokeWidth: 1.6, pathLength: 1, strokeDasharray: '1', strokeDashoffset: 1 - t } as const;
      return g[0] === 'c' ? <circle key={i} cx={g[1] as number} cy={g[2] as number} r={g[3] as number} {...common} /> : <line key={i} x1={g[1] as number} y1={g[2] as number} x2={g[3] as number} y2={g[4] as number} {...common} />;
    })}
  </svg>
);

const BOARDS = ['brand/mf-identity.webp', 'brand/vice-identity.webp', 'brand/rk-identity.webp'];
const Brand: React.FC = () => {
  const f = useCurrentFrame(); // 0 = T.brand (90 frames)
  const markOut = tw(f, [34, 46], [0, 1], EASE_IO);
  const out = tw(f, [84, 90], [0, 1], EASE_IN);
  return (
    <AbsoluteFill style={{ transform: `translateX(${-out * W}px)`, filter: `blur(${out * 16}px)` }}>
      <AbsoluteFill style={{ background: 'radial-gradient(80% 50% at 50% 45%, rgba(20,18,28,0.6), rgba(6,6,10,0.88) 70%)' }} />
      <div style={{ position: 'absolute', left: 90, top: 230 }}>
        <Chapter n="03" label="Brand & product design" start={0} />
        <div style={{ height: 30 }} />
        <Lines
          start={2}
          stagger={5}
          lines={[
            <span key="a" style={{ fontFamily: SERIF, fontSize: 108, lineHeight: 1, color: C.cream }}>Plus the brand</span>,
            <span key="b" style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: 108, lineHeight: 1.05, color: C.goldSoft }}>around it.</span>,
          ]}
        />
      </div>
      <div style={{ position: 'absolute', left: 0, top: 560, width: 1080, height: 1080, opacity: 1 - markOut, transform: `scale(${1 - markOut * 0.3})` }}>
        <Guides p={tw(f, [0, 30], [0, 1], EASE_IO)} />
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Mark height={460} draw={tw(f, [2, 32], [0, 1], Easing.inOut(Easing.cubic))} shine={tw(f, [26, 44], [0, 1], EASE_IO)} />
        </div>
      </div>
      {/* identity boards fan in like cards */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 720, height: 1000, perspective: 2200 }}>
        {BOARDS.map((src, i) => {
          const p = tw(f, [40 + i * 8, 64 + i * 8], [0, 1], EASE);
          const rot = (i - 1) * 7;
          return (
            <div
              key={src}
              style={{
                position: 'absolute',
                left: 110 + (i - 1) * 40,
                top: i * 250,
                width: 860,
                borderRadius: 26,
                overflow: 'hidden',
                opacity: p,
                transform: `translate(${(1 - p) * (i % 2 ? 900 : -900)}px, 0) rotateZ(${rot}deg) rotateY(${(1 - p) * 30}deg)`,
                boxShadow: '0 60px 120px -30px rgba(0,0,0,0.85)',
                zIndex: i,
              }}
            >
              <Img src={img(src)} style={{ width: '100%', display: 'block' }} />
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/* ─────────────────────────────────── 04 · films ─────────────────────────────────── */
const Films: React.FC = () => {
  const f = useCurrentFrame(); // 0 = T.films (90 frames + portal overlap)
  const inn = tw(f, [0, 12], [1, 0], Easing.out(Easing.cubic));
  const center = tw(f, [4, 26], [0, 1], Easing.out(Easing.back(1.2)));
  const side = tw(f, [14, 34], [0, 1], EASE);
  const suck = tw(f, [64, 90], [0, 1], EASE_IN);
  return (
    <AbsoluteFill style={{ transform: `translateX(${inn * W}px) scale(${1 - suck * 0.95}) rotate(${suck * 40}deg)`, filter: `blur(${inn * 16 + suck * 8}px)`, opacity: 1 - suck }}>
      <AbsoluteFill style={{ background: 'radial-gradient(70% 45% at 50% 55%, rgba(91,58,140,0.55), rgba(6,6,10,0.92) 70%)' }} />
      <div style={{ position: 'absolute', left: 90, top: 230 }}>
        <Chapter n="04" label="Promotional films" start={2} />
        <div style={{ height: 30 }} />
        <Lines
          start={4}
          stagger={5}
          lines={[
            <span key="a" style={{ fontFamily: SERIF, fontSize: 108, lineHeight: 1, color: C.cream }}>And the films</span>,
            <span key="b" style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: 108, lineHeight: 1.05, color: C.goldSoft }}>that launch it.</span>,
          ]}
        />
      </div>
      {/* side phones */}
      <div style={{ position: 'absolute', left: 40, top: 820, transform: `translateX(${(1 - side) * -500}px) rotate(-8deg) scale(0.78)`, transformOrigin: '0 0', opacity: side }}>
        <Phone src="" width={340} scroll={0}>
          <OffthreadVideo src={img('films/mayfair-launch.mp4')} startFrom={95} muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        </Phone>
      </div>
      <div style={{ position: 'absolute', right: 40, top: 820, transform: `translateX(${(1 - side) * 500}px) rotate(8deg) scale(0.78)`, transformOrigin: '100% 0', opacity: side }}>
        <Phone src="" width={340} scroll={0}>
          <OffthreadVideo src={img('films/qst-ad.mp4')} startFrom={250} muted style={{ height: '100%', position: 'absolute', left: '-60%' }} />
        </Phone>
      </div>
      {/* hero: Vice City Vibes */}
      <div style={{ position: 'absolute', left: (W - 404) / 2, top: 700, transform: `translateY(${(1 - center) * 900}px)`, zIndex: 2 }}>
        <div style={{ position: 'absolute', inset: -60, borderRadius: 120, background: 'radial-gradient(circle, rgba(255,95,210,0.45), transparent 65%)', filter: 'blur(20px)' }} />
        <Phone src="" width={380} scroll={0}>
          <OffthreadVideo src={img('films/vice.mp4')} startFrom={60} muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        </Phone>
        <div style={{ marginTop: 26, textAlign: 'center', opacity: tw(f, [24, 36], [0, 1]) }}>
          <div style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: 64, color: '#fff', textShadow: '0 0 24px #ff5fd2, 0 0 48px #ff5fd2' }}>Vice City Vibes</div>
          <Eyebrow color={C.goldSoft} style={{ fontSize: 18, marginTop: 8 }}>Designed &amp; filmed by me</Eyebrow>
        </div>
      </div>
      <Streaks start={60} dur={30} count={90} inward seed="suck" />
    </AbsoluteFill>
  );
};

const PortalRing: React.FC = () => {
  const f = useCurrentFrame();
  const s = interpolate(f, [0, 18, 30, 44], [0, 1.6, 2.4, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE_IO });
  const o = interpolate(f, [0, 10, 34, 44], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
      <div style={{ width: 240, height: 240, borderRadius: '50%', border: '5px solid rgba(255,246,224,0.95)', boxShadow: '0 0 80px 20px rgba(230,210,168,0.7), inset 0 0 60px rgba(230,210,168,0.5)', transform: `scale(${s})`, opacity: o }} />
    </AbsoluteFill>
  );
};

/* ─────────────────────────────────── outro ─────────────────────────────────── */
export const Outro: React.FC = () => {
  const f = useCurrentFrame(); // 0 = T.portal (150 frames)
  const cta = tw(f, [50, 66], [0, 1], Easing.out(Easing.back(1.8)));
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 360, display: 'flex', justifyContent: 'center', transform: `scale(${tw(f, [4, 30], [0.5, 1], Easing.out(Easing.back(1.4)))})`, opacity: tw(f, [4, 16], [0, 1]) }}>
        <Eclipse size={380} draw={tw(f, [8, 38], [0.3, 1], EASE_IO)} shine={tw(f, [44, 84], [0, 1], EASE_IO)} />
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 820, textAlign: 'center' }}>
        <Lines
          start={14}
          stagger={6}
          style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}
          lines={[
            <span key="a" style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: 130, lineHeight: 0.95, ...GOLD_TEXT }}>Ramy&apos;s</span>,
            <span key="b" style={{ fontFamily: SERIF, fontWeight: 300, fontSize: 176, letterSpacing: '0.04em', lineHeight: 0.95, color: C.cream }}>UNIVERSE</span>,
          ]}
        />
        <div style={{ height: 28 }} />
        <div style={{ opacity: tw(f, [34, 48], [0, 1]), fontFamily: SERIF, fontStyle: 'italic', fontSize: 54, color: `${C.cream}ee` }}>Your web app, built end to end.</div>
        <div style={{ height: 46 }} />
        <div style={{ opacity: cta, transform: `scale(${0.6 + cta * 0.4})` }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 18,
              padding: '32px 66px',
              borderRadius: 999,
              background: 'linear-gradient(115deg,#c9a96e,#f3e4bf 50%,#c9a96e)',
              backgroundSize: '200% 100%',
              backgroundPosition: `${100 - tw(f, [60, 120], [0, 100])}% 0`,
              color: C.void,
              fontFamily: WIDE,
              fontWeight: 600,
              fontSize: 34,
              letterSpacing: '0.2em',
              textTransform: 'uppercase',
              boxShadow: '0 30px 80px -20px rgba(201,169,110,0.7)',
            }}
          >
            Enter the universe <span style={{ fontSize: 40 }}>→</span>
          </div>
          <div style={{ marginTop: 34, fontFamily: SANS, fontWeight: 500, fontSize: 38, color: C.cream }}>ramykhairy.vercel.app</div>
          <Eyebrow color={`${C.cream}99`} style={{ marginTop: 22, fontSize: 22 }}>Link in bio</Eyebrow>
        </div>
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 1640, textAlign: 'center', opacity: tw(f, [72, 88], [0, 1]) }}>
        <Eyebrow color={C.gold} style={{ fontSize: 21, letterSpacing: '0.28em' }}>Web apps · ERP · Brand · Films · Tutorials</Eyebrow>
      </div>
    </AbsoluteFill>
  );
};

/* ─────────────────────────────────── the film ─────────────────────────────────── */
export const Launch: React.FC = () => (
  <AbsoluteFill style={{ background: C.void }}>
    <AbsoluteFill style={{ background: 'radial-gradient(60% 45% at 50% 42%, rgba(201,169,110,0.08) 0%, transparent 60%), radial-gradient(40% 40% at 78% 70%, rgba(88,96,190,0.1) 0%, transparent 70%), #06060a' }} />
    <Universe />

    <Sequence from={T.hook} durationInFrames={62}><Hook /></Sequence>
    <Sequence from={T.bang} durationInFrames={T.web - T.bang + 2}><Bang /></Sequence>
    <Sequence from={T.web} durationInFrames={T.qst - T.web + 2}><Mayfair /></Sequence>
    <Sequence from={T.qst - 2} durationInFrames={T.more - T.qst + 4}><Qst /></Sequence>
    <Sequence from={T.more} durationInFrames={T.wall - T.more + 2}><More /></Sequence>
    <Sequence from={T.wall} durationInFrames={T.tutorial - T.wall + 2}><Wall /></Sequence>
    <Sequence from={T.tutorial} durationInFrames={T.brand - T.tutorial + 2}><Handover /></Sequence>
    <Sequence from={T.brand} durationInFrames={T.films - T.brand + 4}><Brand /></Sequence>
    <Sequence from={T.films - 2} durationInFrames={T.portal - T.films + 4}><Films /></Sequence>
    <Sequence from={T.portal - 30} durationInFrames={50}><PortalRing /></Sequence>
    <Sequence from={T.portal}><Outro /></Sequence>

    {/* transitions */}
    <Sequence from={T.bang - 6} durationInFrames={30}><Flash at={6} len={20} /></Sequence>
    <Sequence from={T.web - 4} durationInFrames={36}><LightLeak at={0} dur={30} /></Sequence>
    <Sequence from={T.qst - 6} durationInFrames={30}><LightLeak at={0} dur={24} tint="150,190,255" /></Sequence>
    <Sequence from={T.wall - 6} durationInFrames={30}><Flash at={6} len={12} max={0.6} /></Sequence>
    <Sequence from={T.tutorial - 6} durationInFrames={30}><LightLeak at={0} dur={24} /></Sequence>
    <Sequence from={T.films - 6} durationInFrames={36}><LightLeak at={0} dur={28} tint="255,120,210" /></Sequence>
    <Sequence from={T.portal - 6} durationInFrames={30}><Flash at={6} len={18} /></Sequence>
    <Grain />
  </AbsoluteFill>
);
