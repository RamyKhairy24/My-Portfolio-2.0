/**
 * Ramy's Universe — launch film renderer.
 *
 *   node render.mjs                     # full film → ~/Downloads/Ramys-Universe-Launch.mp4
 *   node render.mjs --stills 30,90,240  # preview frames → out/stills
 *
 * Frames render in Chromium on the GPU (ANGLE → Direct3D 11), then encode on the NVIDIA GPU with NVENC.
 * The soundtrack comes from audio/score.py (run it first: python audio/score.py out/audio).
 */
import { bundle } from '@remotion/bundler';
import { getCompositions, renderFrames, renderStill } from '@remotion/renderer';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const args = process.argv.slice(2);
const OUT = path.resolve('out');
const FINAL = path.join(os.homedir(), 'Downloads');
const chromiumOptions = { gl: 'angle', enableMultiProcessOnLinux: true };
const concurrency = Math.max(2, Math.min(8, os.cpus().length - 2));

console.log('Bundling…');
const serveUrl = await bundle({ entryPoint: path.resolve('src/index.ts') });
const ID = (args.find((a) => a.startsWith('--id=')) ?? '--id=launch').slice(5);
const [composition] = (await getCompositions(serveUrl, { chromiumOptions })).filter((c) => c.id === ID);

if (args[0] === '--stills') {
  mkdirSync(path.join(OUT, 'stills'), { recursive: true });
  for (const frame of (args.find((a) => /^[\d,]+$/.test(a)) || '30').split(',').map(Number)) {
    const output = path.join(OUT, 'stills', `${ID}-f${String(frame).padStart(3, '0')}.jpg`);
    await renderStill({ composition, serveUrl, output, frame, imageFormat: 'jpeg', jpegQuality: 85, chromiumOptions, scale: 0.5 });
    console.log('still', output);
  }
  process.exit(0);
}

const t0 = Date.now();
const frameDir = path.join(OUT, '_frames', ID);
rmSync(frameDir, { recursive: true, force: true });
mkdirSync(frameDir, { recursive: true });
await renderFrames({
  composition,
  serveUrl,
  outputDir: frameDir,
  imageFormat: 'jpeg',
  jpegQuality: 95,
  concurrency,
  chromiumOptions,
  onStart: () => process.stdout.write(`▶ rendering ${composition.durationInFrames} frames on the GPU `),
  onFrameUpdate: (done) => done % 60 === 0 && process.stdout.write('.'),
});

const first = readdirSync(frameDir).find((f) => f.endsWith('.jpeg'));
const m = first.match(/^(.*?)(\d+)\.jpeg$/);
const pattern = path.join(frameDir, `${m[1]}%0${m[2].length}d.jpeg`);
const audio = path.join(OUT, 'audio', `${ID}.wav`);
mkdirSync(FINAL, { recursive: true });
const output = ID === 'launch' ? path.join(FINAL, 'Ramys-Universe-Launch.mp4') : ID === 'earth' ? path.join(FINAL, 'Ramys-Universe-From-Alexandria.mp4') : path.join(OUT, `${ID}.mp4`);
const ff = spawnSync(
  'ffmpeg',
  [
    '-y', '-hide_banner', '-loglevel', 'error',
    '-framerate', String(composition.fps), '-start_number', String(Number(m[2])), '-i', pattern,
    ...(existsSync(audio) ? ['-i', audio] : ['-f', 'lavfi', '-i', 'anullsrc=channel_layout=stereo:sample_rate=48000']),
    '-map', '0:v', '-map', '1:a', '-shortest',
    '-c:v', 'h264_nvenc', '-preset', 'p7', '-tune', 'hq', '-profile:v', 'high',
    '-rc', 'vbr', '-cq', '17', '-b:v', '18M', '-maxrate', '28M', '-bufsize', '40M',
    '-spatial-aq', '1', '-temporal-aq', '1', '-bf', '3',
    '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-c:a', 'aac', '-b:a', '256k', '-ar', '48000',
    '-movflags', '+faststart',
    output,
  ],
  { stdio: 'inherit' },
);
if (ff.status !== 0) throw new Error('ffmpeg failed');
rmSync(frameDir, { recursive: true, force: true });
console.log(`\n✓ ${output}  ${(statSync(output).size / 1e6).toFixed(1)} MB in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
