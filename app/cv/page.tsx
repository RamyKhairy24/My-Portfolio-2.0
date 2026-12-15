import type { Metadata, Viewport } from 'next';
import { content } from '@/lib/content';
import { PrintButton } from './PrintButton';

export const metadata: Metadata = {
  title: 'CV',
  description: `Curriculum vitae of ${content.profile.name}, ${content.profile.title}.`,
};

// The site is dark; the CV must print on white paper (Chrome paints page margins in the scheme colour).
export const viewport: Viewport = { colorScheme: 'light', themeColor: '#e9e5dd' };

/* ATS-friendly by design: one column, real text only (no images, icons, tables or columns),
   standard section headings, plain bullets, full URLs and consistent dates. */

const plain = (t: string) => t.replace(/\s·\s/g, ', ').replace(/^Co-founder,\s*/i, '').replace(/^./, (c) => c.toUpperCase());
const strip = (u: string) => u.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/$/, '');
const ink = '#111114';
const muted = '#3d3d44';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-[11pt]">
      <h2 className="border-b border-[#b8935a] pb-[2pt] text-[11pt] font-bold" style={{ color: ink }}>
        {title}
      </h2>
      <div className="mt-[5pt]">{children}</div>
    </section>
  );
}

function Entry({ title, right, sub, children }: { title: string; right?: string; sub?: string; children?: React.ReactNode }) {
  return (
    <div className="mt-[6pt] break-inside-avoid first:mt-0">
      <p className="flex justify-between gap-4">
        <strong style={{ color: ink }}>{title}</strong>
        {right && <span className="whitespace-nowrap">{right}</span>}
      </p>
      {sub && <p style={{ color: muted }}>{sub}</p>}
      {children}
    </div>
  );
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="mt-[2pt] list-disc pl-[14pt]">
      {items.map((t, i) => (
        <li key={i}>{t}</li>
      ))}
    </ul>
  );
}

export default function CVPage() {
  const { profile, experience, projects, education, certificates, skills, brandWork, services } = content;
  const featured = projects.filter((p) => p.featured);
  const kind = (k: string) => ({ film: 'Promotional video', package: 'Brand package', product: 'Product design', tutorial: 'Tutorial video' })[k] ?? 'Brand identity';

  return (
    <div className="min-h-screen bg-[#e9e5dd] py-10 print:bg-white print:py-0">
      <style>{`:root { color-scheme: light; } html, body { background: #e9e5dd !important; } @page { size: A4; margin: 12mm 15mm; } @media print { html, body { background: #fff !important; } }`}</style>
      <PrintButton />
      <article
        className="mx-auto max-w-[210mm] bg-white px-[15mm] py-[12mm] text-[9.4pt] leading-[1.36] shadow-2xl print:max-w-none print:p-0 print:shadow-none"
        style={{ color: muted, fontFamily: 'Arial, Helvetica, sans-serif' }}
      >
        <header>
          <h1 className="text-[20pt] font-bold leading-tight" style={{ color: ink }}>
            {profile.name}
          </h1>
          <p className="text-[11pt] font-bold" style={{ color: '#8a6a35' }}>
            Full-Stack Software Engineer | Web Apps, ERP Systems &amp; Brand Identity
          </p>
          <p className="mt-[3pt]">
            {profile.location} | {profile.phone} | {profile.email}
          </p>
          <p>
            LinkedIn: {strip(profile.linkedin)} | GitHub: {strip(profile.github)} | Portfolio: {strip(profile.website)}
          </p>
        </header>

        <Section title="Summary">
          <p>{profile.summary}</p>
        </Section>

        <Section title="Experience">
          {experience.map((e) => (
            <Entry key={e.id} title={`${e.role}, ${e.company}`} right={e.period} sub={plain(e.location)}>
              <Bullets items={e.points} />
            </Entry>
          ))}
        </Section>

        <Section title="Projects">
          {featured.map((p) => (
            <Entry key={p.id} title={`${p.title} | ${plain(p.category)}`} right={p.year} sub={`${plain(p.role)} | ${strip(p.link)}`}>
              <Bullets items={[p.description]} />
              <p className="mt-[1pt]">Technologies: {p.tags.join(', ')}</p>
            </Entry>
          ))}
          <Entry title="Ramy's Universe | Personal portfolio" right="2026" sub={`Design and full-stack engineering | ${strip(profile.website)}`}>
            <Bullets
              items={[
                'Portfolio with a custom WebGL galaxy and a password-protected admin that publishes content through Git commits.',
              ]}
            />
            <p className="mt-[1pt]">Technologies: Next.js 16, React 19, TypeScript, WebGL, Tailwind CSS 4, Zod, JWT</p>
          </Entry>
        </Section>

        <Section title="Brand, Video and Training Work">
          <p>Services: {services.map((s) => s.title).join(', ')}.</p>
          <p className="mt-[2pt]">Portfolio work: {brandWork.map((b) => `${b.title} (${kind(b.kind)})`).join('; ')}.</p>
        </Section>

        <Section title="Skills">
          {skills.map((s) => (
            <p key={s.category}>
              <strong style={{ color: ink }}>{s.category}:</strong> {s.items.join(', ')}
            </p>
          ))}
          <p>
            <strong style={{ color: ink }}>Languages:</strong> {profile.languages.join(', ')}
          </p>
        </Section>

        <Section title="Education">
          {education.map((ed) => (
            <Entry key={ed.id} title={`${ed.degree}, ${ed.school}`} right={ed.period.startsWith('GPA') ? '' : ed.period} sub={ed.period.startsWith('GPA') ? `${ed.detail} | ${ed.period}` : ed.detail} />
          ))}
        </Section>

        <Section title="Certifications">
          <p>{certificates.map((c) => `${c.title.replace(/\s·\s/g, ', ')} (${c.issuer.replace(' via Coursera', ', Coursera')}, ${c.date})`).join('; ')}.</p>
        </Section>
      </article>
    </div>
  );
}
