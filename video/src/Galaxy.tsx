import React, { useLayoutEffect, useRef } from 'react';
import { H, W } from './kit';

/* The portfolio's WebGL galaxy, made deterministic: everything is a function of the props,
   so each frame renders identically on any render worker (GPU via ANGLE → Direct3D). */

const VERT = `
attribute vec3 aPos;
attribute vec3 aColor;
attribute float aSize;
attribute float aSeed;
attribute float aKind;
uniform mat4 uProj;
uniform mat4 uView;
uniform float uTime;
uniform float uExpand;   // 0 = everything in the core, 1 = full galaxy (big bang)
uniform float uSuck;     // 0..1 pulled into the centre (portal)
uniform float uAlpha;
uniform vec2 uLens;
varying vec3 vColor;
varying float vAlpha;

void main() {
  vec3 p = aPos;
  if (aKind < 0.5) {
    float r = length(p.xz);
    float spin = uTime * (0.055 / (r * 0.6 + 0.25)) + uSuck * 6.0 / (r + 0.4);
    float c = cos(spin), s = sin(spin);
    p.xz = mat2(c, -s, s, c) * p.xz;
    // big bang: particles fly out from the core with a little overshoot per star
    float e = clamp(uExpand * (1.0 + aSeed * 0.35), 0.0, 1.25);
    p *= e;
    p *= (1.0 - uSuck * 0.97);
  } else {
    p *= mix(0.15, 1.0, clamp(uExpand * 1.4, 0.0, 1.0));
  }
  vec4 mv = uView * vec4(p, 1.0);
  gl_Position = uProj * mv;
  gl_Position.xy += uLens * gl_Position.w;
  float tw = aKind > 0.5 ? 0.55 + 0.45 * sin(uTime * (0.8 + aSeed * 2.4) + aSeed * 40.0) : 1.0;
  float size = aSize * (aKind > 0.5 ? 1.6 : (26.0 / -mv.z));
  gl_PointSize = clamp(size, 0.0, 64.0);
  vColor = aColor * (1.0 + uSuck * 0.8);
  vAlpha = tw * uAlpha;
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
  float glow = pow(smoothstep(0.5, 0.0, d), 2.4);
  float a = glow * vAlpha;
  gl_FragColor = vec4(vColor * a, a);
}
`;

function perspective(fovy: number, aspect: number, near: number, far: number) {
  const f = 1 / Math.tan(fovy / 2);
  const nf = 1 / (near - far);
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
}
const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (v: number[]) => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
function lookAt(eye: number[], target: number[], up: number[]) {
  const z = norm([eye[0] - target[0], eye[1] - target[1], eye[2] - target[2]]);
  const x = norm(cross(up, z));
  const y = cross(z, x);
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1]);
}
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const lerp3 = (a: number[], b: number[], t: number) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

