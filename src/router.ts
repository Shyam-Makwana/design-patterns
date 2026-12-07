import { useEffect, useState, type MouseEvent } from 'react';

export type Route = { page: 'home' } | { page: 'quiz' } | { page: 'pattern'; slug: string } | { page: 'missing' };

export function parse(path: string): Route {
  const p = path.replace(/\/+$/, '') || '/';
  if (p === '/') return { page: 'home' };
  if (p === '/quiz') return { page: 'quiz' };
  const m = p.match(/^\/([a-z-]+)$/);
  return m ? { page: 'pattern', slug: m[1] } : { page: 'missing' };
}

export function go(path: string) {
  if (path === location.pathname) return;
  history.pushState(null, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
  window.scrollTo(0, 0);
}

export function useRoute() {
  const [route, setRoute] = useState(() => parse(location.pathname));
  useEffect(() => {
    const on = () => setRoute(parse(location.pathname));
    window.addEventListener('popstate', on);
    return () => window.removeEventListener('popstate', on);
  }, []);
  return route;
}

/** Plain left clicks on internal links use the client router; modified clicks keep browser behavior. */
export function linkClick(e: MouseEvent<HTMLAnchorElement>) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  go(e.currentTarget.getAttribute('href') ?? '/');
}
