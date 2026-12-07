import type { Entry } from '../catalog';
import { linkClick } from '../router';

export function Tile({ entry, dim, index }: { entry: Entry; dim?: boolean; index?: number }) {
  return (
    <a
      href={`/${entry.slug}`}
      onClick={linkClick}
      className={`tile fam-${entry.family}${dim ? ' tile-dim' : ''}`}
      style={index !== undefined ? { animationDelay: `${index * 18}ms` } : undefined}
      aria-label={`${entry.name}: ${entry.blurb}`}
    >
      <span className="tile-symbol">{entry.symbol}</span>
      <span className="tile-name">{entry.name}</span>
      <span className="tile-blurb">{entry.blurb}</span>
    </a>
  );
}
