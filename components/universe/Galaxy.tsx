'use client';

import { useEffect, useRef } from 'react';

/* ─────────────────────────────────────────────────────────────
   A dependency-free WebGL galaxy.
   - spiral disc with differential rotation (inner stars orbit faster)
   - a shell of twinkling background stars
   - mouse parallax + scroll-driven camera flight through the disc
   ───────────────────────────────────────────────────────────── */

const VERT = `
attribute vec3 aPos;
attribute vec3 aColor;
attribute float aSize;
attribute float aSeed;
attribute float aKind;            // 0 = disc star, 1 = background star
uniform mat4 uProj;
uniform mat4 uView;
uniform float uTime;
uniform float uPixelRatio;
uniform float uScroll;
uniform vec2 uLens;
varying vec3 vColor;
varying float vAlpha;

void main() {
  vec3 p = aPos;
  if (aKind < 0.5) {
    // differential rotation around Y
    float r = length(p.xz);
    float ang = uTime * (0.055 / (r * 0.6 + 0.25));
    float c = cos(ang), s = sin(ang);
    p.xz = mat2(c, -s, s, c) * p.xz;
  }
  vec4 mv = uView * vec4(p, 1.0);
  gl_Position = uProj * mv;
  gl_Position.xy += uLens * gl_Position.w;   // lens shift: slide the galaxy around the screen

  float twinkle = aKind > 0.5 ? 0.55 + 0.45 * sin(uTime * (0.6 + aSeed * 2.2) + aSeed * 40.0) : 1.0;
  float size = aSize * uPixelRatio * (aKind > 0.5 ? 1.0 : (14.0 / -mv.z));
  gl_PointSize = clamp(size, 0.0, 48.0);
  vColor = aColor;
  vAlpha = twinkle * (aKind > 0.5 ? 0.9 : 1.0 - uScroll * 0.74);   // uScroll here = dimming amount
}
`;

const FRAG = `
precision mediump float;
varying vec3 vColor;
varying float vAlpha;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  if (d > 0.5) discard;
  float core = smoothstep(0.5, 0.0, d);
  float glow = pow(core, 2.6);
  float a = glow * vAlpha;
  gl_FragColor = vec4(vColor * a, a);
}
`;

/* tiny mat4 helpers (column-major) */
function perspective(fovy: number, aspect: number, near: number, far: number) {
  const f = 1 / Math.tan(fovy / 2);
  const nf = 1 / (near - far);
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
}
function lookAt(eye: number[], target: number[], up: number[]) {
  const z = norm([eye[0] - target[0], eye[1] - target[1], eye[2] - target[2]]);
  const x = norm(cross(up, z));
  const y = cross(z, x);
  return new Float32Array([
    x[0], y[0], z[0], 0,
    x[1], y[1], z[1], 0,
    x[2], y[2], z[2], 0,
    -dot(x, eye), -dot(y, eye), -dot(z, eye), 1,
  ]);
}
const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (v: number[]) => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};

