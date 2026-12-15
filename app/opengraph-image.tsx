import { ImageResponse } from 'next/og';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { content } from '@/lib/content';

export const alt = "Ramy's Universe | Ramy Khairy";
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/* deterministic star field */
function stars(n: number) {
  let s = 7;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  return Array.from({ length: n }, () => ({ x: r() * 1200, y: r() * 630, size: r() * 2.2 + 0.6, o: 0.2 + r() * 0.7 }));
}

export default async function Image() {
  const svg = (await readFile(path.join(process.cwd(), 'public/brand/rk-mark.svg'), 'utf8')).replace('fill="#000"', 'fill="#e6d2a8"');
  const src = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
  const { profile, projects } = content;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          position: 'relative',
          background: 'radial-gradient(ellipse 60% 70% at 70% 50%, #1a1610 0%, #06060a 70%)',
          fontFamily: 'serif',
        }}
      >
        {stars(140).map((st, i) => (
          <div
            key={i}
            style={{ position: 'absolute', left: st.x, top: st.y, width: st.size, height: st.size, borderRadius: 999, background: '#f5f2ed', opacity: st.o }}
          />
        ))}
        {/* orbit rings around the mark */}
        <div style={{ position: 'absolute', left: 690, top: 95, width: 440, height: 440, borderRadius: 999, border: '1px solid rgba(245,242,237,0.12)', display: 'flex' }} />
        <div style={{ position: 'absolute', left: 750, top: 155, width: 320, height: 320, borderRadius: 999, border: '1px dashed rgba(201,169,110,0.3)', display: 'flex' }} />
        <div style={{ position: 'absolute', left: 755, top: 160, width: 310, height: 310, borderRadius: 999, background: 'radial-gradient(circle, rgba(230,210,168,0.18), transparent 65%)', display: 'flex' }} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} width={176} height={185} style={{ position: 'absolute', left: 822, top: 222 }} alt="" />

        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 80px', width: 700 }}>
          <div style={{ display: 'flex', fontSize: 16, letterSpacing: 8, color: 'rgba(201,169,110,0.9)', textTransform: 'uppercase', fontFamily: 'sans-serif' }}>
            {profile.name} · Portfolio
          </div>
          <div style={{ display: 'flex', fontSize: 92, fontStyle: 'italic', color: '#e6d2a8', marginTop: 24, lineHeight: 1 }}>Ramy&apos;s</div>
          <div style={{ display: 'flex', fontSize: 112, color: '#f5f2ed', letterSpacing: 6, lineHeight: 1 }}>UNIVERSE</div>
          <div style={{ display: 'flex', fontSize: 22, color: 'rgba(245,242,237,0.6)', marginTop: 30, fontFamily: 'sans-serif' }}>
            {profile.title}
          </div>
          <div style={{ display: 'flex', fontSize: 15, color: 'rgba(245,242,237,0.35)', marginTop: 14, fontFamily: 'sans-serif', letterSpacing: 2 }}>
            {projects
              .filter((p) => p.featured)
              .slice(0, 3)
              .map((p) => p.title.split(' ')[0])
              .join('  ·  ')}
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
