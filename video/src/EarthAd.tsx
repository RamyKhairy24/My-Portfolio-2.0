import React from 'react';
import { AbsoluteFill, Easing, Img, Sequence, interpolate, random, useCurrentFrame } from 'remotion';
import z6 from '../public/earth/z6.json';
import z8 from '../public/earth/z8.json';
import z10 from '../public/earth/z10.json';
import z12 from '../public/earth/z12.json';
import z14 from '../public/earth/z14.json';
import { Earth, EarthView, project } from './Earth';
import { Galaxy } from './Galaxy';
import { Eclipse, Outro } from './Launch';
import { C, EASE, EASE_IN, EASE_IO, Eyebrow, Flash, Grain, H, LightLeak, Lines, SANS, SERIF, Streaks, W, WIDE, img, tw } from './kit';

/* "From Alexandria" — cinematic Earth-zoom launch ad, 30 s vertical.
   Imagery: NASA Blue Marble & city lights (public domain), Solar System Scope clouds (CC BY 4.0),
   Sentinel-2 cloudless 2016 by EOX (CC BY 4.0) — credited on screen. */

export const E = { open: 0, rise: 90, dive: 270, city: 420, reach: 540, warp: 720, outro: 790, end: 900 };
export const EARTH_DURATION = E.end;

const ALEX = { lat: 31.2001, lon: 29.9187 };
const SUN: [number, number, number] = (() => {
  // late-afternoon sun from the south-west of Egypt, so the Delta is lit and the terminator sweeps across Asia
  const lat = 8 * (Math.PI / 180);
  const lon = 5 * (Math.PI / 180);
  return [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)];
})();
const LEVELS = [z6, z8, z10, z12, z14];
const COS = Math.cos(ALEX.lat * (Math.PI / 180));
const HFOV_K = 0.407; // ground width ≈ 0.407 × altitude for this lens
/** Map zoom level that shows the same ground width as the globe at this altitude. */
const zoomFor = (altKm: number) => Math.log2((1080 * 156.543 * COS) / (HFOV_K * altKm));

