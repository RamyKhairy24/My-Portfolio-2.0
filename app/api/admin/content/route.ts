import { NextResponse } from 'next/server';
import { z } from 'zod';
import { isAdmin, sameOrigin } from '@/lib/auth';
import { brandWorkSchema, certificateSchema, projectSchema } from '@/lib/schema';
import { readContent, storeMode, writeContent } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const data = await readContent();
    return NextResponse.json({ data, mode: storeMode() });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}

/** The admin edits projects, brand work and certificates; everything else in the file is preserved. */
const bodySchema = z.object({
  projects: z.array(projectSchema).max(60),
  certificates: z.array(certificateSchema).max(120),
  brandWork: z.array(brandWorkSchema).max(60),
  message: z.string().trim().max(120).optional(),
});

function duplicateId(items: { id: string }[]) {
  const seen = new Set<string>();
  for (const { id } of items) {
    if (seen.has(id)) return id;
    seen.add(id);
  }
  return null;
}

export async function PUT(req: Request) {
  if (!(await sameOrigin())) return NextResponse.json({ error: 'Bad origin' }, { status: 403 });
  if (!(await isAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return NextResponse.json(
      { error: `${issue.path.join(' › ')}: ${issue.message}` },
      { status: 400 }
    );
  }
  const { projects, certificates, brandWork, message } = parsed.data;
  const dupe = duplicateId(projects) ?? duplicateId(certificates) ?? duplicateId(brandWork);
  if (dupe) return NextResponse.json({ error: `Duplicate id "${dupe}"` }, { status: 400 });

  try {
    const current = await readContent();
    await writeContent({ ...current, projects, certificates, brandWork }, `admin: ${message || 'update content'}`);
    return NextResponse.json({ ok: true, mode: storeMode() });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
