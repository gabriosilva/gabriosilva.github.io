import type { Metadata } from 'next';
import type { Entry } from '@/content/field-notes';
import { NEW_YORK } from '@/content/new-york';
import { SITE } from '@/content/site';
import { GROUPS, WORK } from '@/content/work';

// Everything search engines and AI systems read about the site lives here,
// built from the same content files as the pages, so it never drifts.

const OG_IMAGE = {
  url: '/og.png',
  width: 1200,
  height: 630,
  alt: `${SITE.name} — ${SITE.role}`,
};

/** What every page starts from. */
export const siteMeta: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: `${SITE.name} — ${SITE.role}`,
    template: `%s · ${SITE.name}`,
  },
  description: SITE.description,
  authors: [{ name: SITE.name, url: SITE.url }],
  alternates: {
    canonical: '/',
    types: {
      'application/rss+xml': [
        { url: '/field-notes/feed.xml', title: `${SITE.name} — Field notes` },
      ],
    },
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  category: 'technology',
  keywords: [
    'Gabrio Lina',
    'software engineer',
    'Morgan Stanley',
    'São Paulo',
    'Java',
    'Spring Boot',
    'Angular',
    'backend engineer',
    'full-stack engineer',
    'AI agents',
  ],
  openGraph: {
    type: 'website',
    siteName: SITE.name,
    title: SITE.name,
    description: SITE.description,
    url: SITE.url,
    locale: 'en_GB',
    images: [
      {
        url: '/og.png',
        width: 1200,
        height: 630,
        alt: `${SITE.name} — ${SITE.role}`,
      },
    ],
  },
  twitter: { card: 'summary_large_image' },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '16x16 32x32 48x48' },
      { url: '/favicon-16x16.png', type: 'image/png', sizes: '16x16' },
      { url: '/favicon-32x32.png', type: 'image/png', sizes: '32x32' },
      { url: '/favicons/03A.svg', type: 'image/svg+xml', sizes: 'any' },
    ],
    apple: '/apple-touch-icon.png',
  },
};

export const PERSON_ID = `${SITE.url}/#person`;
const WEBSITE_ID = `${SITE.url}/#website`;

/** Full metadata for one page: title, description, canonical URL and share preview. */
export function pageMeta({
  title,
  description,
  shareDescription = description,
  path,
  type = 'website',
  publishedTime,
  modifiedTime,
  absoluteTitle = false,
  noindex = false,
  image,
}: {
  title: string;
  description: string;
  /** For shared links, where there is less room. */
  shareDescription?: string;
  path: string;
  type?: 'website' | 'article' | 'profile';
  publishedTime?: string;
  modifiedTime?: string;
  absoluteTitle?: boolean;
  noindex?: boolean;
  image?: { url: string; width: number; height: number; alt: string };
}): Metadata {
  const shareImage = image ?? OG_IMAGE;
  const shareTitle = absoluteTitle ? title : `${title} · ${SITE.name}`;
  const openGraph =
    type === 'article'
      ? {
          type: 'article' as const,
          publishedTime,
          modifiedTime,
          authors: [SITE.url],
        }
      : type === 'profile'
        ? { type: 'profile' as const, firstName: 'Gabrio', lastName: 'Lina' }
        : { type: 'website' as const };
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: {
      canonical: path,
      types: {
        'application/rss+xml': [
          { url: '/field-notes/feed.xml', title: `${SITE.name} — Field notes` },
        ],
      },
    },
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      ...openGraph,
      siteName: SITE.name,
      locale: 'en_GB',
      title: shareTitle,
      description: shareDescription,
      url: path,
      images: [shareImage],
    },
    twitter: {
      card: 'summary_large_image',
      title: shareTitle,
      description: shareDescription,
      images: [shareImage.url],
    },
  };
}

const CREDIT = {
  creator: { '@type': 'Person', '@id': PERSON_ID, name: SITE.name },
  creditText: SITE.name,
  copyrightNotice: `© 2026 ${SITE.name}`,
  license: `${SITE.url}/about/#photos`,
  acquireLicensePage: `${SITE.url}/about/#photos`,
};

/** Midnight in São Paulo, so that no reader's time zone moves the day. */
const day = (date: string) => `${date}T00:00:00-03:00`;

