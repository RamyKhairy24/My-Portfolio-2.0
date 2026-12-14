import type { Metadata, Viewport } from 'next';
import { Cormorant_Garamond, Inter, Montserrat } from 'next/font/google';
import './globals.css';
import { content } from '@/lib/content';

const serif = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600'],
  style: ['normal', 'italic'],
  variable: '--font-cormorant',
  display: 'swap',
});
const wide = Montserrat({ subsets: ['latin'], weight: ['300', '400', '500', '600'], variable: '--font-montserrat', display: 'swap' });
const sans = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });

const { profile } = content;
const SITE = profile.website;
const DESCRIPTION = `${profile.title} in ${profile.location}. ${profile.tagline}`;

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#06060a',
  colorScheme: 'dark',
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: {
    default: `Ramy's Universe | ${profile.name}, ${profile.title}`,
    template: `%s | Ramy's Universe`,
  },
  description: DESCRIPTION,
  keywords: [
    'Ramy Khairy',
    "Ramy's Universe",
    'Backend Engineer',
    'Full-Stack Developer',
    'ASP.NET Core',
    'Next.js',
    'NestJS',
    'Egypt',
    'Alexandria',
  ],
  authors: [{ name: profile.name, url: SITE }],
  creator: profile.name,
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    url: SITE,
    title: `Ramy's Universe | ${profile.name}`,
    description: DESCRIPTION,
    siteName: "Ramy's Universe",
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: `Ramy's Universe | ${profile.name}`,
    description: DESCRIPTION,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${serif.variable} ${wide.variable} ${sans.variable}`} suppressHydrationWarning>
      <head>
        {/* Returning visitors (same session) skip the intro without a flash of it */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(sessionStorage.getItem('ru-intro')||matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('ru-seen')}catch(e){}`,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
