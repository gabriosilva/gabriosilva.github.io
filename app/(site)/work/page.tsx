import type { Metadata } from 'next';
import Shell from '@/components/site/Shell';
import { Arrow, Hours } from '@/components/site/marks';
import { GROUPS, WORK } from '@/content/work';
import { JsonLd, pageMeta, workJsonLd } from '@/lib/seo';

export const metadata: Metadata = pageMeta({
  title: 'Work',
  description:
    'Gabrio Lina’s work as a software engineer: trade allocation and digital signing at Morgan Stanley, electronic trading at BTG Pactual, and projects from hackathons and university.',
  path: '/work/',
});

export default function WorkPage() {
  return (
    <>
      <JsonLd data={workJsonLd()} />
      <Shell page="work">
        <section className="employment">
          <aside>
            <h1>Work</h1>
            <p>
              Software engineering, currently putting my mind into backend
              systems, interfaces and the stuff in between.
            </p>
            <figure className="instrument">
              <Hours name="engine" />
            </figure>
          </aside>
          <div>
            {GROUPS.map((group) => (
              <section key={group.id}>
                <h2>{group.title}</h2>
                {group.blurb && <p>{group.blurb}</p>}
                {WORK.filter((w) => w.group === group.id).map((w) => (
                  <details key={w.slug} id={w.slug} open={w.group === 'now'}>
                    <summary>
                      <span>
                        <small>{w.period}</small>
                        <strong>{w.org}</strong>
                        {w.title}
                      </span>
                    </summary>
                    <div>
                      {w.role && <i>{w.role}</i>}
                      <p>{w.summary}</p>
                      {w.highlights && (
                        <ul>
                          {w.highlights.map((line) => (
                            <li key={line}>{line}</li>
                          ))}
                        </ul>
                      )}
                      <small>{w.stack.join('\u3000·\u3000')}</small>
                      {w.links?.map((link) => (
                        <p key={link.href}>
                          <a href={link.href}>
                            {link.label} <Arrow to="out" />
                          </a>
                        </p>
                      ))}
                      {w.note && <p>{w.note}</p>}
                    </div>
                  </details>
                ))}
              </section>
            ))}
          </div>
        </section>
      </Shell>
    </>
  );
}
