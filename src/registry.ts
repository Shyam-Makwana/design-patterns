import type { PatternContent } from './types';

const modules = import.meta.glob<{ default: PatternContent }>('./patterns/*.tsx');

const loaders = new Map(
  Object.entries(modules).map(([path, load]) => [path.replace('./patterns/', '').replace('.tsx', ''), load]),
);

export const hasContent = (slug: string) => loaders.has(slug);

export async function loadPattern(slug: string): Promise<PatternContent | null> {
  const load = loaders.get(slug);
  return load ? (await load()).default : null;
}

export async function loadAll(): Promise<Map<string, PatternContent>> {
  const entries = await Promise.all([...loaders].map(async ([slug, load]) => [slug, (await load()).default] as const));
  return new Map(entries);
}
