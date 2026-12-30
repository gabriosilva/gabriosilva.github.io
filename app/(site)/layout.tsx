import type { Metadata, Viewport } from 'next';
import Analytics from '@/components/site/Analytics';
import { siteMeta } from '@/lib/seo';
import './site.css';

export const metadata: Metadata = siteMeta;

export const viewport: Viewport = {
  themeColor: '#f7f4ea',
  width: 'device-width',
  initialScale: 1,
  minimumScale: 1,
  viewportFit: 'cover',
};

export default function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        {['roman', 'label', 'italic'].map((font) => (
          <link
            key={font}
            rel="preload"
            href={`/fonts/${font}.woff2`}
            as="font"
            type="font/woff2"
            crossOrigin="anonymous"
          />
        ))}
      </head>
      <body data-section="home" suppressHydrationWarning>
        <script
          dangerouslySetInnerHTML={{
            // The hour people left it in, and the back button: it has to be ours
            // before the framework starts listening, or it would reload. Also
            // whether this browser subscribed, or came from one of the emails.
            __html: `try{if(sessionStorage.hour==='night')document.body.classList.add('dark')}catch(e){}try{if(/[?&]reader\\b/.test(location.search))localStorage.subscribed='1';if(localStorage.subscribed)document.body.classList.add('subscribed')}catch(e){}addEventListener('popstate',function(e){if(window.onWalkBack){e.stopImmediatePropagation();window.onWalkBack()}})`,
          }}
        />
        <Analytics />
        {children}
      </body>
    </html>
  );
}
