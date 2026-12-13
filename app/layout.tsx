import type { Metadata, Viewport } from 'next';
import { Poppins, Noto_Sans_Devanagari } from 'next/font/google';
import './globals.css';

const poppins = Poppins({ subsets: ['latin'], weight: ['300', '400', '500', '600', '700'], variable: '--font-sans' });
const deva = Noto_Sans_Devanagari({ subsets: ['devanagari'], weight: ['400', '600'], variable: '--font-mr' });

export const metadata: Metadata = {
  title: 'Morya Complex, Karad | 2 BHK Flats & Office Spaces',
  description:
    'Explore Morya Complex in 3D: a G+5 building in Karad with 20 spacious 2 BHK flats and 4 ground-floor office spaces. Book a site visit today.',
  keywords: ['flats in Karad', '2 BHK Karad', 'office space Karad', 'Morya Complex', 'Satara real estate'],
  openGraph: {
    title: 'Morya Complex, Karad',
    description: '2 BHK flats & office spaces in Karad — explore the building in 3D.',
    type: 'website',
  },
};

export const viewport: Viewport = {
  themeColor: '#1b1410',
  width: 'device-width',
  initialScale: 1,
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'ApartmentComplex',
  name: 'Morya Complex',
  numberOfAccommodationUnits: 24,
  address: { '@type': 'PostalAddress', addressLocality: 'Karad', addressRegion: 'Maharashtra', addressCountry: 'IN' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${poppins.variable} ${deva.variable}`}>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        {children}
      </body>
    </html>
  );
}
