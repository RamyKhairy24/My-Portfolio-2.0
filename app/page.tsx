import { content } from '@/lib/content';
import { Universe } from '@/components/universe/Universe';

export default function Home() {
  const { profile } = content;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: profile.name,
    jobTitle: profile.title,
    url: profile.website,
    email: `mailto:${profile.email}`,
    address: { '@type': 'PostalAddress', addressLocality: 'Alexandria', addressCountry: 'EG' },
    sameAs: [profile.linkedin, profile.github],
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Universe content={content} />
    </>
  );
}
