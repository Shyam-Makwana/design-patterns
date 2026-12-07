import { useEffect, useState } from 'react';
import { bySlug, CATALOG } from '../catalog';
import { loadAll } from '../registry';
import { linkClick } from '../router';
import type { PatternContent } from '../types';

const ROUNDS = 10;

interface Question { scenario: string; answer: string; options: string[] }

const shuffle = <T,>(a: T[]) => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};

function makeQuiz(all: Map<string, PatternContent>): Question[] {
  const pool = shuffle([...all].flatMap(([slug, p]) => p.scenarios.map((s) => ({ slug, s }))));
  const used = new Set<string>();
  const qs: Question[] = [];
  for (const { slug, s } of pool) {
    if (used.has(slug)) continue;
    used.add(slug);
    const fam = bySlug.get(slug)!.family;
    // Distractors come from the same family first, so the choice takes real thought.
    const near = shuffle(CATALOG.filter((e) => e.slug !== slug && e.family === fam)).map((e) => e.slug);
    const far = shuffle(CATALOG.filter((e) => e.slug !== slug && e.family !== fam)).map((e) => e.slug);
    const wrong = [...near.slice(0, 2), ...far].slice(0, 3);
    qs.push({ scenario: s, answer: slug, options: shuffle([slug, ...wrong]) });
    if (qs.length === ROUNDS) break;
  }
  return qs;
}

export function Quiz() {
  const [all, setAll] = useState<Map<string, PatternContent> | null>(null);
  const [qs, setQs] = useState<Question[]>([]);
  const [n, setN] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => Number(localStorage.getItem('dp-best') || 0));

  useEffect(() => {
    document.title = 'Design patterns quiz: pick the pattern that fits | Design Patterns';
    loadAll().then((m) => { setAll(m); setQs(makeQuiz(m)); });
  }, []);

  if (!all || qs.length === 0) return <main className="quiz"><p className="loading">Loading questions…</p></main>;

  const restart = () => { setQs(makeQuiz(all)); setN(0); setPicked(null); setScore(0); };

  if (n >= qs.length) {
    return (
      <main className="quiz">
        <h1>You got {score} of {qs.length}</h1>
        <p className="lede">{score === qs.length ? 'Perfect round. You know your patterns.' : score >= qs.length * 0.7 ? 'Strong. Review the ones you missed and go again.' : 'A good start. Open a few patterns, play with them, then try again.'}</p>
        <p className="quiz-best">Your best so far: {Math.max(best, score)} of {qs.length}</p>
        <div className="controls">
          <button type="button" className="btn btn-primary btn-big" onClick={restart}>Play again</button>
          <a className="btn btn-big" href="/" onClick={linkClick}>Browse patterns</a>
        </div>
      </main>
    );
  }

  const q = qs[n];
  const right = bySlug.get(q.answer)!;
  const choose = (slug: string) => {
    if (picked) return;
    setPicked(slug);
    if (slug === q.answer) {
      const s = score + 1;
      setScore(s);
      if (n === qs.length - 1 && s > best) { setBest(s); try { localStorage.setItem('dp-best', String(s)); } catch { /* private mode */ } }
    } else if (n === qs.length - 1 && score > best) {
      setBest(score);
      try { localStorage.setItem('dp-best', String(score)); } catch { /* private mode */ }
    }
  };

  return (
    <main className="quiz">
      <div className="quiz-top">
        <span>Question {n + 1} of {qs.length}</span>
        <span>Score {score}</span>
      </div>
      <div className="quiz-bar" aria-hidden="true"><span style={{ width: `${(n / qs.length) * 100}%` }} /></div>
      <h1 className="quiz-q">{q.scenario}</h1>
      <p className="hint">Which pattern fits best?</p>
      <div className="quiz-options">
        {q.options.map((slug) => {
          const e = bySlug.get(slug)!;
          const state = !picked ? '' : slug === q.answer ? ' opt-right' : slug === picked ? ' opt-wrong' : ' opt-faded';
          return (
            <button key={slug} type="button" className={`opt fam-${e.family}${state}`} onClick={() => choose(slug)} disabled={!!picked}>
              <span className="tile-symbol">{e.symbol}</span>
              <span>{e.name}</span>
            </button>
          );
        })}
      </div>
      {picked && (
        <div className={picked === q.answer ? 'verdict verdict-right' : 'verdict verdict-wrong'} role="status">
          <p><strong>{picked === q.answer ? 'Correct.' : `Not quite. It is ${right.name}.`}</strong> {all.get(q.answer)!.intent}</p>
          <div className="controls">
            <button type="button" className="btn btn-primary" onClick={() => { setN(n + 1); setPicked(null); }} autoFocus>
              {n === qs.length - 1 ? 'See my score' : 'Next question'}
            </button>
            <a className="btn" href={`/${q.answer}`} onClick={linkClick}>Open {right.name}</a>
          </div>
        </div>
      )}
    </main>
  );
}
