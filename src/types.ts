import type { ComponentType } from 'react';

export interface PatternContent {
  /** Other names people use, e.g. "Pub/Sub". */
  aka?: string[];
  /** One sentence: what the pattern does. */
  intent: string;
  /** The pain you feel without it. Two or three sentences. */
  problem: string;
  /** How the pattern removes that pain. Two or three sentences. */
  solution: string;
  /** An everyday comparison. One or two sentences. */
  analogy: string;
  useWhen: string[];
  avoidWhen: string[];
  /** Where you have already met it: frameworks, libraries, products. */
  inTheWild: string[];
  /** Slugs from the catalog. */
  related: string[];
  /** Short scenarios for the quiz. The answer is this pattern. */
  scenarios: string[];
  /** One line telling the reader what to try in the playground. */
  demoHint: string;
  Demo: ComponentType;
  code: { ts: string; java: string };
}
