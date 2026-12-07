import { useMemo, useState } from 'react';
import { CATALOG, FAMILIES, type Family } from '../catalog';
import { linkClick } from '../router';
import { Tile } from './Tile';

export function Home() {
  const [q, setQ] = useState('');
  const [fam, setFam] = useState<Family | 'all'>('all');

  const match = useMemo(() => {
    const t = q.trim().toLowerCase();
    return new Set(
      CATALOG.filter((e) => (fam === 'all' || e.family === fam) && (!t || `${e.name} ${e.blurb} ${e.symbol}`.toLowerCase().includes(t))).map((e) => e.slug),
    );
  }, [q, fam]);

  return (
    <main className="home">
      <section className="hero">
        <h1>Design patterns you can poke at</h1>
        <p className="lede">
          {CATALOG.length} patterns, from the classic Gang of Four set to the ones that keep cloud services alive. Each one has a plain explanation, a playground you can click through, and code in TypeScript and Java.
        </p>
        <div className="finder">
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search patterns, like undo or cache"
            aria-label="Search patterns"
          />
          <div className="fam-filter" role="group" aria-label="Filter by family">
            <button type="button" aria-pressed={fam === 'all'} onClick={() => setFam('all')}>All</button>
            {FAMILIES.map((f) => (
              <button key={f.id} type="button" aria-pressed={fam === f.id} className={`fam-${f.id}`} onClick={() => setFam(fam === f.id ? 'all' : f.id)}>
                {f.name}
              </button>
            ))}
          </div>
        </div>
        <p className="finder-count" aria-live="polite">
          {match.size === CATALOG.length ? 'Showing every pattern.' : match.size === 0 ? 'No pattern matches that. Try a simpler word.' : `${match.size} of ${CATALOG.length} patterns match.`}
        </p>
      </section>

      <section className="table" aria-label="Pattern table">
        {FAMILIES.map((f) => (
          <div key={f.id} className={`family fam-${f.id}`}>
            <h2 className="family-head">
              <span className="family-name">{f.name}</span>
              <span className="family-about">{f.about}</span>
            </h2>
            <div className="family-tiles">
              {CATALOG.filter((e) => e.family === f.id).map((e) => (
                <Tile key={e.slug} entry={e} dim={!match.has(e.slug)} index={CATALOG.indexOf(e)} />
              ))}
            </div>
          </div>
        ))}
      </section>

      <section className="cta">
        <div>
          <h2>Think you know them?</h2>
          <p>Read a real situation, pick the pattern that fits. Ten rounds, with an explanation after each answer.</p>
        </div>
        <a className="btn btn-primary btn-big" href="/quiz" onClick={linkClick}>Start the quiz</a>
      </section>
    </main>
  );
}
