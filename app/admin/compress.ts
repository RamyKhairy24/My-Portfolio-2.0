'use client';

/* ─────────────────────────────────────────────────────────────
   Browser-side compression for admin uploads, so you can drop in
   phone photos or full-size videos and still stay under the 4 MB
   upload limit. Nothing leaves the browser until it's compressed.
   ───────────────────────────────────────────────────────────── */

export const UPLOAD_LIMIT = 4 * 1024 * 1024;
const VIDEO_TARGET = 3.7 * 1024 * 1024; // headroom under the limit

export type Progress = (label: string, pct?: number) => void;

const rename = (name: string, ext: string) => `${name.replace(/\.[^.]+$/, '') || 'file'}.${ext}`;

/** Resizes to at most `maxSide` px and re-encodes as WebP. */
export async function compressImage(file: File, maxSide = 2400, onProgress?: Progress): Promise<File> {
  if (!/^image\/(png|jpeg|webp|avif)$/.test(file.type)) return file;
  onProgress?.('Optimising image…');
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();

  // Step the quality down until it fits comfortably.
  for (const q of [0.86, 0.78, 0.68, 0.55]) {
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/webp', q));
    if (!blob) break;
    if (blob.size < UPLOAD_LIMIT * 0.9 || q === 0.55) {
      // keep the original if it was already smaller and small enough
      if (file.size <= blob.size && file.size < UPLOAD_LIMIT) return file;
      return new File([blob], rename(file.name, 'webp'), { type: 'image/webp' });
    }
  }
  return file;
}

function pickVideoType() {
  const options = [
    'video/mp4;codecs=avc1.4d002a,mp4a.40.2',
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4',
    'video/webm;codecs=vp9,opus',
    'video/webm',
  ];
  return options.find((t) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(t));
}

export function canCompressVideo() {
  return typeof window !== 'undefined' && 'MediaRecorder' in window && !!pickVideoType() && 'captureStream' in HTMLCanvasElement.prototype;
}

/**
 * Re-encodes a video in the browser (it plays through once, in real time) at a bitrate
 * chosen to land under the upload limit. Options: max width, max seconds, keep audio.
 */
export async function compressVideo(
  file: File,
  opts: { maxWidth?: number; maxSeconds?: number; audio?: boolean; maxBitrate?: number } = {},
  onProgress?: Progress
): Promise<File> {
  const { maxWidth = 1280, maxSeconds, maxBitrate = 4_000_000 } = opts;
  let { audio = true } = opts;
  if (file.size < VIDEO_TARGET && !maxSeconds && file.type === 'video/mp4') return file;
  const type = pickVideoType();
  if (!type) throw new Error('This browser cannot compress video. Use Chrome or Edge, or compress it first.');

  const url = URL.createObjectURL(file);
  const video = document.createElement('video');
  video.src = url;
  video.playsInline = true;
  video.preload = 'auto';
  await new Promise<void>((res, rej) => {
    video.onloadedmetadata = () => res();
    video.onerror = () => rej(new Error('Could not read this video file.'));
  });

  const duration = Math.min(video.duration || 0, maxSeconds ?? Infinity);
  if (!duration || !isFinite(duration)) throw new Error('Could not read the video length.');
  const scale = Math.min(1, maxWidth / Math.max(video.videoWidth, video.videoHeight)); // limit the longest side
  const w = Math.round((video.videoWidth * scale) / 2) * 2;
  const h = Math.round((video.videoHeight * scale) / 2) * 2;

  const audioBps = audio ? 96_000 : 0;
  const videoBps = Math.max(250_000, Math.min(maxBitrate, Math.floor((VIDEO_TARGET * 8) / duration) - audioBps));
  if (videoBps <= 300_000) onProgress?.('Long video: quality will be reduced to fit 4 MB…');

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const stream = canvas.captureStream(30);

  // Muted playback: the element's own captured stream still carries the real audio,
  // so compression runs silently without going through the speakers.
  video.muted = true;
  try {
    await video.play();
  } catch {
    URL.revokeObjectURL(url);
    throw new Error('The browser would not play this video for compression. Try Chrome or Edge.');
  }
  video.pause();
  video.currentTime = 0;
  if (audio) {
    const el = video as HTMLVideoElement & { captureStream?: () => MediaStream; mozCaptureStream?: () => MediaStream };
    const source = el.captureStream?.() ?? el.mozCaptureStream?.();
    const tracks = source?.getAudioTracks() ?? [];
    if (tracks.length) tracks.forEach((t) => stream.addTrack(t));
    else audio = false; // the file has no sound, or the browser can't capture it
  }

  const recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: videoBps, audioBitsPerSecond: audio ? audioBps : undefined });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const done = new Promise<void>((r) => (recorder.onstop = () => r()));

  let raf = 0;
  const draw = () => {
    ctx.drawImage(video, 0, 0, w, h);
    onProgress?.('Compressing video…', Math.min(99, Math.round((video.currentTime / duration) * 100)));
    if (video.currentTime >= duration || video.ended) {
      if (recorder.state === 'recording') recorder.stop();
      video.pause();
      return;
    }
    raf = requestAnimationFrame(draw);
  };

  ctx.drawImage(video, 0, 0, w, h); // first frame before recording starts
  recorder.start(1000);
  await video.play();
  raf = requestAnimationFrame(draw);
  video.onended = () => recorder.state === 'recording' && recorder.stop();
  await done;
  cancelAnimationFrame(raf);
  URL.revokeObjectURL(url);

  const ext = type.startsWith('video/mp4') ? 'mp4' : 'webm';
  const out = new File(chunks, rename(file.name, ext), { type: type.split(';')[0] });
  if (out.size < 10_000) throw new Error('Compression produced an empty video. Keep this tab open while it runs, then try again.');
  if (out.size > UPLOAD_LIMIT) throw new Error(`Still ${(out.size / 1048576).toFixed(1)} MB after compression. Trim the video and try again.`);
  return out;
}
