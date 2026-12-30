import type { Metadata, Viewport } from 'next';
import { Instrument_Sans, Newsreader } from 'next/font/google';
import Analytics from '@/components/site/Analytics';
import Masthead from '@/components/site/Masthead';
import { SITE } from '@/content/site';
import { siteMeta } from '@/lib/seo';
import './globals.css';

const serif = Newsreader({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  axes: ['opsz'],
  variable: '--font-serif',
  display: 'swap',
});

const sans = Instrument_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

export const metadata: Metadata = siteMeta;

export const viewport: Viewport = {
  themeColor: '#fbfaf7',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${serif.variable} ${sans.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem('theme')==='dark')document.documentElement.dataset.theme='dark'}catch(e){}`,
          }}
        />
      </head>
      <body>
        <Analytics />
        <a className="skip" href="#main">
          Skip to content
        </a>
        <Masthead />
        {children}
        <div className="page">
          <footer className="foot">
            <span>{SITE.name}</span>
            <ul>
              <li>
                <a href={SITE.links.github}>GitHub</a>
              </li>
              <li>
                <a href={SITE.links.linkedin}>LinkedIn</a>
              </li>
            </ul>
          </footer>
        </div>
      </body>
    </html>
  );
}
