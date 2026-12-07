export type Family = 'creational' | 'structural' | 'behavioral' | 'architecture' | 'distributed';

export interface Entry {
  slug: string;
  name: string;
  symbol: string;
  family: Family;
  /** One line shown on the tile and in search. */
  blurb: string;
  /** Folder under java/ that holds the original Java example, if any. */
  javaFolder?: string;
}

export const FAMILIES: { id: Family; name: string; about: string }[] = [
  { id: 'creational', name: 'Creational', about: 'How objects get made' },
  { id: 'structural', name: 'Structural', about: 'How objects fit together' },
  { id: 'behavioral', name: 'Behavioral', about: 'How objects talk and share work' },
  { id: 'architecture', name: 'Architecture', about: 'How an app is split into layers' },
  { id: 'distributed', name: 'Distributed systems', about: 'How services stay reliable over a network' },
];

export const CATALOG: Entry[] = [
  { slug: 'simple-factory', name: 'Simple Factory', symbol: 'Sf', family: 'creational', blurb: 'One function decides which class to create', javaFolder: 'Factory' },
  { slug: 'factory-method', name: 'Factory Method', symbol: 'Fm', family: 'creational', blurb: 'Subclasses decide which object to create' },
  { slug: 'abstract-factory', name: 'Abstract Factory', symbol: 'Af', family: 'creational', blurb: 'Create families of objects that match', javaFolder: 'AbstractFactory' },
  { slug: 'builder', name: 'Builder', symbol: 'Bu', family: 'creational', blurb: 'Build a complex object step by step' },
  { slug: 'prototype', name: 'Prototype', symbol: 'Pr', family: 'creational', blurb: 'Make new objects by copying a template', javaFolder: 'Prototype' },
  { slug: 'singleton', name: 'Singleton', symbol: 'Si', family: 'creational', blurb: 'Exactly one shared instance', javaFolder: 'Singleton' },

  { slug: 'adapter', name: 'Adapter', symbol: 'Ad', family: 'structural', blurb: 'Make a mismatched interface fit', javaFolder: 'Adapter' },
  { slug: 'bridge', name: 'Bridge', symbol: 'Br', family: 'structural', blurb: 'Split what it is from how it works' },
  { slug: 'composite', name: 'Composite', symbol: 'Co', family: 'structural', blurb: 'Treat a tree like a single object', javaFolder: 'Composite' },
  { slug: 'decorator', name: 'Decorator', symbol: 'De', family: 'structural', blurb: 'Wrap an object to add behavior', javaFolder: 'Decorator' },
  { slug: 'facade', name: 'Facade', symbol: 'Fa', family: 'structural', blurb: 'One simple front for a messy system', javaFolder: 'Facade' },
  { slug: 'flyweight', name: 'Flyweight', symbol: 'Fl', family: 'structural', blurb: 'Share common data to save memory' },
  { slug: 'proxy', name: 'Proxy', symbol: 'Px', family: 'structural', blurb: 'A stand in that controls access', javaFolder: 'Proxy' },

  { slug: 'chain-of-responsibility', name: 'Chain of Responsibility', symbol: 'Ch', family: 'behavioral', blurb: 'Pass a request along until someone handles it' },
  { slug: 'command', name: 'Command', symbol: 'Cm', family: 'behavioral', blurb: 'Turn an action into an object you can undo' },
  { slug: 'interpreter', name: 'Interpreter', symbol: 'In', family: 'behavioral', blurb: 'Evaluate sentences of a tiny language' },
  { slug: 'iterator', name: 'Iterator', symbol: 'It', family: 'behavioral', blurb: 'Walk a collection without seeing inside', javaFolder: 'Iterator' },
  { slug: 'mediator', name: 'Mediator', symbol: 'Md', family: 'behavioral', blurb: 'Objects talk through one hub' },
  { slug: 'memento', name: 'Memento', symbol: 'Me', family: 'behavioral', blurb: 'Save and restore a snapshot' },
  { slug: 'observer', name: 'Observer', symbol: 'Ob', family: 'behavioral', blurb: 'Tell everyone who subscribed', javaFolder: 'Observer' },
  { slug: 'state', name: 'State', symbol: 'St', family: 'behavioral', blurb: 'Behavior changes with internal state' },
  { slug: 'strategy', name: 'Strategy', symbol: 'Sg', family: 'behavioral', blurb: 'Swap the algorithm at run time', javaFolder: 'Strategy' },
  { slug: 'template-method', name: 'Template Method', symbol: 'Tm', family: 'behavioral', blurb: 'Fixed steps, customizable parts' },
  { slug: 'visitor', name: 'Visitor', symbol: 'Vi', family: 'behavioral', blurb: 'Add operations without changing classes' },
  { slug: 'null-object', name: 'Null Object', symbol: 'No', family: 'behavioral', blurb: 'A do nothing object instead of null checks' },

  { slug: 'mvc', name: 'Model View Controller', symbol: 'Mv', family: 'architecture', blurb: 'Split data, display and input handling', javaFolder: 'MVC' },
  { slug: 'front-controller', name: 'Front Controller', symbol: 'Fc', family: 'architecture', blurb: 'Every request enters through one door', javaFolder: 'FrontController' },
  { slug: 'intercepting-filter', name: 'Intercepting Filter', symbol: 'If', family: 'architecture', blurb: 'Run checks before and after each request', javaFolder: 'Interceptor' },
  { slug: 'dao', name: 'Data Access Object', symbol: 'Da', family: 'architecture', blurb: 'Hide the database behind simple methods', javaFolder: 'DAO' },
  { slug: 'repository', name: 'Repository', symbol: 'Re', family: 'architecture', blurb: 'A collection like home for domain objects' },
  { slug: 'dependency-injection', name: 'Dependency Injection', symbol: 'Di', family: 'architecture', blurb: 'Hand objects what they need' },

  { slug: 'retry-backoff', name: 'Retry with Backoff', symbol: 'Rb', family: 'distributed', blurb: 'Try again, waiting longer each time' },
  { slug: 'circuit-breaker', name: 'Circuit Breaker', symbol: 'Cb', family: 'distributed', blurb: 'Stop calling a service that keeps failing' },
  { slug: 'throttling', name: 'Rate Limiting', symbol: 'Rl', family: 'distributed', blurb: 'Cap how many requests get through' },
  { slug: 'publish-subscribe', name: 'Publish Subscribe', symbol: 'Ps', family: 'distributed', blurb: 'Send events through a broker to topics' },
  { slug: 'cache-aside', name: 'Cache Aside', symbol: 'Ca', family: 'distributed', blurb: 'Check the cache, fall back to the database' },
  { slug: 'cqrs', name: 'CQRS', symbol: 'Cq', family: 'distributed', blurb: 'Separate models for writes and reads' },
  { slug: 'event-sourcing', name: 'Event Sourcing', symbol: 'Es', family: 'distributed', blurb: 'Store every change, rebuild state from it' },
  { slug: 'saga', name: 'Saga', symbol: 'Sa', family: 'distributed', blurb: 'Undo finished steps when a later one fails' },
  { slug: 'outbox', name: 'Transactional Outbox', symbol: 'Ox', family: 'distributed', blurb: 'Save data and its event together' },
];

export const bySlug = new Map(CATALOG.map((e) => [e.slug, e]));
export const familyOf = (f: Family) => FAMILIES.find((x) => x.id === f)!;
