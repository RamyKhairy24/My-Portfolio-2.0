import 'server-only';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { siteSchema, type SiteContent } from './schema';

/**
 * Where admin edits are saved.
 *  - "github": commits to the repo through the GitHub Contents API; Vercel redeploys (~1 min).
 *  - "local":  `next dev` on your machine writes straight to the files on disk.
 *  - "readonly": production without GitHub credentials — saving is disabled.
 */
export type StoreMode = 'github' | 'local' | 'readonly';

const CONTENT_PATH = 'content/site.json';
const ROOT = process.cwd();

function gh() {
  const token = process.env.GITHUB_TOKEN;
  const repo = process.env.GITHUB_REPO; // "owner/name"
  const branch = process.env.GITHUB_BRANCH || 'main';
  return token && repo ? { token, repo, branch } : null;
}

export function storeMode(): StoreMode {
  if (gh()) return 'github';
  return process.env.NODE_ENV === 'production' ? 'readonly' : 'local';
}

async function ghRequest(pathname: string, init?: RequestInit) {
  const cfg = gh()!;
  const res = await fetch(`https://api.github.com/repos/${cfg.repo}/contents/${encodeURI(pathname)}${init?.method ? '' : `?ref=${cfg.branch}`}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'ramys-universe-admin',
      ...(init?.headers ?? {}),
    },
    cache: 'no-store',
  });
  return res;
}

async function ghGet(pathname: string): Promise<{ sha: string; content: string } | null> {
  const res = await ghRequest(pathname);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`GitHub read failed (${res.status})`);
  const json = (await res.json()) as { sha: string; content: string };
  return json;
}

async function ghPut(pathname: string, base64: string, message: string) {
  const cfg = gh()!;
  const existing = await ghGet(pathname);
  const res = await ghRequest(pathname, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, content: base64, branch: cfg.branch, ...(existing ? { sha: existing.sha } : {}) }),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`GitHub commit failed (${res.status}) ${detail.slice(0, 200)}`);
  }
}

/** The latest saved content (fresh from GitHub in production, from disk locally). */
export async function readContent(): Promise<SiteContent> {
  if (storeMode() === 'github') {
    const file = await ghGet(CONTENT_PATH);
    if (file) return siteSchema.parse(JSON.parse(Buffer.from(file.content, 'base64').toString('utf8')));
  }
  const text = await fs.readFile(path.join(ROOT, CONTENT_PATH), 'utf8');
  return siteSchema.parse(JSON.parse(text));
}

export async function writeContent(next: SiteContent, message: string) {
  const data = siteSchema.parse(next);
  const text = JSON.stringify(data, null, 2) + '\n';
  const mode = storeMode();
  if (mode === 'readonly') throw new Error('Saving is disabled: set GITHUB_TOKEN and GITHUB_REPO on Vercel.');
  if (mode === 'github') return ghPut(CONTENT_PATH, Buffer.from(text, 'utf8').toString('base64'), message);
  await fs.writeFile(path.join(ROOT, CONTENT_PATH), text, 'utf8');
}

/** Saves an uploaded file under /public/uploads and returns its public path. */
export async function writeUpload(filename: string, bytes: Buffer): Promise<string> {
  const rel = `uploads/${filename}`;
  const mode = storeMode();
  if (mode === 'readonly') throw new Error('Uploads are disabled: set GITHUB_TOKEN and GITHUB_REPO on Vercel.');
  if (mode === 'github') {
    await ghPut(`public/${rel}`, bytes.toString('base64'), `admin: upload ${filename}`);
  } else {
    const dir = path.join(ROOT, 'public', 'uploads');
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, filename), bytes);
  }
  return `/${rel}`;
}
