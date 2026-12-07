// Tiny syntax highlighter for TypeScript and Java snippets.
import type { ReactNode } from 'react';

const KEYWORDS = new Set(
  'abstract async await boolean break case catch class const continue default do else enum export extends final finally for function if implements import instanceof interface let new null private protected public readonly return static super switch this throw throws try type typeof undefined var void while yield of in as true false int long double float char byte short synchronized volatile package'.split(' '),
);

const TOKEN = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|(\b\d+(?:\.\d+)?\b)|(@\w+)|(\b[A-Za-z_$][\w$]*\b)/g;

export function highlight(code: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let i = 0;
  for (const m of code.matchAll(TOKEN)) {
    const at = m.index ?? 0;
    if (at > last) out.push(code.slice(last, at));
    const [text, comment, str, num, anno, word] = m;
    let cls = '';
    if (comment) cls = 'tk-comment';
    else if (str) cls = 'tk-string';
    else if (num) cls = 'tk-number';
    else if (anno) cls = 'tk-anno';
    else if (word && KEYWORDS.has(word)) cls = 'tk-keyword';
    else if (word && /^[A-Z]/.test(word)) cls = 'tk-type';
    out.push(cls ? <span key={i++} className={cls}>{text}</span> : text);
    last = at + text.length;
  }
  if (last < code.length) out.push(code.slice(last));
  return out;
}
