import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import './designs.css';
import { PwaRegister } from '@/components/PwaRegister';

const roboto = localFont({
  src: './fonts/Roboto-Variable.woff2',
  weight: '100 900',
  style: 'normal',
  variable: '--font-roboto',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: '#080808',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  applicationName: 'Audionix',
  authors: [{ name: 'Nugroho Yuli Rahmadhani' }],
  creator: 'Nugroho Yuli Rahmadhani',
  publisher: 'Nugroho Yuli Rahmadhani',
  generator: 'Audionix 1.5.0',
  icons: {
    icon: [
      { url: '/icons/icon.svg', type: 'image/svg+xml' },
      { url: '/icons/favicon-48.png', sizes: '48x48', type: 'image/png' },
    ],
    apple: '/icons/apple-touch-icon.png',
  },
  appleWebApp: { capable: true, title: 'Audionix', statusBarStyle: 'black-translucent' },
  title: 'Audionix — Music Player',
  description:
    'Pemutar musik web berbasis YouTube Music dengan lirik sinkron, empat pilihan desain, dan hanya lagu versi audio (bukan video musik).',
  openGraph: {
    title: 'Audionix — Music Player',
    description:
      'Pemutar musik web berbasis YouTube Music dengan lirik sinkron, empat pilihan desain, dan hanya lagu versi audio (bukan video musik).',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Audionix — Music Player',
    description:
      'Pemutar musik web berbasis YouTube Music dengan lirik sinkron, empat pilihan desain, dan hanya lagu versi audio (bukan video musik).',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      data-design="neo-brutalism"
      className={`dark ${roboto.variable}`}
      suppressHydrationWarning
    >
      <body
        className="min-h-screen bg-[var(--m3-bg)] text-[#1A1C20] dark:text-[#E6E8EE] selection:bg-[var(--m3-primary-soft)] selection:text-[var(--m3-primary)] transition-colors duration-200"
        suppressHydrationWarning
      >
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}
