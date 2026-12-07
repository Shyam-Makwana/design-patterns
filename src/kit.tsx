// Shared building blocks for the pattern playgrounds, so every demo looks and behaves the same.
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';

export type Tone = 'idle' | 'active' | 'ok' | 'warn' | 'bad';

export function Stage({ children }: { children: ReactNode }) {
  return <div className="stage">{children}</div>;
}

export function Controls({ children }: { children: ReactNode }) {
  return <div className="controls">{children}</div>;
}

export function Btn({ children, onClick, disabled, primary }: { children: ReactNode; onClick: () => void; disabled?: boolean; primary?: boolean }) {
  return (
    <button type="button" className={primary ? 'btn btn-primary' : 'btn'} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}

export function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="toggle">
      <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}</span>
    </label>
  );
}

export function Choice<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="choice" role="radiogroup" aria-label={label}>
      <span className="choice-label">{label}</span>
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value} className={value === o.value ? 'chip chip-on' : 'chip'} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** A labelled box. Changing `pulse` (e.g. a counter) replays a short flash so the reader sees what just ran. */
export function Node({ title, children, tone = 'idle', pulse, small }: { title: ReactNode; children?: ReactNode; tone?: Tone; pulse?: number | string; small?: boolean }) {
  return (
    <div className={`node tone-${tone}${small ? ' node-small' : ''}`}>
      <div key={pulse} className={pulse !== undefined ? 'node-flash' : undefined} />
      <div className="node-title">{title}</div>
      {children !== undefined && <div className="node-body">{children}</div>}
    </div>
  );
}

export function Row({ children, wrap }: { children: ReactNode; wrap?: boolean }) {
  return <div className={wrap ? 'row row-wrap' : 'row'}>{children}</div>;
}

export function Arrow({ label, dir = 'right' }: { label?: string; dir?: 'right' | 'down' }) {
  return (
    <div className={`arrow arrow-${dir}`} aria-hidden="true">
      <span className="arrow-line" />
      {label && <span className="arrow-label">{label}</span>}
    </div>
  );
}

export interface LogLine { id: number; text: string; tone: Tone }

export function useLog(max = 8) {
  const [lines, setLines] = useState<LogLine[]>([]);
  const id = useRef(0);
  const push = useCallback((text: string, tone: Tone = 'idle') => {
    setLines((l) => [{ id: ++id.current, text, tone }, ...l].slice(0, max));
  }, [max]);
  const clear = useCallback(() => setLines([]), []);
  return { lines, push, clear };
}

export function Log({ lines, empty = 'Nothing yet. Use the buttons above.' }: { lines: LogLine[]; empty?: string }) {
  return (
    <ol className="log" aria-live="polite">
      {lines.length === 0 ? <li className="log-empty">{empty}</li> : lines.map((l) => <li key={l.id} className={`log-line tone-${l.tone}`}>{l.text}</li>)}
    </ol>
  );
}

/** Runs `fn` every `ms` while `on` is true. */
export function useTicker(on: boolean, ms: number, fn: () => void) {
  const f = useRef(fn);
  f.current = fn;
  useEffect(() => {
    if (!on) return;
    const t = setInterval(() => f.current(), ms);
    return () => clearInterval(t);
  }, [on, ms]);
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
