'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, Reorder, motion } from 'motion/react';
import {
  Award,
  Check,
  Clapperboard,
  ExternalLink,
  GripVertical,
  Loader2,
  LogOut,
  Pencil,
  Plus,
  Rocket,
  Star,
  Trash2,
  TriangleAlert,
  Upload,
  X,
} from 'lucide-react';
import type { BrandWork, Certificate, Project, SiteContent } from '@/lib/schema';
import { BRAND_KINDS, CERT_CATEGORIES } from '@/lib/constants';
import { UPLOAD_LIMIT, canCompressVideo, compressImage, compressVideo, type Progress } from './compress';

type Mode = 'github' | 'local' | 'readonly';
type Tab = 'projects' | 'brand' | 'certificates';
const TAB_LABEL: Record<Tab, string> = { projects: 'Projects', brand: 'Brand & video', certificates: 'Certificates' };

const blankProject = (): Project => ({
  id: '',
  title: '',
  category: '',
  year: String(new Date().getFullYear()),
  role: 'Full-stack engineering',
  status: 'live',
  description: '',
  highlights: [],
  tags: [],
  link: '',
  github: '',
  image: '',
  video: '',
  mobileVideo: '',
  accent: '#c9a45c',
  planet: '#1b1b24',
  featured: true,
});

const blankCert = (): Certificate => ({
  id: '',
  title: '',
  issuer: '',
  date: String(new Date().getFullYear()),
  category: 'professional',
  note: '',
  link: '',
  image: '',
});

const blankBrand = (): BrandWork => ({
  id: '',
  title: '',
  client: '',
  kind: 'identity',
  description: '',
  image: '',
  video: '',
  preview: '',
  orientation: 'landscape',
});

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);

/* ─────────────────────────── small form controls ─────────────────────────── */

const inputCls =
  'w-full rounded-xl border border-cream/10 bg-cream/[0.03] px-4 py-3 text-sm text-cream outline-none transition-colors placeholder:text-cream/25 focus:border-gold/60';

function Field({ label, hint, children, group = false }: { label: string; hint?: string; children: React.ReactNode; group?: boolean }) {
  // `group` renders a plain container, for fields that hold their own controls (an upload button is itself a <label>)
  const Tag = group ? 'div' : 'label';
  return (
    <Tag className="block">
      <span className="mb-2 flex items-baseline justify-between">
        <span className="font-wide text-[10px] uppercase tracking-[0.22em] text-cream/55">{label}</span>
        {hint && <span className="text-[11px] text-cream/30">{hint}</span>}
      </span>
      {children}
    </Tag>
  );
}

type UploadKind = 'image' | 'video' | 'preview' | 'pdf';

async function sendFile(file: File): Promise<string> {
  if (file.size > UPLOAD_LIMIT) throw new Error(`File is ${(file.size / 1048576).toFixed(1)} MB; the limit is 4 MB.`);
  const fd = new FormData();
  fd.append('file', file);
  const res = await fetch('/api/admin/upload', { method: 'POST', body: fd }).catch(() => null);
  const data = (await res?.json().catch(() => ({}))) as { url?: string; error?: string } | undefined;
  if (!res?.ok || !data?.url) throw new Error(data?.error ?? 'Upload failed');
  return data.url;
}

async function prepare(file: File, kind: UploadKind, onProgress: Progress): Promise<File> {
  if (kind === 'image') return compressImage(file, 2400, onProgress);
  if (kind === 'video') return compressVideo(file, { maxWidth: 1280 }, onProgress);
  if (kind === 'preview') return compressVideo(file, { maxWidth: 720, maxSeconds: 8, audio: false, maxBitrate: 900_000 }, onProgress);
  return file;
}

