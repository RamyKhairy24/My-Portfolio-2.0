import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { continueRender, delayRender } from 'remotion';
import { H, W, img } from './kit';

/* A WebGL Earth: NASA day + night-lights maps, a sun terminator, ocean glint, a cloud shell and an
   atmospheric rim. Deterministic per frame (all state comes from props). Shared camera maths are
   exported so overlays (pins, arcs) can be projected to the same screen positions. */

export const EARTH_KM = 6371;
export const FOV_Y = (40 * Math.PI) / 180;

export type EarthView = {
  lat: number; // camera sits above this point…
  lon: number;
  alt: number; // …at this altitude (km)
  spin?: number; // extra longitude rotation of the planet (deg), for slow turning
};

const deg = Math.PI / 180;
/** Unit vector for a lat/lon (deg) in world space: y up, lon 0 facing +z. */
export const llToVec = (lat: number, lon: number): [number, number, number] => [
  Math.cos(lat * deg) * Math.sin(lon * deg),
  Math.sin(lat * deg),
  Math.cos(lat * deg) * Math.cos(lon * deg),
];

function perspective(fovy: number, aspect: number, near: number, far: number) {
  const f = 1 / Math.tan(fovy / 2);
  const nf = 1 / (near - far);
  return [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0];
}
const sub = (a: number[], b: number[]) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (v: number[]) => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
function lookAt(eye: number[], target: number[], up: number[]) {
  const z = norm(sub(eye, target));
  const x = norm(cross(up, z));
  const y = cross(z, x);
  return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1];
}
const mul4 = (m: number[], v: number[]) => [
  m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12] * v[3],
  m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13] * v[3],
  m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14] * v[3],
  m[3] * v[0] + m[7] * v[1] + m[11] * v[2] + m[15] * v[3],
];

/** Camera for a view: above (lat, lon), looking at the planet centre, north up. Planet spin rotates the
 *  camera the other way, which is equivalent and keeps lat/lon maths simple. */
export function camera(v: EarthView) {
  const r = 1 + v.alt / EARTH_KM;
  const eye = llToVec(v.lat, v.lon - (v.spin ?? 0)).map((c) => c * r);
  const north = [0, 1, 0];
  const view = lookAt(eye, [0, 0, 0], Math.abs(v.lat) > 89 ? [0, 0, -1] : north);
  const proj = perspective(FOV_Y, W / H, Math.max(0.0005, (r - 1) * 0.5), 50);
  return { eye, view, proj };
}

/** Screen position (px) of a lat/lon at height h (earth radii) — null when behind the planet. */
export function project(v: EarthView, lat: number, lon: number, h = 0) {
  const { eye, view, proj } = camera(v);
  const p = llToVec(lat, lon - (v.spin ?? 0)).map((c) => c * (1 + h));
  // hidden if the point faces away from the camera (simple horizon test)
  const visible = dot(norm(p), norm(sub(eye, p))) > -0.05 || h > 0.02;
  const clip = mul4(proj, mul4(view, [p[0], p[1], p[2], 1]));
  if (clip[3] <= 0) return null;
  return { x: ((clip[0] / clip[3]) * 0.5 + 0.5) * W, y: (1 - ((clip[1] / clip[3]) * 0.5 + 0.5)) * H, visible };
}

const VERT = `
attribute vec3 aPos;
attribute vec2 aUv;
uniform mat4 uProj, uView;
uniform float uScale;
varying vec2 vUv;
varying vec3 vNormal, vWorld;
void main() {
  vec3 p = aPos * uScale;
  vUv = aUv;
  vNormal = normalize(aPos);
  vWorld = p;
  gl_Position = uProj * uView * vec4(p, 1.0);
}`;