export const entryMeta = (entry: Entry): Metadata => ({
  ...pageMeta({
    title: entry.title,
    description: entry.description ?? entry.summary,
    shareDescription: entry.summary,
    path: `/field-notes/${entry.slug}/`,
    type: 'article',
    publishedTime: day(entry.date),
    modifiedTime: entry.updated && day(entry.updated),
    image: {
      url: `/og/${entry.slug}.png`,
      width: 1200,
      height: 630,
      alt: entry.image?.alt ?? entry.title,
    },
  }),
  // The site's own are about work, not about this.
  keywords: null,
});

/** The photographs in an entry, with what an image search needs to credit them. */
export const imagesOf = (slug: string) =>
  slug !== 'new-york'
    ? []
    : NEW_YORK.map((photo) => ({
        '@type': 'ImageObject',
        url: `${SITE.url}/field-notes/new-york/${photo.id}-large.jpg`,
        contentUrl: `${SITE.url}/field-notes/new-york/${photo.id}-large.jpg`,
        width: photo.width,
        height: photo.height,
        name: photo.caption,
        caption: photo.alt,
        ...CREDIT,
      }));

export const AWARDS = [
  '1st place, Adapta AI Challenge 2025',
  '1st place, Hackatour Cataratas 2023',
  '2nd place, Brasa Hacks 2022',
  'Finalist, VCIC Brasil',
];

const RECORDING = {
  '@type': 'AudioObject',
  name: 'Second Improvisation',
  description: 'An improvisation on the piano by Gabrio Lina.',
  contentUrl: `${SITE.url}/audio/second-improvisation.m4a`,
  encodingFormat: 'audio/mp4',
  duration: 'PT7M51S',
  creator: { '@id': PERSON_ID },
};

export function person() {
  return {
    '@type': 'Person',
    '@id': PERSON_ID,
    name: SITE.name,
    givenName: 'Gabrio',
    familyName: 'Lina',
    url: SITE.url,
    image: `${SITE.url}/og.png`,
    jobTitle: SITE.role,
    description: SITE.bio,
    worksFor: {
      '@type': 'Organization',
      name: 'Morgan Stanley',
      url: 'https://www.morganstanley.com',
    },
    alumniOf: {
      '@type': 'CollegeOrUniversity',
      name: 'Inteli — Institute of Technology and Leadership',
      url: 'https://www.inteli.edu.br',
    },
    hasOccupation: {
      '@type': 'Occupation',
      name: 'Software Engineer',
      occupationLocation: { '@type': 'City', name: 'São Paulo' },
      skills:
        'Java, Spring Boot, C#, ASP.NET, Angular, TypeScript, Python, FastAPI, Next.js, LangGraph, AWS, Kubernetes, Terraform, PostgreSQL',
    },
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'São Paulo',
      addressCountry: 'BR',
    },
    knowsLanguage: ['English', 'Portuguese'],
    knowsAbout: [
      'Backend engineering',
      'Full-stack development',
      'Trade allocation systems',
      'Payments',
      'Digital signatures',
      'Electronic trading',
      'Transaction cost analysis',
      'Site reliability engineering',
      'AI agents',
      'Reinforcement learning',
      'Compilers',
    ],
    award: AWARDS,
    sameAs: [SITE.links.github, SITE.links.linkedin],
  };
}

function website() {
  return {
    '@type': 'WebSite',
    '@id': WEBSITE_ID,
    url: SITE.url,
    name: SITE.name,
    description: SITE.description,
    inLanguage: 'en',
    author: { '@id': PERSON_ID },
    publisher: { '@id': PERSON_ID },
  };
}

function breadcrumbs(items: { name: string; path: string }[]) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: [{ name: 'Home', path: '/' }, ...items].map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.name,
      item: `${SITE.url}${it.path}`,
    })),
  };
}

const graph = (...nodes: object[]) =>
  JSON.stringify({ '@context': 'https://schema.org', '@graph': nodes });

export const homeJsonLd = () => graph(website(), person());