function UploadField({
  label,
  value,
  onChange,
  accept,
  hint,
  kind,
  onPreviewMade,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  accept: string;
  hint?: string;
  kind: UploadKind;
  /** For full videos: also build and upload an 8-second silent preview loop. */
  onPreviewMade?: (url: string) => void;
}) {
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const progress: Progress = (text, pct) => setStatus(pct === undefined ? text : `${text} ${pct}%`);

  const upload = async (file: File) => {
    setBusy(true);
    setErr('');
    try {
      const ready = await prepare(file, kind, progress);
      if (ready !== file) progress(`Compressed ${(file.size / 1048576).toFixed(1)} MB → ${(ready.size / 1048576).toFixed(1)} MB. Uploading…`);
      else progress('Uploading…');
      onChange(await sendFile(ready));
      if (onPreviewMade && kind === 'video') {
        progress('Making the preview loop…');
        const preview = await compressVideo(file, { maxWidth: 720, maxSeconds: 8, audio: false, maxBitrate: 900_000 }, progress);
        onPreviewMade(await sendFile(preview));
      }
      setStatus('');
    } catch (e) {
      setErr((e as Error).message);
      setStatus('');
    }
    setBusy(false);
  };
  const isImage = /\.(png|jpe?g|webp|avif|svg)$/i.test(value);
  const autoHint =
    kind === 'image' ? 'any size, auto-compressed' : kind === 'pdf' ? 'PDF up to 4 MB' : canCompressVideo() ? 'any size, auto-compressed' : 'MP4 up to 4 MB';
  return (
    <Field label={label} hint={hint ?? autoHint} group>
      <div className="flex gap-2">
        <input className={inputCls} value={value} onChange={(e) => onChange(e.target.value)} placeholder="/path or https://…" aria-label={label} />
        <label
          className={`flex flex-none items-center gap-2 rounded-xl border border-cream/10 px-4 text-xs text-cream/70 transition-colors hover:border-gold/50 hover:text-gold-soft ${
            busy ? 'pointer-events-none opacity-60' : 'cursor-pointer'
          }`}
        >
          {busy ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
          <span className="hidden sm:inline">Upload</span>
          <input
            type="file"
            accept={accept}
            className="hidden"
            disabled={busy}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) upload(f);
              e.target.value = '';
            }}
          />
        </label>
      </div>
      {status && (
        <p className="mt-1.5 text-xs text-gold-soft/90">
          {status}
          {/video/i.test(status) && ' Keep this tab open.'}
        </p>
      )}
      {err && <p className="mt-1.5 text-xs text-red-300/90">{err}</p>}
      {value && isImage && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={value} alt="" className="mt-2 h-20 rounded-lg border border-cream/10 object-cover" onError={(e) => (e.currentTarget.style.opacity = '0.2')} />
      )}
    </Field>
  );
}

/* ─────────────────────────────── editors ─────────────────────────────── */

