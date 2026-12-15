import type { Metadata, Viewport } from 'next';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { content } from '@/lib/content';
import type { Certificate } from '@/lib/schema';
import { PrintButton } from './PrintButton';

export const metadata: Metadata = {
  title: 'CV',
  description: `Curriculum vitae of ${content.profile.name}, ${content.profile.title}.`,
};

// The site is dark; the CV must print on white paper (Chrome paints page margins in the scheme colour).
export const viewport: Viewport = { colorScheme: 'light', themeColor: '#e9e5dd' };

/* Designed to read well AND parse well in applicant tracking systems:
   - one reading column of real, selectable text in standard fonts (Arial body, Georgia headings)
   - standard section names (Summary, Experience, Projects, Skills, Certifications, Education)
   - the logo is a vector image beside the header (ATS software simply skips it)
   - no tables, text boxes, icons or multi-column text; full URLs written out */

const GOLD = '#a17c3f';
const GOLD_LIGHT = '#d9c49b';
const INK = '#14141a';
const MUTED = '#45454f';

const strip = (u: string) => u.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/$/, '');
const plain = (t: string) => t.replace(/\s·\s/g, ', ').replace(/^Co-founder,\s*/i, '').replace(/^./, (c) => c.toUpperCase());

// RK monogram, inlined as a vector so it prints crisp
const MARK = (() => {
  const svg = readFileSync(path.join(process.cwd(), 'public/brand/rk-mark.svg'), 'utf8');
  return {
    viewBox: /viewBox="([^"]+)"/.exec(svg)?.[1] ?? '0 0 100 100',
    d: / d="([^"]+)"/.exec(svg)?.[1] ?? '',
  };
})();

/** Certificates grouped by issuer: one tidy line per organisation. */
function groupCertificates(certs: Certificate[]) {
  const groups = new Map<string, { issuer: string; via: string; years: Set<string>; items: string[] }>();
  for (const c of certs) {
    const via = /via Coursera/i.test(c.issuer) ? 'Coursera' : '';
    const issuer = c.issuer.replace(/\s*via Coursera/i, '').trim();
    const g = groups.get(issuer) ?? { issuer, via, years: new Set(), items: [] };
    g.via = g.via || via;
    g.years.add(c.date);
    const title = c.title.replace(/\s·\s/g, ', ').replace(/^Google AI Professional Certificate$/, 'AI Professional Certificate');
    const note = c.note.replace(/\s·\s/g, ', ');
    g.items.push(note && !title.toLowerCase().includes(note.replace(/^overall\s+/i, '').toLowerCase()) ? `${title} (${note})` : title);
    groups.set(issuer, g);
  }
  return [...groups.values()];
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-[12pt]">
      <h2 className="flex items-center gap-[8pt] text-[11.5pt] font-normal" style={{ color: INK, fontFamily: 'Georgia, "Times New Roman", serif' }}>
        <span>{title}</span>
        <span aria-hidden className="h-px flex-1" style={{ background: `linear-gradient(90deg, ${GOLD}, ${GOLD_LIGHT} 60%, transparent)` }} />
      </h2>
      <div className="mt-[5pt]">{children}</div>
    </section>
  );
}

function Entry({ title, right, sub, children }: { title: React.ReactNode; right?: string; sub?: string; children?: React.ReactNode }) {
  return (
    <div className="mt-[7pt] break-inside-avoid first:mt-0">
      <p className="flex items-baseline justify-between gap-4">
        <span className="font-bold" style={{ color: INK }}>
          {title}
        </span>
        {right && (
          <span className="whitespace-nowrap text-[8.8pt]" style={{ color: GOLD }}>
            {right}
          </span>
        )}
      </p>
      {sub && <p className="text-[8.8pt] italic">{sub}</p>}
      {children}
    </div>
  );
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="mt-[2pt] pl-[12pt]" style={{ listStyle: 'none' }}>
      {items.map((t, i) => (
        <li key={i} className="relative">
          <span aria-hidden className="absolute -left-[10pt] top-[5pt] h-[3.2pt] w-[3.2pt] rounded-full" style={{ background: GOLD }} />
          {t}
        </li>
      ))}
    </ul>
  );
}

