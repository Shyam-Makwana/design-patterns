import { useEffect, useState } from 'react';
import { bySlug } from './catalog';
import { Home } from './components/Home';
import { PatternPage } from './components/PatternPage';
import { Quiz } from './components/Quiz';
import { linkClick, useRoute } from './router';

function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme === 'dark' || (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches));
  const flip = () => {
    const t = dark ? 'light' : 'dark';
    document.documentElement.dataset.theme = t;
    try { localStorage.setItem('dp-theme', t); } catch { /* private mode */ }
    setDark(!dark);
  };
  return (
    <button type="button" className="theme" onClick={flip} aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}>
      {dark ? 'Light' : 'Dark'}
    </button>
  );
}

export default function App() {
  const route = useRoute();
  const known = route.page !== 'pattern' || bySlug.has(route.slug);

  useEffect(() => {
    if (route.page === 'home') document.title = 'Design Patterns: learn every pattern by playing with it';
    if (!known || route.page === 'missing') document.title = 'Page not found | Design Patterns';
  }, [route, known]);

  return (
    <div className="app">
      <a className="skip" href="#content">Skip to content</a>
      <header className="top">
        <a className="brand" href="/" onClick={linkClick}>
          <span className="brand-mark" aria-hidden="true">Dp</span>
          <span>Design Patterns</span>
        </a>
        <nav>
          <a href="/" onClick={linkClick} aria-current={route.page === 'home' ? 'page' : undefined}>Patterns</a>
          <a href="/quiz" onClick={linkClick} aria-current={route.page === 'quiz' ? 'page' : undefined}>Quiz</a>
          <ThemeToggle />
        </nav>
      </header>
      <div id="content">
        {route.page === 'home' && <Home />}
        {route.page === 'quiz' && <Quiz />}
        {route.page === 'pattern' && known && <PatternPage slug={route.slug} />}
        {(route.page === 'missing' || !known) && (
          <main className="missing">
            <h1>That page is not here</h1>
            <p className="lede">The pattern may have a different name. Search the table to find it.</p>
            <a className="btn btn-primary btn-big" href="/" onClick={linkClick}>See all patterns</a>
          </main>
        )}
      </div>
      <footer className="footer">
        <p>Made by <a href="https://shyammakwana.com">Shyam Makwana</a>. Code on <a href="https://github.com/Shyam-Makwana/design-patterns">GitHub</a>.</p>
      </footer>
    </div>
  );
}