/* deterministic PRNG so the galaxy looks the same on every visit */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildGalaxy(discCount: number, bgCount: number) {
  const rand = mulberry32(24);
  const gauss = () => (rand() + rand() + rand() - 1.5) / 1.5;
  const total = discCount + bgCount;
  const pos = new Float32Array(total * 3);
  const col = new Float32Array(total * 3);
  const size = new Float32Array(total);
  const seed = new Float32Array(total);
  const kind = new Float32Array(total);

  const ARMS = 3;
  const SPIN = 4.2;
  const RADIUS = 6;
  const inner = [1.0, 0.86, 0.62]; // warm gold core
  const mid = [0.96, 0.93, 0.88]; // cream
  const outer = [0.48, 0.52, 0.86]; // cool violet-blue rim

  for (let i = 0; i < discCount; i++) {
    const r = Math.pow(rand(), 1.6) * RADIUS;
    const arm = ((i % ARMS) / ARMS) * Math.PI * 2;
    const spin = r * (SPIN / RADIUS) * Math.PI * 0.9;
    const scatter = 0.18 + r * 0.09;
    const a = arm + spin;
    pos[i * 3] = Math.cos(a) * r + gauss() * scatter * 1.6;
    pos[i * 3 + 1] = gauss() * (0.22 * Math.exp(-r * 0.35) + 0.04);
    pos[i * 3 + 2] = Math.sin(a) * r + gauss() * scatter * 1.6;

    const t = r / RADIUS;
    const c = t < 0.35 ? lerp3(inner, mid, t / 0.35) : lerp3(mid, outer, (t - 0.35) / 0.65);
    const bright = 0.55 + rand() * 0.6;
    col[i * 3] = c[0] * bright;
    col[i * 3 + 1] = c[1] * bright;
    col[i * 3 + 2] = c[2] * bright;
    size[i] = (rand() < 0.04 ? 2.6 : 1) * (0.6 + rand() * 1.4) * (t < 0.08 ? 1.8 : 1);
    seed[i] = rand();
    kind[i] = 0;
  }
  for (let j = 0; j < bgCount; j++) {
    const i = discCount + j;
    const u = rand() * 2 - 1;
    const th = rand() * Math.PI * 2;
    const R = 26 + rand() * 30;
    const s = Math.sqrt(1 - u * u);
    pos[i * 3] = Math.cos(th) * s * R;
    pos[i * 3 + 1] = u * R;
    pos[i * 3 + 2] = Math.sin(th) * s * R;
    const warm = rand();
    const c = warm > 0.85 ? [1, 0.88, 0.7] : warm < 0.15 ? [0.7, 0.78, 1] : [0.95, 0.95, 0.97];
    const b = 0.5 + rand() * 0.5;
    col[i * 3] = c[0] * b;
    col[i * 3 + 1] = c[1] * b;
    col[i * 3 + 2] = c[2] * b;
    size[i] = 1 + rand() * (rand() > 0.97 ? 4 : 1.8);
    seed[i] = rand();
    kind[i] = 1;
  }
  return { pos, col, size, seed, kind, total };
}

/* Where the galaxy core sits on screen (NDC offsets).
   During the hero it sits behind the monogram; within one screen of scrolling it
   slides to the edge and dims, then wanders between the edges for the rest of the page. */
const PAGE_LENS: [number, number, number][] = [
  // [progress after the hero, x, y]
  [0, 1.0, -0.62],
  [0.4, 0.95, -0.72],
  [0.55, -1.0, -0.62],
  [0.85, -0.95, -0.72],
  [1, 0.78, 0.55],
];
const smooth = (t: number) => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};
function lensAt(heroT: number, pageT: number, small: boolean): [number, number] {
  const k = small ? 0.9 : 1;
  if (heroT < 1) {
    const e = smooth(heroT);
    return [PAGE_LENS[0][1] * e * k, 0.36 + (PAGE_LENS[0][2] - 0.36) * e];
  }
  let i = 0;
  while (i < PAGE_LENS.length - 2 && pageT > PAGE_LENS[i + 1][0]) i++;
  const [s0, x0, y0] = PAGE_LENS[i];
  const [s1, x1, y1] = PAGE_LENS[i + 1];
  const e = smooth((pageT - s0) / (s1 - s0));
  return [(x0 + (x1 - x0) * e) * k, y0 + (y1 - y0) * e];
}

