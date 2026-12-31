import type { Metadata } from 'next';
import './desk.css';

export const metadata: Metadata = { title: 'Writing desk' };

export default function DeskLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