function ProjectEditor({ initial, onSave, onClose, existingIds }: { initial: Project; onSave: (p: Project) => void; onClose: () => void; existingIds: string[] }) {
  const [p, setP] = useState<Project>(initial);
  const [tags, setTags] = useState(initial.tags.join(', '));
  const [highlights, setHighlights] = useState(initial.highlights.join('\n'));
  const isNew = !initial.id;
  const set = <K extends keyof Project>(k: K, v: Project[K]) => setP((prev) => ({ ...prev, [k]: v }));

  const idTaken = isNew && existingIds.includes(p.id);
  const valid = p.id && p.title.trim() && p.description.trim() && !idTaken;

  const submit = () => {
    if (!valid) return;
    onSave({
      ...p,
      tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
      highlights: highlights.split('\n').map((t) => t.trim()).filter(Boolean),
    });
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Title *">
          <input
            className={inputCls}
            value={p.title}
            onChange={(e) => {
              set('title', e.target.value);
              if (isNew) set('id', slugify(e.target.value));
            }}
            placeholder="Mayfair Straps"
          />
        </Field>
        <Field label="ID *" hint={idTaken ? 'already used' : 'url-safe'}>
          <input className={inputCls} value={p.id} disabled={!isNew} onChange={(e) => set('id', slugify(e.target.value))} />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Category">
          <input className={inputCls} value={p.category} onChange={(e) => set('category', e.target.value)} placeholder="Luxury e-commerce · London" />
        </Field>
        <Field label="Year">
          <input className={inputCls} value={p.year} onChange={(e) => set('year', e.target.value)} />
        </Field>
        <Field label="Status">
          <select className={inputCls} value={p.status} onChange={(e) => set('status', e.target.value as Project['status'])}>
            <option value="live">Live</option>
            <option value="in-production">In production</option>
            <option value="concept">Concept</option>
          </select>
        </Field>
      </div>
      <Field label="Role">
        <input className={inputCls} value={p.role} onChange={(e) => set('role', e.target.value)} />
      </Field>
      <Field label="Description *">
        <textarea className={`${inputCls} min-h-24`} value={p.description} onChange={(e) => set('description', e.target.value)} />
      </Field>
      <Field label="Highlights" hint="one per line · shown in the mission log & CV">
        <textarea className={`${inputCls} min-h-32`} value={highlights} onChange={(e) => setHighlights(e.target.value)} />
      </Field>
      <Field label="Tech stack" hint="comma separated">
        <input className={inputCls} value={tags} onChange={(e) => setTags(e.target.value)} placeholder="Next.js, PostgreSQL, Stripe" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Live link">
          <input className={inputCls} value={p.link} onChange={(e) => set('link', e.target.value)} placeholder="https://…" />
        </Field>
        <Field label="GitHub (optional)">
          <input className={inputCls} value={p.github} onChange={(e) => set('github', e.target.value)} placeholder="https://github.com/…" />
        </Field>
      </div>
      <UploadField kind="image" label="Preview image" value={p.image} onChange={(v) => set('image', v)} accept="image/png,image/jpeg,image/webp,image/avif" />
      <UploadField kind="preview" label="Preview video" value={p.video} onChange={(v) => set('video', v)} accept="video/*" hint="landscape, first 8 s used" />
      <UploadField kind="preview" label="Phone video" value={p.mobileVideo} onChange={(v) => set('mobileVideo', v)} accept="video/*" hint="vertical, first 8 s used" />
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Accent colour">
          <div className="flex gap-2">
            <input type="color" value={p.accent} onChange={(e) => set('accent', e.target.value)} className="h-11 w-12 flex-none cursor-pointer rounded-lg border border-cream/10 bg-transparent" />
            <input className={inputCls} value={p.accent} onChange={(e) => set('accent', e.target.value)} />
          </div>
        </Field>
        <Field label="Planet colour">
          <div className="flex gap-2">
            <input type="color" value={p.planet} onChange={(e) => set('planet', e.target.value)} className="h-11 w-12 flex-none cursor-pointer rounded-lg border border-cream/10 bg-transparent" />
            <input className={inputCls} value={p.planet} onChange={(e) => set('planet', e.target.value)} />
          </div>
        </Field>
        <Field label="Placement">
          <button
            type="button"
            onClick={() => set('featured', !p.featured)}
            className={`flex h-11 w-full items-center justify-center gap-2 rounded-xl border text-sm transition-colors ${
              p.featured ? 'border-gold/50 bg-gold/10 text-gold-soft' : 'border-cream/10 text-cream/50'
            }`}
          >
            <Star size={14} fill={p.featured ? 'currentColor' : 'none'} />
            {p.featured ? 'Featured world' : 'Earlier world'}
          </button>
        </Field>
      </div>
      <EditorActions valid={!!valid} onCancel={onClose} onSubmit={submit} isNew={isNew} />
    </div>
  );
}

