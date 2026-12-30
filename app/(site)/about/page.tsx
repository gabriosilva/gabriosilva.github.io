import type { Metadata } from 'next';
import Shell from '@/components/site/Shell';
import { PATHS } from '@/components/site/court/paths.js';
import { Arrow, Hours } from '@/components/site/marks';
import { SITE } from '@/content/site';
import { AWARDS, JsonLd, aboutJsonLd, pageMeta } from '@/lib/seo';

export const metadata: Metadata = pageMeta({
  title: 'About',
  description:
    'Gabrio Lina is a software engineer at Morgan Stanley, currently in São Paulo. He studied Computer Science at Inteli, used to make films and still plays the piano.',
  path: '/about/',
  type: 'profile',
});

export default function AboutPage() {
  return (
    <>
      <JsonLd data={aboutJsonLd()} />
      <Shell page="about">
        <section className="bio">
          <div>
            <h1 aria-label="About">
              <span className="sr">A</span>
              <Hours name="letter" />
              <span>bout</span>
            </h1>
            <p>
              I’m Gabrio, a software engineer, currently at Morgan Stanley,
              working on trade allocation, payments and digital signing.
            </p>
            <p>
              I used to make films, and{' '}
              <a href={PATHS.human}>I still play piano.</a>
            </p>
            <h2>Get in touch</h2>
            <p>
              Currently in São Paulo, but wherever you are, feel free to talk to
              me on{' '}
              <a href={SITE.links.linkedin}>
                LinkedIn <Arrow to="out" />
              </a>
            </p>
          </div>
          <div>
            <h2>How I got here</h2>
            <p>
              I studied Computer Science at Inteli, where every term we built
              something for a real company. Some of the things we made: a flight
              route planner, a compiler for therapy activities, and an agent
              that learns to match trades.
            </p>
            <p>
              Before that I was a site reliability engineer. Lately I’ve been
              learning C++ by writing neural networks from scratch.
            </p>
            <p>
              <a href={PATHS.work}>
                Work in detail <Arrow to="on" />
              </a>
            </p>
            <h2>Awards</h2>
            <ul>
              {AWARDS.map((award) => (
                <li key={award}>{award}</li>
              ))}
            </ul>
            <h2 id="photos">Photos</h2>
            <p>
              The photos here are mine. If you like one and want to use it, just
              ask me on <a href={SITE.links.linkedin}>LinkedIn</a>.
            </p>
          </div>
        </section>
      </Shell>
    </>
  );
}