export default function CVPage() {
  const { profile, experience, projects, education, certificates, skills, services } = content;
  const featured = projects.filter((p) => p.featured);
  const certGroups = groupCertificates(certificates);

  return (
    <div className="min-h-screen bg-[#e9e5dd] py-10 print:bg-white print:py-0">
      <style>{`:root { color-scheme: light; } html, body { background: #e9e5dd !important; } @page { size: A4; margin: 11mm 14mm; } @media print { html, body { background: #fff !important; } }`}</style>
      <PrintButton />
      <article
        className="mx-auto max-w-[210mm] bg-white px-[14mm] py-[11mm] text-[9.3pt] leading-[1.38] shadow-2xl print:max-w-none print:p-0 print:shadow-none"
        style={{ color: MUTED, fontFamily: 'Arial, Helvetica, sans-serif' }}
      >
        {/* header */}
        <header className="flex items-center gap-[12pt] pb-[9pt]" style={{ borderBottom: `1.2pt solid ${GOLD}` }}>
          <svg viewBox={MARK.viewBox} className="h-[52pt] w-auto flex-none" aria-label="RK monogram" role="img">
            <defs>
              <linearGradient id="cvgold" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#b8935a" />
                <stop offset="0.5" stopColor="#8a6a35" />
                <stop offset="1" stopColor="#c9a96e" />
              </linearGradient>
            </defs>
            <path d={MARK.d} fill="url(#cvgold)" fillRule="evenodd" />
          </svg>
          <div aria-hidden className="h-[46pt] w-px flex-none" style={{ background: GOLD_LIGHT }} />
          <div className="min-w-0 flex-1">
            <h1 className="text-[24pt] leading-none" style={{ color: INK, fontFamily: 'Georgia, "Times New Roman", serif' }}>
              {profile.name}
            </h1>
            <p className="mt-[4pt] text-[10.5pt] font-bold" style={{ color: GOLD }}>
              Full-Stack Software Engineer | Web Apps, ERP Systems and Brand Identity
            </p>
            <p className="mt-[4pt] text-[8.8pt]">
              {profile.location} | {profile.phone} | {profile.email}
            </p>
            <p className="text-[8.8pt]">
              {strip(profile.website)} | {strip(profile.linkedin)} | {strip(profile.github)}
            </p>
          </div>
        </header>

        <Section title="Summary">
          <p>{profile.summary}</p>
        </Section>

        <Section title="Experience">
          {experience.map((e) => (
            <Entry key={e.id} title={e.role} right={e.period} sub={`${e.company} | ${plain(e.location)}`}>
              <Bullets items={e.points} />
            </Entry>
          ))}
        </Section>

        <Section title="Projects">
          {featured.map((p) => (
            <Entry
              key={p.id}
              title={
                <>
                  {p.title} <span className="font-normal">| {plain(p.category)}</span>
                </>
              }
              right={p.year}
              sub={`${plain(p.role)} | ${strip(p.link)}`}
            >
              <Bullets items={[p.description]} />
              <p className="mt-[1pt] text-[8.6pt]">
                <span className="font-bold" style={{ color: INK }}>
                  Technologies:{' '}
                </span>
                {p.tags.join(', ')}
              </p>
            </Entry>
          ))}
        </Section>

        <Section title="Skills">
          <div className="space-y-[2pt]">
            {skills.map((s) => (
              <p key={s.category}>
                <span className="font-bold" style={{ color: INK }}>
                  {s.category === 'Languages' ? 'Programming languages' : s.category}:
                </span>{' '}
                {s.items.join(', ')}
              </p>
            ))}
            <p>
              <span className="font-bold" style={{ color: INK }}>
                Services:
              </span>{' '}
              {services.map((s) => s.title).join(', ')}
            </p>
            <p>
              <span className="font-bold" style={{ color: INK }}>
                Spoken languages:
              </span>{' '}
              {profile.languages.join(', ')}
            </p>
          </div>
        </Section>

        <Section title="Certifications">
          <div className="space-y-[4pt]">
            {certGroups.map((g) => (
              <div key={g.issuer} className="break-inside-avoid">
                <p className="flex items-baseline justify-between gap-4">
                  <span className="font-bold" style={{ color: INK }}>
                    {g.issuer}
                    {g.via && <span className="font-normal"> (via {g.via})</span>}
                  </span>
                  <span className="whitespace-nowrap text-[8.8pt]" style={{ color: GOLD }}>
                    {[...g.years].sort().join(', ')}
                  </span>
                </p>
                <p>{g.items.join('; ')}</p>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Education">
          {education.map((ed) => (
            <Entry
              key={ed.id}
              title={ed.degree}
              right={ed.period.startsWith('GPA') ? undefined : ed.period}
              sub={`${ed.school}, ${ed.detail}${ed.period.startsWith('GPA') ? ` | ${ed.period}` : ''}`}
            />
          ))}
        </Section>
      </article>
    </div>
  );
}