function CertEditor({ initial, onSave, onClose, existingIds }: { initial: Certificate; onSave: (c: Certificate) => void; onClose: () => void; existingIds: string[] }) {
  const [c, setC] = useState<Certificate>(initial);
  const isNew = !initial.id;
  const set = <K extends keyof Certificate>(k: K, v: Certificate[K]) => setC((prev) => ({ ...prev, [k]: v }));
  const idTaken = isNew && existingIds.includes(c.id);
  const valid = c.id && c.title.trim() && c.issuer.trim() && !idTaken;
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Title *">
          <input
            className={inputCls}
            value={c.title}
            onChange={(e) => {
              set('title', e.target.value);
              if (isNew) set('id', slugify(e.target.value));
            }}
          />
        </Field>
        <Field label="ID *" hint={idTaken ? 'already used' : 'url-safe'}>
          <input className={inputCls} value={c.id} disabled={!isNew} onChange={(e) => set('id', slugify(e.target.value))} />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Issuer *">
          <input className={inputCls} value={c.issuer} onChange={(e) => set('issuer', e.target.value)} placeholder="Google via Coursera" />
        </Field>
        <Field label="Date">
          <input className={inputCls} value={c.date} onChange={(e) => set('date', e.target.value)} />
        </Field>
        <Field label="Category">
          <select className={inputCls} value={c.category} onChange={(e) => set('category', e.target.value as Certificate['category'])}>
            {CERT_CATEGORIES.map((k) => (
              <option key={k.key} value={k.key}>
                {k.label}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="Note" hint="optional, e.g. grade or hours">
        <input className={inputCls} value={c.note} onChange={(e) => set('note', e.target.value)} />
      </Field>
      <UploadField kind="pdf" label="Verify link or PDF" value={c.link} onChange={(v) => set('link', v)} accept="application/pdf" hint="Coursera verify URL, or upload the PDF" />
      <UploadField kind="image" label="Thumbnail image" value={c.image} onChange={(v) => set('image', v)} accept="image/png,image/jpeg,image/webp,image/avif" hint="landscape, auto-compressed" />
      <EditorActions valid={!!valid} onCancel={onClose} onSubmit={() => valid && onSave(c)} isNew={isNew} />
    </div>
  );
}

function BrandEditor({ initial, onSave, onClose, existingIds }: { initial: BrandWork; onSave: (b: BrandWork) => void; onClose: () => void; existingIds: string[] }) {
  const [b, setB] = useState<BrandWork>(initial);
  const isNew = !initial.id;
  const set = <K extends keyof BrandWork>(k: K, v: BrandWork[K]) => setB((prev) => ({ ...prev, [k]: v }));
  const idTaken = isNew && existingIds.includes(b.id);
  const needsVideo = b.kind === 'film' || b.kind === 'tutorial';
  const valid = b.id && b.title.trim() && b.image && !idTaken && (!needsVideo || b.video);
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Title *">
          <input
            className={inputCls}
            value={b.title}
            onChange={(e) => {
              set('title', e.target.value);
              if (isNew) set('id', slugify(e.target.value));
            }}
          />
        </Field>
        <Field label="ID *" hint={idTaken ? 'already used' : 'url-safe'}>
          <input className={inputCls} value={b.id} disabled={!isNew} onChange={(e) => set('id', slugify(e.target.value))} />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Client">
          <input className={inputCls} value={b.client} onChange={(e) => set('client', e.target.value)} placeholder="Mayfair Straps" />
        </Field>
        <Field label="Type">
          <select className={inputCls} value={b.kind} onChange={(e) => set('kind', e.target.value as BrandWork['kind'])}>
            {BRAND_KINDS.map((k) => (
              <option key={k.key} value={k.key}>
                {k.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Shape">
          <select className={inputCls} value={b.orientation} onChange={(e) => set('orientation', e.target.value as BrandWork['orientation'])}>
            <option value="landscape">Landscape (16:10)</option>
            <option value="portrait">Portrait (9:16)</option>
          </select>
        </Field>
      </div>
      <Field label="Description">
        <textarea className={`${inputCls} min-h-20`} value={b.description} onChange={(e) => set('description', e.target.value)} />
      </Field>
      <UploadField kind="image" label="Image / poster *" value={b.image} onChange={(v) => set('image', v)} accept="image/png,image/jpeg,image/webp,image/avif" hint="logo board or video frame, auto-compressed" />
      {needsVideo && (
        <>
          <UploadField kind="video" label="Full video *" value={b.video} onChange={(v) => set('video', v)} accept="video/*" hint="with sound; preview loop made automatically" onPreviewMade={(u) => set('preview', u)} />
          <UploadField kind="preview" label="Silent preview loop" value={b.preview} onChange={(v) => set('preview', v)} accept="video/*" hint="filled in automatically" />
        </>
      )}
      <EditorActions valid={!!valid} onCancel={onClose} onSubmit={() => valid && onSave(b)} isNew={isNew} />
    </div>
  );
}

function EditorActions({ valid, onCancel, onSubmit, isNew }: { valid: boolean; onCancel: () => void; onSubmit: () => void; isNew: boolean }) {
  return (
    <div className="flex justify-end gap-3 border-t border-cream/10 pt-5">
      <button onClick={onCancel} className="rounded-full px-5 py-2.5 text-sm text-cream/60 hover:text-cream">
        Cancel
      </button>
      <button
        onClick={onSubmit}
        disabled={!valid}
        className="flex items-center gap-2 rounded-full bg-cream px-6 py-2.5 text-sm font-medium text-void transition-colors hover:bg-gold-soft disabled:opacity-40"
      >
        <Check size={15} /> {isNew ? 'Add' : 'Apply changes'}
      </button>
    </div>
  );
}

/* ─────────────────────────────── dashboard ─────────────────────────────── */

export function AdminDashboard() {
  const [data, setData] = useState<SiteContent | null>(null);
  const [saved, setSaved] = useState<string>('');
  const [mode, setMode] = useState<Mode>('local');
  const [tab, setTab] = useState<Tab>('projects');
  const [loadError, setLoadError] = useState('');
  const [editing, setEditing] = useState<{ kind: Tab; index: number | null } | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(async () => {
    setLoadError('');
    const res = await fetch('/api/admin/content', { cache: 'no-store' }).catch(() => null);
    if (res?.status === 401) {
      window.location.href = '/admin/login';
      return;
    }
    const json = (await res?.json().catch(() => null)) as { data?: SiteContent; mode?: Mode; error?: string } | null;
    if (!res?.ok || !json?.data) {
      setLoadError(json?.error ?? 'Could not load content.');
      return;
    }
    setData(json.data);
    setMode(json.mode ?? 'local');
    setSaved(JSON.stringify({ p: json.data.projects, c: json.data.certificates, b: json.data.brandWork }));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const dirty = useMemo(() => !!data && JSON.stringify({ p: data.projects, c: data.certificates, b: data.brandWork }) !== saved, [data, saved]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);

  const publish = async () => {
    if (!data) return;
    setPublishing(true);
    const res = await fetch('/api/admin/content', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projects: data.projects, certificates: data.certificates, brandWork: data.brandWork, message: 'update portfolio content' }),
    }).catch(() => null);
    const json = (await res?.json().catch(() => ({}))) as { error?: string; mode?: Mode } | undefined;
    setPublishing(false);
    if (res?.ok) {
      setSaved(JSON.stringify({ p: data.projects, c: data.certificates, b: data.brandWork }));
      setToast({
        ok: true,
        text: json?.mode === 'github' ? 'Published. Vercel is rebuilding; the live site updates in about a minute.' : 'Saved to content/site.json.',
      });
    } else {
      setToast({ ok: false, text: json?.error ?? 'Publishing failed.' });
    }
  };

  const logout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' }).catch(() => null);
    window.location.href = '/admin/login';
  };

  if (loadError)
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-4 px-5 text-center">
        <TriangleAlert className="text-amber-300" />
        <p className="text-cream/70">{loadError}</p>
        <button onClick={load} className="rounded-full border border-cream/20 px-5 py-2 text-sm">
          Retry
        </button>
      </div>
    );
  if (!data)
    return (
      <div className="flex min-h-[100dvh] items-center justify-center">
        <Loader2 className="animate-spin text-gold" />
      </div>
    );

  const setProjects = (projects: Project[]) => setData({ ...data, projects });
  const setCerts = (certificates: Certificate[]) => setData({ ...data, certificates });
  const setBrand = (brandWork: BrandWork[]) => setData({ ...data, brandWork });

  const editingItem =
    editing &&
    (editing.kind === 'projects'
      ? editing.index === null
        ? blankProject()
        : data.projects[editing.index]
      : editing.kind === 'brand'
        ? editing.index === null
          ? blankBrand()
          : data.brandWork[editing.index]
        : editing.index === null
          ? blankCert()
          : data.certificates[editing.index]);

  return (
    <div className="pb-32">
      {/* top bar */}
      <header className="sticky top-0 z-30 border-b border-cream/[0.07] bg-void/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="rk-mark rk-gold block h-8 w-7" />
            <div>
              <p className="font-serif text-xl italic leading-none">Mission control</p>
              <p className="mt-1 font-wide text-[9px] uppercase tracking-[0.25em] text-cream/40">Ramy&apos;s Universe</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`hidden rounded-full border px-3 py-1 font-wide text-[9px] uppercase tracking-[0.2em] sm:inline-block ${
                mode === 'github' ? 'border-emerald-400/30 text-emerald-300' : mode === 'local' ? 'border-sky-400/30 text-sky-300' : 'border-red-400/30 text-red-300'
              }`}
              title={mode === 'github' ? 'Changes are committed to GitHub and deployed by Vercel' : mode === 'local' ? 'Changes are written to files on this computer' : 'Set GITHUB_TOKEN and GITHUB_REPO to enable saving'}
            >
              {mode === 'github' ? 'GitHub sync' : mode === 'local' ? 'Local files' : 'Read only'}
            </span>
            <a href="/" target="_blank" className="flex items-center gap-1.5 rounded-full border border-cream/10 px-3 py-2 text-xs text-cream/70 hover:text-cream">
              <ExternalLink size={13} /> Site
            </a>
            <a href="/cv" target="_blank" className="hidden items-center gap-1.5 rounded-full border border-cream/10 px-3 py-2 text-xs text-cream/70 hover:text-cream sm:flex">
              CV
            </a>
            <button onClick={logout} className="flex items-center gap-1.5 rounded-full border border-cream/10 px-3 py-2 text-xs text-cream/70 hover:text-cream" aria-label="Sign out">
              <LogOut size={13} />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 pt-10">
        {mode === 'readonly' && (
          <div className="mb-8 flex gap-3 rounded-2xl border border-amber-400/20 bg-amber-400/5 p-4 text-sm text-amber-200/90">
            <TriangleAlert size={18} className="flex-none" />
            Saving is disabled on this deployment. Add GITHUB_TOKEN and GITHUB_REPO in Vercel → Settings → Environment Variables, then
            redeploy.
          </div>
        )}

        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="flex flex-wrap gap-2">
            {(['projects', 'brand', 'certificates'] as Tab[]).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`relative rounded-full px-5 py-2.5 font-wide text-[10px] uppercase tracking-[0.25em] ${tab === t ? 'text-void' : 'text-cream/55 hover:text-cream'}`}
              >
                {tab === t && <motion.span layoutId="admin-tab" className="absolute inset-0 rounded-full bg-cream" />}
                <span className="relative">
                  {TAB_LABEL[t]} {t === 'projects' ? data.projects.length : t === 'brand' ? data.brandWork.length : data.certificates.length}
                </span>
              </button>
            ))}
          </div>
          <button
            onClick={() => setEditing({ kind: tab, index: null })}
            className="flex items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-5 py-2.5 text-sm text-gold-soft transition-colors hover:bg-gold hover:text-void"
          >
            <Plus size={15} /> {tab === 'projects' ? 'New project' : tab === 'brand' ? 'New brand / video' : 'New certificate'}
          </button>
        </div>
        <p className="mt-4 text-sm text-cream/40">Drag to reorder. The order here is the order on the site.</p>

        <div className="mt-6">
          {tab === 'projects' ? (
            <Reorder.Group axis="y" values={data.projects} onReorder={setProjects} className="space-y-3">
              {data.projects.map((p, i) => (
                <Reorder.Item key={p.id} value={p} className="group flex items-center gap-4 rounded-2xl border border-cream/[0.08] bg-cream/[0.02] p-3 pr-4 hover:border-cream/15">
                  <GripVertical size={16} className="flex-none cursor-grab text-cream/25 active:cursor-grabbing" />
                  <div className="relative h-14 w-24 flex-none overflow-hidden rounded-lg bg-deep" style={{ boxShadow: `inset 0 0 0 1px ${p.accent}55` }}>
                    {p.image && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.image} alt="" className="h-full w-full object-cover" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-serif text-xl text-cream">{p.title}</p>
                    <p className="truncate text-xs text-cream/40">
                      {p.category} · {p.year} · <span className="capitalize">{p.status.replace('-', ' ')}</span>
                    </p>
                  </div>
                  <button
                    onClick={() => setProjects(data.projects.map((x, j) => (j === i ? { ...x, featured: !x.featured } : x)))}
                    title={p.featured ? 'Featured (click to move to earlier worlds)' : 'Earlier world (click to feature)'}
                    className={p.featured ? 'text-gold' : 'text-cream/25 hover:text-cream/60'}
                  >
                    <Star size={16} fill={p.featured ? 'currentColor' : 'none'} />
                  </button>
                  <button onClick={() => setEditing({ kind: 'projects', index: i })} className="rounded-full p-2 text-cream/50 hover:bg-cream/5 hover:text-cream" aria-label={`Edit ${p.title}`}>
                    <Pencil size={15} />
                  </button>
                  <button
                    onClick={() => confirm(`Delete "${p.title}"?`) && setProjects(data.projects.filter((_, j) => j !== i))}
                    className="rounded-full p-2 text-cream/30 hover:bg-red-500/10 hover:text-red-300"
                    aria-label={`Delete ${p.title}`}
                  >
                    <Trash2 size={15} />
                  </button>
                </Reorder.Item>
              ))}
            </Reorder.Group>
          ) : tab === 'brand' ? (
            <Reorder.Group axis="y" values={data.brandWork} onReorder={setBrand} className="space-y-3">
              {data.brandWork.map((b, i) => (
                <Reorder.Item key={b.id} value={b} className="flex items-center gap-4 rounded-2xl border border-cream/[0.08] bg-cream/[0.02] p-3 pr-4 hover:border-cream/15">
                  <GripVertical size={16} className="flex-none cursor-grab text-cream/25 active:cursor-grabbing" />
                  <div className="relative h-14 w-24 flex-none overflow-hidden rounded-lg bg-deep">
                    {b.image && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={b.image} alt="" className="h-full w-full object-cover" />
                    )}
                    {b.video && <Clapperboard size={14} className="absolute bottom-1 right-1 text-cream drop-shadow" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-serif text-xl text-cream">{b.title}</p>
                    <p className="truncate text-xs text-cream/40">
                      {b.client} · {BRAND_KINDS.find((k) => k.key === b.kind)?.label}
                    </p>
                  </div>
                  <button onClick={() => setEditing({ kind: 'brand', index: i })} className="rounded-full p-2 text-cream/50 hover:bg-cream/5 hover:text-cream" aria-label={`Edit ${b.title}`}>
                    <Pencil size={15} />
                  </button>
                  <button
                    onClick={() => confirm(`Delete "${b.title}"?`) && setBrand(data.brandWork.filter((_, j) => j !== i))}
                    className="rounded-full p-2 text-cream/30 hover:bg-red-500/10 hover:text-red-300"
                    aria-label={`Delete ${b.title}`}
                  >
                    <Trash2 size={15} />
                  </button>
                </Reorder.Item>
              ))}
            </Reorder.Group>
          ) : (
            <Reorder.Group axis="y" values={data.certificates} onReorder={setCerts} className="space-y-3">
              {data.certificates.map((c, i) => (
                <Reorder.Item key={c.id} value={c} className="flex items-center gap-4 rounded-2xl border border-cream/[0.08] bg-cream/[0.02] p-3 pr-4 hover:border-cream/15">
                  <GripVertical size={16} className="flex-none cursor-grab text-cream/25 active:cursor-grabbing" />
                  <div className="flex h-12 w-16 flex-none items-center justify-center overflow-hidden rounded-lg bg-deep">
                    {c.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={c.image} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <Award size={16} className="text-gold/50" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] text-cream">{c.title}</p>
                    <p className="truncate text-xs text-cream/40">
                      {c.issuer} · {c.date} · {CERT_CATEGORIES.find((k) => k.key === c.category)?.label}
                    </p>
                  </div>
                  <button onClick={() => setEditing({ kind: 'certificates', index: i })} className="rounded-full p-2 text-cream/50 hover:bg-cream/5 hover:text-cream" aria-label={`Edit ${c.title}`}>
                    <Pencil size={15} />
                  </button>
                  <button
                    onClick={() => confirm(`Delete "${c.title}"?`) && setCerts(data.certificates.filter((_, j) => j !== i))}
                    className="rounded-full p-2 text-cream/30 hover:bg-red-500/10 hover:text-red-300"
                    aria-label={`Delete ${c.title}`}
                  >
                    <Trash2 size={15} />
                  </button>
                </Reorder.Item>
              ))}
            </Reorder.Group>
          )}
        </div>
      </main>

      {/* editor drawer */}
      <AnimatePresence>
        {editing && editingItem && (
          <>
            <motion.div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setEditing(null)} />
            <motion.aside
              className="fixed inset-y-0 right-0 z-50 w-full max-w-2xl overflow-y-auto border-l border-cream/10 bg-[#0a0a10] p-6 sm:p-8"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 36 }}
            >
              <div className="mb-8 flex items-center justify-between">
                <h2 className="font-serif text-3xl italic">
                  {editing.index === null ? 'New' : 'Edit'} {editing.kind === 'projects' ? 'project' : editing.kind === 'brand' ? 'brand / video' : 'certificate'}
                </h2>
                <button onClick={() => setEditing(null)} className="rounded-full p-2 text-cream/50 hover:text-cream" aria-label="Close editor">
                  <X size={18} />
                </button>
              </div>
              {editing.kind === 'projects' ? (
                <ProjectEditor
                  initial={editingItem as Project}
                  existingIds={data.projects.map((p) => p.id)}
                  onClose={() => setEditing(null)}
                  onSave={(p) => {
                    setProjects(editing.index === null ? [p, ...data.projects] : data.projects.map((x, j) => (j === editing.index ? p : x)));
                    setEditing(null);
                  }}
                />
              ) : editing.kind === 'brand' ? (
                <BrandEditor
                  initial={editingItem as BrandWork}
                  existingIds={data.brandWork.map((b) => b.id)}
                  onClose={() => setEditing(null)}
                  onSave={(b) => {
                    setBrand(editing.index === null ? [b, ...data.brandWork] : data.brandWork.map((x, j) => (j === editing.index ? b : x)));
                    setEditing(null);
                  }}
                />
              ) : (
                <CertEditor
                  initial={editingItem as Certificate}
                  existingIds={data.certificates.map((c) => c.id)}
                  onClose={() => setEditing(null)}
                  onSave={(c) => {
                    setCerts(editing.index === null ? [c, ...data.certificates] : data.certificates.map((x, j) => (j === editing.index ? c : x)));
                    setEditing(null);
                  }}
                />
              )}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* publish bar */}
      <AnimatePresence>
        {dirty && (
          <motion.div
            className="fixed inset-x-0 bottom-0 z-30 flex justify-center p-4"
            initial={{ y: 100 }}
            animate={{ y: 0 }}
            exit={{ y: 100 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          >
            <div className="glass flex w-full max-w-2xl items-center justify-between gap-4 rounded-full py-2.5 pl-6 pr-2.5 shadow-2xl">
              <span className="text-sm text-cream/70">You have unpublished changes</span>
              <div className="flex gap-2">
                <button onClick={load} className="rounded-full px-4 py-2 text-sm text-cream/50 hover:text-cream">
                  Discard
                </button>
                <button
                  onClick={publish}
                  disabled={publishing || mode === 'readonly'}
                  className="flex items-center gap-2 rounded-full bg-gold px-5 py-2.5 text-sm font-medium text-void transition-colors hover:bg-gold-soft disabled:opacity-50"
                >
                  {publishing ? <Loader2 size={15} className="animate-spin" /> : <Rocket size={15} />}
                  Publish
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div
            className={`fixed left-1/2 top-24 z-[60] w-[min(92vw,520px)] -translate-x-1/2 rounded-2xl border px-5 py-4 text-sm shadow-2xl backdrop-blur-xl ${
              toast.ok ? 'border-emerald-400/30 bg-emerald-950/70 text-emerald-100' : 'border-red-400/30 bg-red-950/70 text-red-100'
            }`}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            {toast.text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
