import type { Metadata } from 'next';
import Shell from '@/components/site/Shell';
import { Arrow } from '@/components/site/marks';
import './(site)/site.css';

export const metadata: Metadata = {
  title: 'Not found · Gabrio Lina',
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <html lang="en">
      <body data-section="home">
        <Shell>
          <h1 className="section-title">
            Nothing <em>here</em>
          </h1>
          <p>This page doesn’t exist, or it moved when the site was rebuilt.</p>
          <p>
            <a href="/">
              Start from the beginning <Arrow to="on" />
            </a>
          </p>
        </Shell>
      </body>
    </html>
  );
}