function build(disc: number, bg: number) {
  const rand = mulberry32(24);
  const gauss = () => (rand() + rand() + rand() - 1.5) / 1.5;
  const total = disc + bg;
  const pos = new Float32Array(total * 3), col = new Float32Array(total * 3);
  const size = new Float32Array(total), seed = new Float32Array(total), kind = new Float32Array(total);
  const ARMS = 3, SPIN = 4.2, R = 6;
  const inner = [1.0, 0.86, 0.62], mid = [0.96, 0.93, 0.88], outer = [0.5, 0.54, 0.9];
  for (let i = 0; i < disc; i++) {
    const r = Math.pow(rand(), 1.6) * R;
    const a = ((i % ARMS) / ARMS) * Math.PI * 2 + r * (SPIN / R) * Math.PI * 0.9;
    const sc = 0.18 + r * 0.09;
    pos[i * 3] = Math.cos(a) * r + gauss() * sc * 1.6;
    pos[i * 3 + 1] = gauss() * (0.22 * Math.exp(-r * 0.35) + 0.04);
    pos[i * 3 + 2] = Math.sin(a) * r + gauss() * sc * 1.6;
    const t = r / R;
    const c = t < 0.35 ? lerp3(inner, mid, t / 0.35) : lerp3(mid, outer, (t - 0.35) / 0.65);
    const br = 0.55 + rand() * 0.6;
    col.set([c[0] * br, c[1] * br, c[2] * br], i * 3);
    size[i] = (rand() < 0.04 ? 2.6 : 1) * (0.6 + rand() * 1.4) * (t < 0.08 ? 1.8 : 1);
    seed[i] = rand();
  }
  for (let j = 0; j < bg; j++) {
    const i = disc + j;
    const u = rand() * 2 - 1, th = rand() * Math.PI * 2, Rr = 26 + rand() * 30, s = Math.sqrt(1 - u * u);
    pos.set([Math.cos(th) * s * Rr, u * Rr, Math.sin(th) * s * Rr], i * 3);
    const w = rand();
    const c = w > 0.85 ? [1, 0.88, 0.7] : w < 0.15 ? [0.7, 0.78, 1] : [0.95, 0.95, 0.97];
    const b = 0.5 + rand() * 0.5;
    col.set([c[0] * b, c[1] * b, c[2] * b], i * 3);
    size[i] = 1.4 + rand() * (rand() > 0.97 ? 5 : 2.4);
    seed[i] = rand();
    kind[i] = 1;
  }
  return { pos, col, size, seed, kind, total };
}

export type GalaxyProps = {
  t: number; // seconds of rotation
  expand?: number;
  suck?: number;
  alpha?: number;
  dist?: number;
  height?: number;
  orbit?: number;
  lens?: [number, number];
};

export const Galaxy: React.FC<GalaxyProps> = ({ t, expand = 1, suck = 0, alpha = 1, dist = 12, height = 5.2, orbit = 0, lens = [0, 0] }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const state = useRef<{ gl: WebGLRenderingContext; u: Record<string, WebGLUniformLocation | null>; total: number } | null>(null);

  useLayoutEffect(() => {
    const canvas = ref.current!;
    if (!state.current) {
      const gl = canvas.getContext('webgl', { preserveDrawingBuffer: true, premultipliedAlpha: true, antialias: true })!;
      const sh = (type: number, src: string) => {
        const s = gl.createShader(type)!;
        gl.shaderSource(s, src);
        gl.compileShader(s);
        return s;
      };
      const prog = gl.createProgram()!;
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(prog);
      gl.useProgram(prog);
      const g = build(30000, 2600);
      const attr = (name: string, data: Float32Array, n: number) => {
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(prog, name);
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 0, 0);
      };
      attr('aPos', g.pos, 3);
      attr('aColor', g.col, 3);
      attr('aSize', g.size, 1);
      attr('aSeed', g.seed, 1);
      attr('aKind', g.kind, 1);
      const u: Record<string, WebGLUniformLocation | null> = {};
      for (const n of ['uProj', 'uView', 'uTime', 'uExpand', 'uSuck', 'uAlpha', 'uLens']) u[n] = gl.getUniformLocation(prog, n);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.viewport(0, 0, W, H);
      gl.uniformMatrix4fv(u.uProj, false, perspective((60 * Math.PI) / 180, W / H, 0.1, 200));
      state.current = { gl, u, total: g.total };
    }
    const { gl, u, total } = state.current;
    const eye = [Math.sin(orbit) * dist, height, Math.cos(orbit) * dist];
    gl.uniformMatrix4fv(u.uView, false, lookAt(eye, [0, -0.2, 0], [0, 1, 0]));
    gl.uniform1f(u.uTime, t);
    gl.uniform1f(u.uExpand, expand);
    gl.uniform1f(u.uSuck, suck);
    gl.uniform1f(u.uAlpha, alpha);
    gl.uniform2f(u.uLens, lens[0], lens[1]);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.POINTS, 0, total);
    gl.finish();
  }, [t, expand, suck, alpha, dist, height, orbit, lens[0], lens[1]]);

  return <canvas ref={ref} width={W} height={H} style={{ position: 'absolute', inset: 0, width: W, height: H }} />;
};
