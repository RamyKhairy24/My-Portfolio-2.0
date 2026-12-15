import type { Metadata, Viewport } from 'next';
import { content } from '@/lib/content';
import { PrintButton } from './PrintButton';

export const metadata: Metadata = {
  title: 'CV',
  description: `Curriculum vitae of ${content.profile.name}, ${content.profile.title}.`,
};

// The site is dark; the CV must print on white paper (Chrome paints page margins in the scheme colour).
export const viewport: Viewport = { colorScheme: 'light', themeColor: '#e9e5dd' };

const strip = (u: string) => u.replace(/^https?:\/\//, '').replace(/\/$/, '');

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-4 break-inside-auto">
      <h2 className="mb-2 flex items-center gap-3 font-wide text-[8.5pt] font-semibold uppercase tracking-[0.28em] text-[#8a6a35]">
        {title}
        <span className="h-px flex-1 bg-[#d9cdb5]" />
      </h2>
      {children}
    </section>
  );
}

export default function CVPage() {
  const { profile, experience, projects, education, certificates, skills, brandWork, services } = content;
  const featured = projects.filter((p) => p.featured);

  return (
    <div className="min-h-screen bg-[#e9e5dd] py-10 print:bg-white print:py-0">
      <style>{`:root { color-scheme: light; } html, body { background: #e9e5dd !important; } @page { size: A4; margin: 11mm 14mm; } @media print { html, body { background: #fff !important; } }`}</style>
      <PrintButton />
      <article className="mx-auto max-w-[210mm] bg-white px-[14mm] py-[13mm] font-sans text-[9pt] leading-[1.42] text-[#1d1d22] shadow-2xl print:max-w-none print:p-0 print:shadow-none">
        {/* header */}
        <header className="flex items-start justify-between gap-6 border-b border-[#d9cdb5] pb-4">
          <div>
            <h1 className="font-serif text-[30pt] font-medium leading-none tracking-tight text-[#0b0b12]">{profile.name}</h1>
            <p className="mt-1.5 font-wide text-[9pt] uppercase tracking-[0.3em] text-[#8a6a35]">{profile.title}</p>
            <p className="mt-3 flex flex-wrap gap-x-3 gap-y-0.5 text-[8.5pt] text-[#4a4a55]">
              <span>{profile.location}</span>
              <span>·</span>
              <a href={`mailto:${profile.email}`}>{profile.email}</a>
              <span>·</span>
              <span>{profile.phone}</span>
            </p>
            <p className="mt-0.5 flex flex-wrap gap-x-3 text-[8.5pt] text-[#4a4a55]">
              <a href={profile.website}>{strip(profile.website)}</a>
              <span>·</span>
              <a href={profile.linkedin}>{strip(profile.linkedin).replace('www.', '')}</a>
              <span>·</span>
              <a href={profile.github}>{strip(profile.github)}</a>
            </p>
          </div>
          <span className="rk-mark mt-1 block h-[58px] w-[51px] flex-none text-[#0b0b12]" role="img" aria-label="RK monogram" />
        </header>

        <Section title="Summary">
          <p className="text-[#33333b]">{profile.summary}</p>
        </Section>

        <Section title="Experience">
          <div className="space-y-3">
            {experience.map((e) => (
              <div key={e.id} className="break-inside-avoid">
                <div className="flex items-baseline justify-between gap-4">
                  <h3 className="font-semibold text-[#0b0b12]">
                    {e.role} <span className="font-normal text-[#4a4a55]">· {e.company}</span>
                  </h3>
                  <span className="whitespace-nowrap text-[8.3pt] text-[#6b6b75]">{e.period}</span>
                </div>
                <p className="text-[8.3pt] italic text-[#6b6b75]">{e.location}</p>
                <ul className="mt-1 list-disc space-y-0.5 pl-4 marker:text-[#b8935a]">
                  {e.points.map((p, i) => (
                    <li key={i}>{p}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Selected projects">
          <div className="space-y-3">
            {featured.map((p) => (
              <div key={p.id} className="break-inside-avoid">
                <div className="flex items-baseline justify-between gap-4">
                  <h3 className="font-semibold text-[#0b0b12]">
                    {p.title} <span className="font-normal text-[#4a4a55]">· {p.category}</span>
                  </h3>
                  <a href={p.link} className="whitespace-nowrap text-[8.3pt] text-[#8a6a35]">
                    {strip(p.link).length > 34 ? `${strip(p.link).slice(0, 32)}…` : strip(p.link)}
                  </a>
                </div>
                <ul className="mt-0.5 list-disc space-y-0.5 pl-4 marker:text-[#b8935a]">
                  <li>{p.description}</li>
                  {p.highlights.filter((h) => !/^Co-founded/.test(h)).slice(0, 1).map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                </ul>
                <p className="mt-0.5 text-[8.2pt] text-[#6b6b75]">
                  <span className="font-medium text-[#4a4a55]">Stack:</span> {p.tags.join(', ')}
                </p>
              </div>
            ))}
            <div className="break-inside-avoid">
              <div className="flex items-baseline justify-between gap-4">
                <h3 className="font-semibold text-[#0b0b12]">
                  Ramy&apos;s Universe <span className="font-normal text-[#4a4a55]">· Personal portfolio</span>
                </h3>
                <a href={profile.website} className="whitespace-nowrap text-[8.3pt] text-[#8a6a35]">
                  {strip(profile.website)}
                </a>
              </div>
              <ul className="mt-0.5 list-disc space-y-0.5 pl-4 marker:text-[#b8935a]">
                <li>
                  Cinematic portfolio with a hand-written WebGL galaxy, scroll-driven camera, portal page transitions and a password-protected
                  admin that publishes content through Git commits.
                </li>
              </ul>
              <p className="mt-0.5 text-[8.2pt] text-[#6b6b75]">
                <span className="font-medium text-[#4a4a55]">Stack:</span> Next.js 16, React 19, TypeScript, WebGL, Motion, Lenis, Tailwind CSS 4, Zod, JWT
              </p>
            </div>
          </div>
        </Section>

        <Section title="Brand & creative work">
          <p className="mb-1.5 text-[#33333b]">
            Services: {services.map((s) => s.title).join(' · ')}.
          </p>
          <ul className="grid grid-cols-2 gap-x-6 gap-y-0.5">
            {brandWork.map((b) => (
              <li key={b.id}>
                <span className="font-medium text-[#0b0b12]">{b.title}</span>
                <span className="text-[#6b6b75]">
                  {' '}
                  · {b.kind === 'film' ? 'Promotional video' : b.kind === 'package' ? 'Brand package' : 'Brand identity'}
                  {b.client && b.client !== 'Personal brand' && !b.title.includes(b.client.split(' ·')[0]) ? `, ${b.client.split(' ·')[0]}` : ''}
                </span>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Skills">
          <dl className="space-y-1">
            {skills.map((s) => (
              <div key={s.category} className="grid grid-cols-[30mm_1fr] gap-2">
                <dt className="font-semibold text-[#0b0b12]">{s.category}</dt>
                <dd className="text-[#33333b]">{s.items.join(', ')}</dd>
              </div>
            ))}
            <div className="grid grid-cols-[30mm_1fr] gap-2">
              <dt className="font-semibold text-[#0b0b12]">Languages</dt>
              <dd className="text-[#33333b]">{profile.languages.join(', ')}</dd>
            </div>
          </dl>
        </Section>

        <Section title="Education">
          <div className="space-y-1.5">
            {education.map((ed) => (
              <div key={ed.id} className="flex items-baseline justify-between gap-4 break-inside-avoid">
                <p>
                  <span className="font-semibold text-[#0b0b12]">{ed.degree}</span>
                  <span className="text-[#4a4a55]"> · {ed.school}, {ed.detail}</span>
                </p>
                <span className="whitespace-nowrap text-[8.3pt] text-[#6b6b75]">{ed.period}</span>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Certifications">
          <ul className="grid grid-cols-2 gap-x-6 gap-y-0.5">
            {certificates.map((c) => (
              <li key={c.id} className="break-inside-avoid">
                <span className="font-medium text-[#0b0b12]">{c.title}</span>
                <span className="text-[#6b6b75]">
                  {' '}
                  · {c.issuer.replace(' via Coursera', '')}, {c.date}
                </span>
              </li>
            ))}
          </ul>
        </Section>
      </article>
    </div>
  );
}
