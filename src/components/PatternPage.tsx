import { useEffect, useState } from 'react';
import { bySlug, CATALOG, familyOf } from '../catalog';
import { highlight } from '../highlight';
import { loadPattern } from '../registry';
import { linkClick } from '../router';
import type { PatternContent } from '../types';
import { Tile } from './Tile';

const REPO = 'https://github.com/Shyam-Makwana/design-patterns/tree/master/java/';

function Code({ code }: { code: PatternContent['code'] }) {
  const [lang, setLang] = useState<'ts' | 'java'>(() => (localStorage.getItem('dp-lang') === 'java' ? 'java' : 'ts'));
  const [copied, setCopied] = useState(false);
  const pick = (l: 'ts' | 'java') => {
    setLang(l);
    try { localStorage.setItem('dp-lang', l); } catch { /* private mode */ }
  };
  const copy = async () => {
    await navigator.clipboard.writeText(code[lang]);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <div className="code">
      <div className="code-bar">
        <div className="code-tabs" role="tablist" aria-label="Language">
          <button type="button" role="tab" aria-selected={lang === 'ts'} onClick={() => pick('ts')}>TypeScript</button>
          <button type="button" role="tab" aria-selected={lang === 'java'} onClick={() => pick('java')}>Java</button>
        </div>
        <button type="button" className="code-copy" onClick={copy}>{copied ? 'Copied' : 'Copy'}</button>
      </div>
      <pre tabIndex={0}><code>{highlight(code[lang])}</code></pre>
    </div>
  );
}

export function PatternPage({ slug }: { slug: string }) {
  const entry = bySlug.get(slug)!;
  const [p, setP] = useState<PatternContent | null | undefined>(undefined);

  useEffect(() => {
    let live = true;
    setP(undefined);
    loadPattern(slug).then((c) => live && setP(c));
    return () => { live = false; };
  }, [slug]);

  useEffect(() => {
    document.title = `${entry.name} pattern: ${entry.blurb.toLowerCase()} | Design Patterns`;
  }, [entry]);

  const i = CATALOG.indexOf(entry);
  const prev = CATALOG[(i - 1 + CATALOG.length) % CATALOG.length];
  const next = CATALOG[(i + 1) % CATALOG.length];
  const fam = familyOf(entry.family);

  return (
    <main className={`pattern fam-${entry.family}`}>
      <header className="pattern-head">
        <div className="pattern-symbol" aria-hidden="true">{entry.symbol}</div>
        <div>
          <p className="pattern-family"><a href="/" onClick={linkClick}>{fam.name}</a>: {fam.about.toLowerCase()}</p>
          <h1>{entry.name}</h1>
          {p?.aka && <p className="pattern-aka">Also called {p.aka.join(', ')}</p>}
          <p className="pattern-intent">{p ? p.intent : entry.blurb}</p>
        </div>
      </header>

      {p === undefined && <p className="loading">Loading…</p>}
      {p === null && <p className="loading">This pattern is still being written. Check back soon.</p>}

      {p && (
        <>
          <div className="pattern-grid">
            <section className="explain">
              <h2>The problem</h2>
              <p>{p.problem}</p>
              <h2>The idea</h2>
              <p>{p.solution}</p>
              <p className="analogy"><strong>Think of it like this.</strong> {p.analogy}</p>
            </section>
            <section className="playground" aria-label="Playground">
              <h2>Try it</h2>
              <p className="hint">{p.demoHint}</p>
              <p.Demo />
            </section>
          </div>

          <section className="block">
            <h2>In code</h2>
            <Code code={p.code} />
            {entry.javaFolder && (
              <p className="repo-note">
                There is also a runnable Java version in the repo: <a href={REPO + entry.javaFolder}>java/{entry.javaFolder}</a>
              </p>
            )}
          </section>

          <section className="block lists">
            <div>
              <h2>Use it when</h2>
              <ul>{p.useWhen.map((x) => <li key={x}>{x}</li>)}</ul>
            </div>
            <div>
              <h2>Skip it when</h2>
              <ul>{p.avoidWhen.map((x) => <li key={x}>{x}</li>)}</ul>
            </div>
            <div>
              <h2>You have seen it in</h2>
              <ul>{p.inTheWild.map((x) => <li key={x}>{x}</li>)}</ul>
            </div>
          </section>

          {p.related.length > 0 && (
            <section className="block">
              <h2>Related patterns</h2>
              <div className="related">
                {p.related.map((s) => bySlug.get(s)).filter((e) => e !== undefined).map((e) => <Tile key={e.slug} entry={e} />)}
              </div>
            </section>
          )}
        </>
      )}

      <nav className="pager" aria-label="More patterns">
        <a href={`/${prev.slug}`} onClick={linkClick}><span>Previous</span>{prev.name}</a>
        <a href={`/${next.slug}`} onClick={linkClick} className="pager-next"><span>Next</span>{next.name}</a>
      </nav>
    </main>
  );
}