const FRAG_EARTH = `
precision highp float;
uniform sampler2D uDay, uNight, uClouds;
uniform vec3 uSun, uEye;
uniform float uCloudShift, uAlpha;
varying vec2 vUv;
varying vec3 vNormal, vWorld;
void main() {
  vec3 n = normalize(vNormal);
  float l = dot(n, uSun);
  float day = smoothstep(-0.12, 0.18, l);
  vec3 dayc = texture2D(uDay, vUv).rgb;
  vec3 nightc = texture2D(uNight, vUv).rgb;
  float cloud = texture2D(uClouds, vec2(fract(vUv.x + uCloudShift), vUv.y)).r;
  // cloud shadows darken the ground a touch
  dayc *= 1.0 - 0.25 * texture2D(uClouds, vec2(fract(vUv.x + uCloudShift + 0.002), vUv.y + 0.002)).r;
  vec3 lit = dayc * (0.08 + 1.05 * max(l, 0.0));
  // ocean glint: water is the blue-dominant, dark part of the day map
  float water = smoothstep(0.02, 0.12, dayc.b - dayc.r) * (1.0 - smoothstep(0.35, 0.6, dayc.g));
  vec3 v = normalize(uEye - vWorld);
  vec3 h = normalize(uSun + v);
  lit += water * pow(max(dot(n, h), 0.0), 60.0) * vec3(1.0, 0.92, 0.75) * 0.9 * day;
  vec3 lights = pow(nightc, vec3(1.4)) * vec3(1.6, 1.25, 0.8) * (1.0 - day) * (1.0 - cloud * 0.8);
  vec3 col = mix(lights, lit, day);
  // clouds on top, lit by the sun
  col = mix(col, vec3(1.0) * (0.1 + 0.95 * max(l, 0.0)), cloud * 0.85 * smoothstep(-0.3, 0.2, l + 0.1));
  // atmospheric scattering towards the limb
  float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0);
  col += vec3(0.35, 0.6, 1.0) * rim * (0.25 + 0.75 * day) * 0.9;
  gl_FragColor = vec4(col * uAlpha, uAlpha);
}`;

const FRAG_ATMO = `
precision highp float;
uniform vec3 uSun, uEye;
uniform float uAlpha;
varying vec3 vNormal, vWorld;
void main() {
  vec3 n = normalize(vNormal);
  vec3 v = normalize(uEye - vWorld);
  float f = pow(1.0 - abs(dot(n, v)), 2.2);
  float lit = smoothstep(-0.4, 0.5, dot(n, uSun));
  vec3 c = mix(vec3(0.05, 0.12, 0.35), vec3(0.45, 0.7, 1.0), lit);
  float a = f * (0.25 + 0.75 * lit) * uAlpha;
  gl_FragColor = vec4(c * a, a);
}`;

function sphere(seg = 128) {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let y = 0; y <= seg; y++) {
    const v = y / seg;
    const lat = 90 - v * 180;
    for (let x = 0; x <= seg * 2; x++) {
      const u = x / (seg * 2);
      const lon = u * 360 - 180;
      pos.push(...llToVec(lat, lon));
      uv.push(u, v);
    }
  }
  const row = seg * 2 + 1;
  for (let y = 0; y < seg; y++)
    for (let x = 0; x < seg * 2; x++) {
      const a = y * row + x;
      idx.push(a, a + row, a + 1, a + 1, a + row, a + row + 1);
    }
  return { pos: new Float32Array(pos), uv: new Float32Array(uv), idx: new Uint32Array(idx) };
}

type GL = WebGLRenderingContext;
type Prog = { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };

export const Earth: React.FC<{ view: EarthView; sun: [number, number, number]; alpha?: number; cloudShift?: number }> = ({ view, sun, alpha = 1, cloudShift = 0 }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const st = useRef<{ gl: GL; earth: Prog; atmo: Prog; tex: WebGLTexture[]; count: number; buf: Record<string, WebGLBuffer> } | null>(null);
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender('earth textures'));

  useEffect(() => {
    const canvas = ref.current!;
    const gl = canvas.getContext('webgl', { preserveDrawingBuffer: true, antialias: true, premultipliedAlpha: true })!;
    gl.getExtension('OES_element_index_uint');
    const compile = (vs: string, fs: string): Prog => {
      const mk = (t: number, s: string) => {
        const sh = gl.createShader(t)!;
        gl.shaderSource(sh, s);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) || 'shader');
        return sh;
      };
      const p = gl.createProgram()!;
      gl.attachShader(p, mk(gl.VERTEX_SHADER, vs));
      gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs));
      gl.linkProgram(p);
      const u: Record<string, WebGLUniformLocation | null> = {};
      for (const n of ['uProj', 'uView', 'uScale', 'uDay', 'uNight', 'uClouds', 'uSun', 'uEye', 'uCloudShift', 'uAlpha']) u[n] = gl.getUniformLocation(p, n);
      return { p, u };
    };
    const earth = compile(VERT, FRAG_EARTH);
    const atmo = compile(VERT, FRAG_ATMO);
    const s = sphere(160);
    const mkBuf = (data: ArrayBufferView, target: number) => {
      const b = gl.createBuffer()!;
      gl.bindBuffer(target, b);
      gl.bufferData(target, data, gl.STATIC_DRAW);
      return b;
    };
    const buf = { pos: mkBuf(s.pos, gl.ARRAY_BUFFER), uv: mkBuf(s.uv, gl.ARRAY_BUFFER), idx: mkBuf(s.idx, gl.ELEMENT_ARRAY_BUFFER) };
    const load = (src: string) =>
      new Promise<WebGLTexture>((res, rej) => {
        const im = new Image();
        im.crossOrigin = 'anonymous';
        im.onload = () => {
          const t = gl.createTexture()!;
          gl.bindTexture(gl.TEXTURE_2D, t);
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          res(t);
        };
        im.onerror = rej;
        im.src = src;
      });
    Promise.all([load(img('earth/day.jpg')), load(img('earth/night.jpg')), load(img('earth/clouds.jpg'))]).then((tex) => {
      // the cloud map should wrap horizontally as it drifts
      gl.bindTexture(gl.TEXTURE_2D, tex[2]);
      st.current = { gl, earth, atmo, tex, count: s.idx.length, buf };
      setReady(true);
      continueRender(handle);
    });
  }, [handle]);

  useLayoutEffect(() => {
    if (!ready || !st.current) return;
    const { gl, earth, atmo, tex, count, buf } = st.current;
    const cam = camera(view);
    // the sun is fixed in the planet frame; rotate it with the spin so lighting turns with the globe
    const sp = -(view.spin ?? 0) * deg;
    const sunW = norm([sun[0] * Math.cos(sp) + sun[2] * Math.sin(sp), sun[1], -sun[0] * Math.sin(sp) + sun[2] * Math.cos(sp)]);
    gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const bind = (p: Prog, scale: number) => {
      gl.useProgram(p.p);
      const aPos = gl.getAttribLocation(p.p, 'aPos');
      gl.bindBuffer(gl.ARRAY_BUFFER, buf.pos);
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);
      const aUv = gl.getAttribLocation(p.p, 'aUv');
      if (aUv >= 0) {
        gl.bindBuffer(gl.ARRAY_BUFFER, buf.uv);
        gl.enableVertexAttribArray(aUv);
        gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 0, 0);
      }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buf.idx);
      gl.uniformMatrix4fv(p.u.uProj, false, cam.proj);
      gl.uniformMatrix4fv(p.u.uView, false, cam.view);
      gl.uniform1f(p.u.uScale, scale);
      gl.uniform3f(p.u.uSun, sunW[0], sunW[1], sunW[2]);
      gl.uniform3f(p.u.uEye, cam.eye[0], cam.eye[1], cam.eye[2]);
      gl.uniform1f(p.u.uAlpha, alpha);
    };
    // atmosphere shell (behind), drawn with front faces culled
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.FRONT);
    bind(atmo, 1.035);
    gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0);
    // the planet
    gl.cullFace(gl.BACK);
    bind(earth, 1);
    tex.forEach((t, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, t);
    });
    gl.uniform1i(earth.u.uDay, 0);
    gl.uniform1i(earth.u.uNight, 1);
    gl.uniform1i(earth.u.uClouds, 2);
    gl.uniform1f(earth.u.uCloudShift, cloudShift);
    gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0);
    gl.finish();
  });

  return <canvas ref={ref} width={W} height={H} style={{ position: 'absolute', inset: 0, width: W, height: H }} />;
};