export const aboutJsonLd = () =>
  graph(
    {
      '@type': 'ProfilePage',
      '@id': `${SITE.url}/about/`,
      url: `${SITE.url}/about/`,
      name: `About ${SITE.name}`,
      isPartOf: { '@id': WEBSITE_ID },
      mainEntity: { '@id': PERSON_ID },
    },
    person(),
    breadcrumbs([{ name: 'About', path: '/about/' }]),
  );

export const workJsonLd = () =>
  graph(
    {
      '@type': 'CollectionPage',
      '@id': `${SITE.url}/work/`,
      url: `${SITE.url}/work/`,
      name: `Work · ${SITE.name}`,
      isPartOf: { '@id': WEBSITE_ID },
      about: { '@id': PERSON_ID },
      mainEntity: {
        '@type': 'ItemList',
        itemListElement: WORK.map((w, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          item: {
            '@type': 'CreativeWork',
            '@id': `${SITE.url}/work/#${w.slug}`,
            url: `${SITE.url}/work/#${w.slug}`,
            name: w.title,
            description: [w.summary, ...(w.highlights ?? [])].join(' '),
            creator: { '@id': PERSON_ID },
            sourceOrganization: { '@type': 'Organization', name: w.org },
            temporalCoverage: w.period,
            keywords: w.stack.join(', '),
            genre: GROUPS.find((g) => g.id === w.group)?.title,
            ...(w.links?.[0] ? { codeRepository: w.links[0].href } : {}),
          },
        })),
      },
    },
    person(),
    breadcrumbs([{ name: 'Work', path: '/work/' }]),
  );

export const fieldNotesJsonLd = (entries: Entry[]) =>
  graph(
    {
      '@type': 'Blog',
      '@id': `${SITE.url}/field-notes/`,
      url: `${SITE.url}/field-notes/`,
      name: `Field notes · ${SITE.name}`,
      description: 'Notes, photographs and a piano recording by Gabrio Lina.',
      author: { '@id': PERSON_ID },
      isPartOf: { '@id': WEBSITE_ID },
      blogPost: entries
        .filter((e) => !e.demo)
        .map((e) => ({
          '@type': 'BlogPosting',
          headline: e.title,
          url: `${SITE.url}/field-notes/${e.slug}/`,
          datePublished: day(e.date),
        })),
    },
    breadcrumbs([{ name: 'Field notes', path: '/field-notes/' }]),
  );

export const entryJsonLd = (e: Entry) =>
  graph(
    {
      '@type': 'BlogPosting',
      '@id': `${SITE.url}/field-notes/${e.slug}/`,
      url: `${SITE.url}/field-notes/${e.slug}/`,
      mainEntityOfPage: `${SITE.url}/field-notes/${e.slug}/`,
      headline: e.title,
      description: e.description ?? e.summary,
      datePublished: day(e.date),
      dateModified: day(e.updated ?? e.date),
      inLanguage: 'en',
      genre: e.kind,
      image: imagesOf(e.slug).length
        ? imagesOf(e.slug)
        : `${SITE.url}/og/${e.slug}.png`,
      ...(e.slug === 'things-that-make-me-feel-human'
        ? { audio: RECORDING }
        : {}),
      author: { '@id': PERSON_ID, name: SITE.name, url: SITE.url },
      isPartOf: { '@id': `${SITE.url}/field-notes/` },
      ...(e.experiment && !e.composed
        ? {
            hasPart: {
              '@type': 'WebApplication',
              name: e.experiment,
              applicationCategory: 'EducationalApplication',
              operatingSystem: 'Any (web browser)',
            },
          }
        : {}),
    },
    person(),
    breadcrumbs([
      { name: 'Field notes', path: '/field-notes/' },
      { name: e.title, path: `/field-notes/${e.slug}/` },
    ]),
  );

export const experimentsJsonLd = () =>
  graph(
    {
      '@type': 'CollectionPage',
      '@id': `${SITE.url}/experiments/`,
      url: `${SITE.url}/experiments/`,
      name: `Experiments · ${SITE.name}`,
      isPartOf: { '@id': WEBSITE_ID },
      author: { '@id': PERSON_ID },
    },
    breadcrumbs([{ name: 'Experiments', path: '/experiments/' }]),
  );

export function JsonLd({ data }: { data: string }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: data.replace(/</g, '\\u003c') }}
    />
  );
}