const lerpLog = (f: number, keys: [number, number][], ease = EASE_IO) =>
  Math.exp(interpolate(f, keys.map((k) => k[0]), keys.map((k) => Math.log(k[1])), { easing: ease, extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));
const kf = (f: number, keys: [number, number][], ease = EASE_IO) =>
  interpolate(f, keys.map((k) => k[0]), keys.map((k) => k[1]), { easing: ease, extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

/** The single camera that drives globe, map and overlays. */
function cameraAt(f: number) {
  const alt = lerpLog(f, [
    [E.rise, 38000],
    [E.dive - 10, 21000],
    [E.dive + 60, 6000],
    [E.dive + 110, 600],
    [E.city, 90],
    [E.city + 60, 24],
    [E.reach, 14],
    [E.reach + 20, 60],
    [E.reach + 60, 11500],
    [E.warp, 12500],
    [E.warp + 60, 420000],
  ]);
  const lon = kf(f, [
    [E.rise, -55],
    [E.dive, 18],
    [E.dive + 70, ALEX.lon],
    [E.reach + 20, ALEX.lon],
    [E.reach + 70, 24],
    [E.warp + 60, 28],
  ]);
  const lat = kf(f, [
    [E.rise, 22],
    [E.dive, 27],
    [E.dive + 70, ALEX.lat],
    [E.reach + 20, ALEX.lat],
    [E.reach + 70, 37],
  ]);
  return { lat, lon, alt };
}

/* ───────────────────────────── starfield ───────────────────────────── */
const STARS = Array.from({ length: 420 }, (_, i) => ({ x: random(`sx${i}`) * W, y: random(`sy${i}`) * H, r: 0.6 + random(`sr${i}`) ** 3 * 2.4, o: 0.25 + random(`so${i}`) * 0.75 }));
const Starfield: React.FC<{ drift: number; opacity: number }> = ({ drift, opacity }) => (
  <svg width={W} height={H} style={{ position: 'absolute', inset: 0, opacity }}>
    {STARS.map((s, i) => (
      <circle key={i} cx={(s.x + drift * (0.3 + s.r * 0.3)) % W} cy={s.y} r={s.r} fill="#fff" opacity={s.o * (0.6 + 0.4 * Math.sin(drift * 0.05 + i))} />
    ))}
  </svg>
);

/* ───────────────────────────── the satellite map ───────────────────────────── */
const mercY = (lat: number) => {
  const s = Math.sin(lat * (Math.PI / 180));
  return 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI);
};
/** Screen offset (px, before tilt) of a lat/lon from Alexandria at zoom Z. */
const offsetAt = (Z: number, lat: number, lon: number) => {
  const n = 256 * 2 ** Z;
  return { x: ((lon - ALEX.lon) / 360) * n, y: (mercY(lat) - mercY(ALEX.lat)) * n };
};

const LABELS = [
  { t: 'Mediterranean Sea', lat: 34.2, lon: 25.5, z: [5.6, 8.4], serif: true },
  { t: 'EGYPT', lat: 27.2, lon: 29.6, z: [5.6, 8.2] },
  { t: 'Nile Delta', lat: 30.6, lon: 31.0, z: [7.6, 10.4], serif: true },
  { t: 'Cairo', lat: 30.04, lon: 31.24, z: [7.8, 10.2], dot: true },
  { t: 'Lake Mariout', lat: 31.12, lon: 29.86, z: [11.4, 13.4], serif: true },
];

const SatMap: React.FC<{ Z: number; tilt: number; bearing: number; opacity: number }> = ({ Z, tilt, bearing, opacity }) => (
  <AbsoluteFill style={{ opacity, perspective: 1600, overflow: 'hidden' }}>
    <AbsoluteFill style={{ transform: `rotateX(${tilt}deg) rotateZ(${bearing}deg) scale(${1 + tilt / 60})`, transformOrigin: '50% 58%' }}>
      {LEVELS.map((L) => {
        const s = 2 ** (Z - L.z);
        const o = L.z === 6 ? 1 : Math.max(0, Math.min(1, (Z - (L.z - 0.62)) / 0.32));
        if (o <= 0 || s < 0.05) return null;
        return (
          <Img
            key={L.z}
            src={img(`earth/z${L.z}.jpg`)}
            style={{
              position: 'absolute',
              left: W / 2 - L.cx * s,
              top: H * 0.58 - L.cy * s,
              width: L.width * s,
              height: L.height * s,
              opacity: o,
              maxWidth: 'none',
            }}
          />
        );
      })}
      {LABELS.map((l) => {
        const vis = Math.min(tw(Z, [l.z[0], l.z[0] + 0.5], [0, 1]), tw(Z, [l.z[1] - 0.5, l.z[1]], [1, 0]));
        if (vis <= 0) return null;
        const o = offsetAt(Z, l.lat, l.lon);
        return (
          <div key={l.t} style={{ position: 'absolute', left: W / 2 + o.x, top: H * 0.58 + o.y, transform: 'translate(-50%,-50%)', opacity: vis, textAlign: 'center', whiteSpace: 'nowrap' }}>
            {l.dot && <div style={{ width: 12, height: 12, borderRadius: 99, background: '#fff', margin: '0 auto 10px', boxShadow: '0 0 12px #fff' }} />}
            <span
              style={{
                fontFamily: l.serif ? SERIF : WIDE,
                fontStyle: l.serif ? 'italic' : 'normal',
                fontSize: l.serif ? 46 : 34,
                letterSpacing: l.serif ? 0 : '0.5em',
                fontWeight: l.serif ? 400 : 600,
                color: 'rgba(255,255,255,0.88)',
                textShadow: '0 2px 14px rgba(0,0,0,0.8)',
              }}
            >
              {l.t}
            </span>
          </div>
        );
      })}
    </AbsoluteFill>
    {/* haze towards the horizon when tilted */}
    <AbsoluteFill style={{ background: `linear-gradient(180deg, rgba(150,185,230,${tilt / 70}) 0%, rgba(120,160,215,${tilt / 160}) 22%, transparent 48%)` }} />
  </AbsoluteFill>
);

/* ───────────────────────────── flying through clouds ───────────────────────────── */
const CloudPass: React.FC<{ at: number; dur: number; seed: string; reverse?: boolean }> = ({ at, dur, seed, reverse }) => {
  const f = useCurrentFrame();
  if (f < at - 2 || f > at + dur + 2) return null;
  const p = tw(f, [at, at + dur], [0, 1], Easing.inOut(Easing.quad));
  const o = Math.sin(p * Math.PI) ** 0.8;
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {[0, 1, 2].map((k) => {
        const s = reverse ? 3.6 - p * 2.6 + k * 0.4 : 1 + p * 2.8 + k * 0.5;
        return (
          <Img
            key={k}
            src={img('earth/clouds.jpg')}
            style={{
              position: 'absolute',
              left: '50%',
              top: '50%',
              width: 2200,
              maxWidth: 'none',
              transform: `translate(-${42 + random(`${seed}${k}`) * 16}%, -${40 + random(`${seed}y${k}`) * 20}%) scale(${s}) rotate(${(random(`${seed}r${k}`) - 0.5) * 60}deg)`,
              mixBlendMode: 'screen',
              opacity: o * (0.95 - k * 0.2),
              filter: `blur(${4 + k * 6}px) brightness(1.25)`,
            }}
          />
        );
      })}
      <AbsoluteFill style={{ background: '#e8eef6', opacity: o * 0.45 }} />
    </AbsoluteFill>
  );
};

/* ───────────────────────────── HUD ───────────────────────────── */
const fmt = (n: number) => Math.round(n).toLocaleString('en-US');
const Hud: React.FC<{ alt: number; lat: number; lon: number; lock: number; bearing: number }> = ({ alt, lat, lon, lock, bearing }) => {
  const f = useCurrentFrame();
  const scramble = (v: number, k: string) => (lock >= 1 ? v.toFixed(4) : (v + (random(`${k}${Math.floor(f / 2)}`) - 0.5) * 40 * (1 - lock)).toFixed(4));
  return (
    <>
      <div style={{ position: 'absolute', left: 70, top: 210, fontFamily: 'ui-monospace, Consolas, monospace', fontSize: 24, lineHeight: 1.6, color: 'rgba(245,242,237,0.85)' }}>
        <div style={{ color: C.gold, fontFamily: WIDE, fontWeight: 600, letterSpacing: '0.3em', fontSize: 18, marginBottom: 10 }}>● LIVE · ORBITAL VIEW</div>
        <div>ALT&nbsp;&nbsp;{fmt(alt)} km</div>
        <div>LAT&nbsp;&nbsp;{scramble(lat, 'la')}° N</div>
        <div>LON&nbsp;&nbsp;{scramble(lon, 'lo')}° E</div>
      </div>
      {/* compass */}
      <div style={{ position: 'absolute', right: 80, top: 214, width: 90, height: 90, borderRadius: 99, border: '2px solid rgba(245,242,237,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `rotate(${bearing}deg)` }}>
        <div style={{ position: 'absolute', top: 6, fontFamily: WIDE, fontWeight: 600, fontSize: 18, color: C.gold }}>N</div>
        <div style={{ width: 4, height: 34, background: `linear-gradient(${C.gold} 50%, rgba(245,242,237,0.6) 50%)`, borderRadius: 4 }} />
      </div>
    </>
  );
};

const Crosshair: React.FC<{ o: number; y: number }> = ({ o, y }) => (
  <div style={{ position: 'absolute', left: W / 2 - 60, top: y - 60, width: 120, height: 120, opacity: o }}>
    {[0, 90, 180, 270].map((r) => (
      <div key={r} style={{ position: 'absolute', left: 54, top: 0, width: 12, height: 26, borderTop: `3px solid ${C.gold}`, transform: `rotate(${r}deg)`, transformOrigin: '6px 60px' }} />
    ))}
    <div style={{ position: 'absolute', left: 56, top: 56, width: 8, height: 8, borderRadius: 9, background: C.gold }} />
  </div>
);

/* ───────────────────────────── arcs from Alexandria ───────────────────────────── */
const DESTS = [
  { name: 'Mayfair Straps', place: 'London', lat: 51.507, lon: -0.128, shot: 'sites/mayfair-desktop.webp', at: E.reach + 70, side: -1 },
  { name: 'QST · ERP', place: 'Doha, Qatar', lat: 25.2854, lon: 51.531, shot: 'sites/qst-desktop.webp', at: E.reach + 84, side: 1 },
  { name: 'GamesHub', place: 'Cairo', lat: 30.05, lon: 31.24, shot: 'sites/gameshub-desktop.webp', at: E.reach + 96, side: 1 },
];
function slerp(a: number[], b: number[], t: number) {
  const d = Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
  if (d < 1e-6) return a;
  const s = Math.sin(d);
  const k0 = Math.sin((1 - t) * d) / s;
  const k1 = Math.sin(t * d) / s;
  return [a[0] * k0 + b[0] * k1, a[1] * k0 + b[1] * k1, a[2] * k0 + b[2] * k1];
}
const toLL = (v: number[]) => ({ lat: (Math.asin(v[1]) * 180) / Math.PI, lon: (Math.atan2(v[0], v[2]) * 180) / Math.PI });
const ll = (lat: number, lon: number) => [Math.cos((lat * Math.PI) / 180) * Math.sin((lon * Math.PI) / 180), Math.sin((lat * Math.PI) / 180), Math.cos((lat * Math.PI) / 180) * Math.cos((lon * Math.PI) / 180)];

const Arcs: React.FC<{ view: EarthView; opacity: number }> = ({ view, opacity }) => {
  const f = useCurrentFrame();
  const a = ll(ALEX.lat, ALEX.lon);
  const home = project(view, ALEX.lat, ALEX.lon);
  return (
    <AbsoluteFill style={{ opacity }}>
      <svg width={W} height={H} style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <linearGradient id="arcg" x1="0" x2="1">
            <stop offset="0" stopColor="#fff4da" />
            <stop offset="1" stopColor="#c9a96e" />
          </linearGradient>
          <filter id="glow">
            <feGaussianBlur stdDeviation="5" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        {DESTS.map((d) => {
          const p = tw(f, [d.at, d.at + 26], [0, 1], EASE_IO);
          if (p <= 0) return null;
          const b = ll(d.lat, d.lon);
          const dist = Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
          const pts: string[] = [];
          const N = 48;
          for (let i = 0; i <= N * p; i++) {
            const t = i / N;
            const g = toLL(slerp(a, b, t));
            const s = project(view, g.lat, g.lon, Math.sin(Math.PI * t) * dist * 0.18);
            if (s) pts.push(`${s.x.toFixed(1)},${s.y.toFixed(1)}`);
          }
          return <polyline key={d.name} points={pts.join(' ')} fill="none" stroke="url(#arcg)" strokeWidth={4} strokeLinecap="round" filter="url(#glow)" />;
        })}
      </svg>
      {home && (
        <div style={{ position: 'absolute', left: home.x - 14, top: home.y - 14, width: 28, height: 28, borderRadius: 99, background: C.gold, boxShadow: `0 0 0 ${8 + Math.sin(f / 5) * 4}px rgba(201,169,110,0.35), 0 0 40px ${C.gold}` }} />
      )}
      {DESTS.map((d) => {
        const s = project(view, d.lat, d.lon);
        const pop = tw(f, [d.at + 22, d.at + 36], [0, 1], Easing.out(Easing.back(1.8)));
        if (!s || pop <= 0) return null;
        // London: card to the right of the point; Cairo cards fan out left and right below the city
        const rawX = d.place === 'London' ? s.x + 40 : s.x - 370;
        const cardX = Math.max(30, Math.min(W - 370, rawX));
        const cardY = d.place === 'London' ? s.y - 60 : d.name === 'GamesHub' ? s.y + 60 : s.y - 340;
        return (
          <React.Fragment key={d.name}>
            <div style={{ position: 'absolute', left: s.x - 10, top: s.y - 10, width: 20, height: 20, borderRadius: 99, background: '#fff', boxShadow: `0 0 24px ${C.goldSoft}`, transform: `scale(${pop})` }} />
            <div
              style={{
                position: 'absolute',
                left: cardX,
                top: cardY,
                width: 340,
                borderRadius: 20,
                overflow: 'hidden',
                background: 'rgba(8,8,14,0.85)',
                border: '1.5px solid rgba(201,169,110,0.45)',
                boxShadow: '0 30px 60px -20px rgba(0,0,0,0.8)',
                opacity: pop,
                transform: `scale(${0.7 + pop * 0.3})`,
                transformOrigin: rawX < s.x ? '100% 0%' : '0% 0%',
              }}
            >
              <div style={{ height: 150, overflow: 'hidden' }}>
                <Img src={img(d.shot)} style={{ width: 340, display: 'block' }} />
              </div>
              <div style={{ padding: '14px 18px' }}>
                <div style={{ fontFamily: SERIF, fontSize: 34, color: C.cream, lineHeight: 1.1 }}>{d.name}</div>
                <div style={{ fontFamily: WIDE, fontWeight: 600, fontSize: 15, letterSpacing: '0.25em', color: C.gold, marginTop: 6 }}>{d.place.toUpperCase()}</div>
              </div>
            </div>
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
};

/* ───────────────────────────── the pin on Alexandria ───────────────────────────── */
const Pin: React.FC<{ y: number }> = ({ y }) => {
  const f = useCurrentFrame(); // 0 = E.city + 30
  const drop = tw(f, [0, 16], [0, 1], Easing.out(Easing.bounce));
  const ring = tw(f, [14, 50], [0, 1], EASE);
  const beam = tw(f, [10, 40], [0, 1], EASE) * tw(f, [80, 110], [1, 0]);
  const card = tw(f, [26, 44], [0, 1], Easing.out(Easing.back(1.5)));
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', left: W / 2 - 3, top: y - 900 * beam, width: 6, height: 900 * beam, background: 'linear-gradient(180deg, transparent, rgba(255,240,205,0.9))', filter: 'blur(1px)', opacity: beam }} />
      {[0, 1].map((k) => (
        <div key={k} style={{ position: 'absolute', left: W / 2 - 80, top: y - 32, width: 160, height: 64, borderRadius: '50%', border: `3px solid rgba(230,210,168,${(1 - ring) * 0.9})`, transform: `scale(${0.3 + ring * (2.2 + k)})` }} />
      ))}
      <svg width="90" height="120" viewBox="0 0 90 120" style={{ position: 'absolute', left: W / 2 - 45, top: y - 118 - (1 - drop) * 500, filter: 'drop-shadow(0 12px 16px rgba(0,0,0,0.6))' }}>
        <defs>
          <linearGradient id="pg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff4da" />
            <stop offset="0.5" stopColor="#c9a96e" />
            <stop offset="1" stopColor="#8a6a35" />
          </linearGradient>
        </defs>
        <path d="M45 118 C 45 118 6 70 6 42 A 39 39 0 1 1 84 42 C 84 70 45 118 45 118 Z" fill="url(#pg)" />
        <circle cx="45" cy="42" r="16" fill="#07070b" />
      </svg>
      <div style={{ position: 'absolute', left: 80, right: 80, top: y + 90, opacity: card, transform: `translateY(${(1 - card) * 40}px)` }}>
        <div style={{ margin: '0 auto', width: 'fit-content', padding: '26px 40px', borderRadius: 26, background: 'rgba(7,7,11,0.82)', border: '1.5px solid rgba(201,169,110,0.5)', backdropFilter: 'blur(8px)', textAlign: 'center', boxShadow: '0 40px 80px -20px rgba(0,0,0,0.8)' }}>
          <div style={{ fontFamily: SERIF, fontSize: 76, color: C.cream, lineHeight: 1 }}>Alexandria, Egypt</div>
          <div style={{ fontFamily: 'ui-monospace, Consolas, monospace', fontSize: 24, color: C.goldSoft, marginTop: 12 }}>31.2001° N · 29.9187° E</div>
          <Eyebrow color={C.gold} style={{ fontSize: 17, marginTop: 14 }}>Home of Ramy&apos;s Universe</Eyebrow>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ───────────────────────────── the film ───────────────────────────── */
export const EarthAd: React.FC = () => {
  const f = useCurrentFrame();
  const cam = cameraAt(f);
  const spin = 0;
  const view: EarthView = { lat: cam.lat, lon: cam.lon, alt: cam.alt, spin };
  const Z = zoomFor(cam.alt);
  // globe ⇄ map crossfade around 5,000–6,500 km
  const mapO = tw(Math.log(cam.alt), [Math.log(4600), Math.log(6800)], [1, 0], Easing.linear);
  const globeO = (f >= E.rise - 30 ? tw(f, [E.rise - 30, E.rise + 10], [0, 1]) : 0) * (1 - mapO) * tw(f, [E.warp + 30, E.warp + 64], [1, 0]);
  const tilt = kf(f, [
    [E.city - 10, 0],
    [E.city + 70, 46],
    [E.reach, 46],
    [E.reach + 24, 0],
  ]);
  const bearing = kf(f, [
    [E.city - 10, 0],
    [E.reach, -14],
    [E.reach + 24, 0],
  ]);
  const lock = tw(f, [E.dive + 40, E.dive + 90], [0, 1]);
  const hudO = tw(f, [E.rise + 40, E.rise + 60], [0, 1]) * tw(f, [E.reach + 30, E.reach + 50], [1, 0]);
  const galaxyO = tw(f, [E.warp + 30, E.warp + 80], [0, 1]);
  const credit = f > E.rise && f < E.warp + 40;

  return (
    <AbsoluteFill style={{ background: '#020206' }}>
      <Starfield drift={f * 0.6} opacity={tw(f, [0, 40], [0, 1]) * (1 - mapO) * (1 - galaxyO * 0.6)} />
      {galaxyO > 0 && (
        <AbsoluteFill style={{ opacity: galaxyO }}>
          <Galaxy t={f / 30} expand={tw(f, [E.warp + 30, E.warp + 80], [0, 1], Easing.out(Easing.exp))} alpha={1} dist={kf(f, [[E.warp + 30, 16], [E.end, 9.5]])} height={4.6} orbit={(f / 30) * 0.12} lens={[0, kf(f, [[E.warp + 30, 0], [E.outro + 30, 0.27]])]} />
        </AbsoluteFill>
      )}
      {globeO > 0 && (
        <AbsoluteFill style={{ opacity: globeO }}>
          <Earth view={view} sun={SUN} cloudShift={f * 0.00004} />
        </AbsoluteFill>
      )}
      {mapO > 0 && <SatMap Z={Z} tilt={tilt} bearing={bearing} opacity={mapO} />}

      {/* sunrise flare over the limb */}
      <AbsoluteFill style={{ pointerEvents: 'none', mixBlendMode: 'screen', opacity: tw(f, [E.rise - 10, E.rise + 6], [0, 1]) * tw(f, [E.rise + 40, E.rise + 110], [1, 0]) }}>
        <div style={{ position: 'absolute', left: 140, top: 520, width: 520, height: 520, borderRadius: 999, background: 'radial-gradient(circle, rgba(255,250,235,1) 0%, rgba(255,214,150,0.6) 18%, transparent 60%)' }} />
        <div style={{ position: 'absolute', left: -400, top: 770, width: 1900, height: 14, background: 'linear-gradient(90deg, transparent, rgba(255,230,190,0.9), transparent)', filter: 'blur(3px)' }} />
        {[0.35, 0.55, 0.8].map((k, i) => (
          <div key={i} style={{ position: 'absolute', left: 400 + (540 - 400) * k * 2.2, top: 780 + (960 - 780) * k * 2.2, width: 60 + i * 40, height: 60 + i * 40, borderRadius: 999, border: '2px solid rgba(160,200,255,0.35)', background: 'rgba(120,170,255,0.08)' }} />
        ))}
      </AbsoluteFill>

      <Sequence from={E.dive + 40} durationInFrames={44}><CloudPass at={0} dur={40} seed="in" /></Sequence>
      <Sequence from={E.reach + 34} durationInFrames={40}><CloudPass at={0} dur={36} seed="out" reverse /></Sequence>

      {f > E.dive && f < E.city + 30 && <Crosshair o={tw(f, [E.dive, E.dive + 20], [0, 1]) * tw(f, [E.city + 10, E.city + 30], [1, 0])} y={H * 0.58} />}
      {hudO > 0 && (
        <AbsoluteFill style={{ opacity: hudO }}>
          <Hud alt={cam.alt} lat={cam.lat} lon={cam.lon} lock={lock} bearing={bearing} />
        </AbsoluteFill>
      )}
      <Sequence from={E.city + 30} durationInFrames={E.reach - E.city - 6}><Pin y={H * 0.58} /></Sequence>
      {f > E.reach + 50 && f < E.warp + 40 && <Arcs view={view} opacity={tw(f, [E.reach + 50, E.reach + 66], [0, 1]) * tw(f, [E.warp + 6, E.warp + 30], [1, 0])} />}

      {/* words */}
      <Sequence from={0} durationInFrames={E.rise + 20}>
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', opacity: tw(f, [E.rise - 4, E.rise + 14], [1, 0]) }}>
          <Lines
            start={10}
            stagger={18}
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}
            lines={[
              <span key="a" style={{ fontFamily: SERIF, fontSize: 128, lineHeight: 1, color: C.cream }}>Every universe</span>,
              <span key="b" style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: 128, lineHeight: 1.1, color: C.goldSoft }}>has a center.</span>,
            ]}
          />
        </AbsoluteFill>
      </Sequence>
      <Sequence from={E.rise + 96} durationInFrames={E.dive - E.rise - 70}>
        <AbsoluteFill style={{ justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 300 }}>
          <Lines
            start={0}
            exitAt={E.dive - E.rise - 70 - 18}
            lines={[<span key="a" style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: 120, color: C.cream, textShadow: '0 4px 30px rgba(0,0,0,0.8)' }}>Ours is here.</span>]}
          />
        </AbsoluteFill>
      </Sequence>
      <Sequence from={E.reach + 70} durationInFrames={E.warp - E.reach - 50}>
        <AbsoluteFill style={{ alignItems: 'center', paddingTop: 1480 }}>
          <Lines
            start={0}
            stagger={8}
            exitAt={E.warp - E.reach - 50 - 22}
            style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}
            lines={[
              <span key="a" style={{ fontFamily: SERIF, fontSize: 92, lineHeight: 1, color: C.cream, textShadow: '0 4px 30px rgba(0,0,0,0.9)' }}>Built in Alexandria.</span>,
              <span key="b" style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: 80, lineHeight: 1.15, color: C.goldSoft, textShadow: '0 4px 30px rgba(0,0,0,0.9)' }}>Live from London to Doha.</span>,
            ]}
          />
        </AbsoluteFill>
      </Sequence>
      <Sequence from={E.warp + 24} durationInFrames={E.outro - E.warp}>
        <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
          <Lines start={4} exitAt={E.outro - E.warp - 26} lines={[<span key="a" style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: 84, color: C.cream }}>…to your universe.</span>]} />
        </AbsoluteFill>
      </Sequence>

      <Sequence from={E.warp}><Streaks start={0} dur={50} count={110} seed="warp" /></Sequence>
      <Sequence from={E.outro}><Outro /></Sequence>

      {/* transitions */}
      <Sequence from={E.rise - 6} durationInFrames={30}><Flash at={6} len={24} max={0.5} color="#fff3dc" /></Sequence>
      <Sequence from={E.city + 26} durationInFrames={30}><Flash at={6} len={14} max={0.35} /></Sequence>
      <Sequence from={E.outro - 8} durationInFrames={40}><LightLeak at={0} dur={34} /></Sequence>

      {credit && (
        <div style={{ position: 'absolute', left: 40, right: 40, bottom: 34, textAlign: 'center', fontFamily: SANS, fontSize: 15, color: 'rgba(245,242,237,0.55)', textShadow: '0 1px 6px rgba(0,0,0,0.9)' }}>
          {mapO > 0.5
            ? 'Imagery: Sentinel-2 cloudless (s2maps.eu) by EOX IT Services GmbH, contains modified Copernicus Sentinel data 2016, CC BY 4.0'
            : 'Earth imagery: NASA Visible Earth · Clouds: Solar System Scope, CC BY 4.0'}
        </div>
      )}
      <Grain opacity={0.08} />
    </AbsoluteFill>
  );
};

// keep tree-shaking honest for helpers used only in some builds
export { Eclipse, EASE, H, Easing };
