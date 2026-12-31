import createMDX from '@next/mdx';

// The writing desk only exists while the site is being worked on: its files end
// in .dev.tsx or .dev.ts, which a published build doesn't recognise as pages.
const working = process.env.NODE_ENV === 'development';

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Every page is pre-rendered to static HTML and served by GitHub Pages.
  output: working ? undefined : 'export',
  devIndicators: false,
  trailingSlash: true,
  // Two layouts share the site, so the page for a wrong address stands alone.
  experimental: { globalNotFound: true },
  images: { unoptimized: true },
  pageExtensions: [
    ...(working ? ['dev.tsx', 'dev.ts'] : []),
    'ts',
    'tsx',
    'mdx',
  ],
};

const withMDX = createMDX({});

export default withMDX(nextConfig);