const lerp3 = (a: number[], b: number[], t: number) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export function Galaxy() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl', { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
    if (!gl) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const small = window.innerWidth < 768;
    // Scale the particle budget to the device so low-end phones stay smooth.
    const cores = navigator.hardwareConcurrency || 4;
    const lowEnd = cores <= 4 || (navigator as Navigator & { deviceMemory?: number }).deviceMemory! <= 4;
    const disc = small ? (lowEnd ? 5000 : 8000) : lowEnd ? 12000 : 20000;
    const { pos, col, size, seed, kind, total } = buildGalaxy(disc, small ? 700 : 1600);

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    const attr = (name: string, data: Float32Array, n: number) => {
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, name);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 0, 0);
    };
    attr('aPos', pos, 3);
    attr('aColor', col, 3);
    attr('aSize', size, 1);
    attr('aSeed', seed, 1);
    attr('aKind', kind, 1);

    const uProj = gl.getUniformLocation(prog, 'uProj');
    const uView = gl.getUniformLocation(prog, 'uView');
    const uTime = gl.getUniformLocation(prog, 'uTime');
    const uPR = gl.getUniformLocation(prog, 'uPixelRatio');
    const uScroll = gl.getUniformLocation(prog, 'uScroll');
    const uLens = gl.getUniformLocation(prog, 'uLens');

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);

    let w = 0, h = 0, dpr = 1;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniformMatrix4fv(uProj, false, perspective((55 * Math.PI) / 180, w / h, 0.1, 200));
      gl.uniform1f(uPR, dpr);
    };
    resize();
    window.addEventListener('resize', resize);

    // pointer parallax (eased)
    let mx = 0, my = 0, tx = 0, ty = 0;
    const onMove = (e: PointerEvent) => {
      tx = (e.clientX / w) * 2 - 1;
      ty = (e.clientY / h) * 2 - 1;
    };
    window.addEventListener('pointermove', onMove, { passive: true });

    let scrollEased = 0;
    let raf = 0;
    let running = true;
    const start = performance.now();

    const frame = (now: number) => {
      const t = reduced ? 8 : (now - start) / 1000;
      mx += (tx - mx) * 0.04;
      my += (ty - my) * 0.04;
      const max = Math.max(1, document.documentElement.scrollHeight - h);
      const target = Math.min(1, window.scrollY / max);
      scrollEased += (target - scrollEased) * 0.06;
      const s = scrollEased;

      // Camera: starts high above the disc, dives in and swings around as you scroll.
      const orbit = s * Math.PI * 1.1 + mx * 0.25 + t * 0.01;
      const dist = 11.5 - s * 3 + (small ? 3 : 0);
      const height = 5.2 - s * 2.6 - my * 0.8;
      const eye = [Math.sin(orbit) * dist, height, Math.cos(orbit) * dist];
      const target3 = [s * 1.5, -0.2 - s * 0.3, 0];
      gl.uniformMatrix4fv(uView, false, lookAt(eye, target3, [0.08 * mx, 1, 0]));
      gl.uniform1f(uTime, t);
      // hero progress in screens, then progress through the rest of the page
      const y = window.scrollY;
      const heroT = y / (h * 0.9);
      const pageT = Math.min(1, Math.max(0, (y - h * 0.9) / Math.max(1, max - h * 0.9)));
      const dim = smooth(heroT) - smooth((pageT - 0.9) / 0.1) * 0.4;
      gl.uniform1f(uScroll, dim);
      const [lx, ly] = lensAt(heroT, pageT, small);
      gl.uniform2f(uLens, lx, ly);

      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.POINTS, 0, total);
      if (running && !reduced) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    const onVisibility = () => {
      if (document.hidden) {
        running = false;
        cancelAnimationFrame(raf);
      } else if (!running) {
        running = true;
        raf = requestAnimationFrame(frame);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    // reduced motion still follows scroll, one frame at a time
    const onScroll = () => reduced && requestAnimationFrame(frame);
    window.addEventListener('scroll', onScroll, { passive: true });

    canvas.style.opacity = '1';

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVisibility);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, []);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0">
      {/* nebula wash behind the particles */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(60% 45% at 50% 42%, rgba(201,169,110,0.10) 0%, transparent 60%), radial-gradient(40% 40% at 78% 70%, rgba(88,96,190,0.10) 0%, transparent 70%), radial-gradient(35% 35% at 15% 25%, rgba(140,80,160,0.07) 0%, transparent 70%), #06060a',
        }}
      />
      <canvas ref={ref} className="absolute inset-0 h-full w-full opacity-0 transition-opacity duration-[2500ms]" />
      {/* vignette */}
      <div className="absolute inset-0" style={{ background: 'radial-gradient(120% 90% at 50% 40%, transparent 55%, rgba(0,0,0,0.75) 100%)' }} />
    </div>
  );
}
