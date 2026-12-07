import { useState } from 'react';
import { Arrow, Btn, Controls, Log, Node, Row, Stage, Toggle, useLog } from '../kit';
import type { PatternContent } from '../types';

type Kind = 'Lion' | 'Fox' | 'Bear';
const KINDS: Kind[] = ['Lion', 'Fox', 'Bear'];
const START: Record<Kind, string[]> = { Lion: ['mane'], Fox: ['bushy tail'], Bear: ['claws'] };

// tags === null means the clone still points at the prototype's tag list (a shallow copy).
interface Clone { id: number; kind: Kind; tags: string[] | null }

function Demo() {
  const [protos, setProtos] = useState(START);
  const [clones, setClones] = useState<Clone[]>([]);
  const [deep, setDeep] = useState(false);
  const [hit, setHit] = useState<Kind | null>(null);
  const [tick, setTick] = useState(0);
  const log = useLog();

  const clone = (kind: Kind) => {
    const id = tick + 1;
    setTick(id);
    setHit(kind);
    setClones((c) => [...c, { id, kind, tags: deep ? [...protos[kind]] : null }].slice(-4));
    log.push(`AnimalCache.get("${kind}") cloned the cached ${kind} as #${id}. No constructor ran.`, 'ok');
  };

  const tagLast = () => {
    const last = clones[clones.length - 1];
    if (!last) return;
    setTick((t) => t + 1);
    setHit(last.kind);
    if (last.tags) {
      setClones((c) => c.map((x) => (x.id === last.id ? { ...x, tags: [...x.tags!, 'scar'] } : x)));
      log.push(`Deep copy: only clone #${last.id} got the "scar" tag.`, 'ok');
    } else {
      setProtos((p) => ({ ...p, [last.kind]: [...p[last.kind], 'scar'] }));
      log.push(`Shallow copy: the tag list is shared, so the cached ${last.kind} and its other shallow clones changed too.`, 'bad');
    }
  };

  const tagsOf = (c: Clone) => (c.tags ?? protos[c.kind]).join(', ');

  return (
    <Stage>
      <Row wrap>
        {KINDS.map((k) => (
          <button key={k} type="button" className="node-btn" onClick={() => clone(k)}>
            <Node title={`Cached ${k}`} tone={hit === k ? 'active' : 'idle'} pulse={hit === k ? tick : undefined} small>
              {protos[k].join(', ')}
            </Node>
          </button>
        ))}
      </Row>
      <Arrow dir="down" label="clone()" />
      <Row wrap>
        {clones.length === 0 && <Node title="Clones" small>Tap a cached animal</Node>}
        {clones.map((c) => (
          <Node key={c.id} title={`${c.kind} #${c.id}`} tone={c.tags ? 'ok' : 'warn'} small>
            {tagsOf(c)} {c.tags ? '(own list)' : '(shared list)'}
          </Node>
        ))}
      </Row>
      <Controls>
        <Toggle label="Deep copy" on={deep} onChange={setDeep} />
        <Btn primary onClick={tagLast} disabled={clones.length === 0}>Add "scar" to newest clone</Btn>
        <Btn onClick={() => { setProtos(START); setClones([]); log.clear(); }}>Reset</Btn>
      </Controls>
      <Log lines={log.lines} />
    </Stage>
  );
}

const content: PatternContent = {
  intent: 'Create new objects by copying a ready made example instead of building them from scratch.',
  problem: 'Setting up a game animal means loading textures, stats and sounds, which is slow. You need hundreds of them. Calling the full constructor every time wastes work, and the code that wants a copy may not even know the concrete class.',
  solution: 'Keep a few fully set up objects as prototypes, often in a registry or cache. Each one knows how to clone itself. Callers ask for a copy and tweak it. The one trap is shallow copying: nested lists and objects get shared unless you copy them deeply.',
  analogy: 'A photocopier. You prepare one perfect form, then copy it and fill in the name on each copy, rather than typing the whole form again.',
  useWhen: [
    'Creating an object is expensive but copying one is cheap',
    'You need many objects that differ only a little from a preset',
    'Code must copy objects without knowing their concrete class',
  ],
  avoidWhen: [
    'Objects are cheap to construct. A constructor or factory is clearer.',
    'The object graph has cycles or shared resources like open files, which are hard to clone correctly',
  ],
  inTheWild: ['JavaScript prototypes and Object.create()', 'structuredClone() in browsers and Node.js', 'Java Cloneable and copy constructors', 'Duplicate in design tools like Figma and Unity prefabs'],
  related: ['abstract-factory', 'memento', 'flyweight'],
  scenarios: [
    'A game spawns hundreds of enemies. You load one fully configured Orc from disk, then copy it for each spawn and only change the position.',
    'A document editor has a "Duplicate slide" button. The code calls a copy method on whatever slide type is selected, without a switch on its class.',
  ],
  demoHint: 'Clone a few animals, then add a tag to the newest one. Try it with deep copy off and on.',
  Demo,
  code: {
    ts: `abstract class Animal {
  constructor(public type: string, public tags: string[]) {}
  clone(): Animal {
    const copy = Object.create(Object.getPrototypeOf(this)) as Animal;
    return Object.assign(copy, this, { tags: [...this.tags] }); // deep copy the list
  }
}

class Lion extends Animal { constructor() { super("Lion", ["mane"]); } }
class Fox extends Animal { constructor() { super("Fox", ["bushy tail"]); } }

class AnimalCache {
  private static cache = new Map<string, Animal>([
    ["lion", new Lion()],
    ["fox", new Fox()],
  ]);

  static get(key: string): Animal {
    const proto = this.cache.get(key);
    if (!proto) throw new Error("No prototype for " + key);
    return proto.clone();
  }
}

const simba = AnimalCache.get("lion");
simba.tags.push("scar");
console.log(AnimalCache.get("lion").tags); // ["mane"], the cache is untouched`,
    java: `import java.util.ArrayList;
import java.util.List;
import java.util.Map;

abstract class Animal {
    final String type;
    final List<String> tags;

    Animal(String type, List<String> tags) {
        this.type = type;
        this.tags = new ArrayList<>(tags);
    }

    abstract Animal copy();
}

class Lion extends Animal {
    Lion() { super("Lion", List.of("mane")); }
    private Lion(Lion source) { super(source.type, source.tags); }
    Lion copy() { return new Lion(this); }
}

class Fox extends Animal {
    Fox() { super("Fox", List.of("bushy tail")); }
    private Fox(Fox source) { super(source.type, source.tags); }
    Fox copy() { return new Fox(this); }
}

class AnimalCache {
    private static final Map<String, Animal> CACHE = Map.of("lion", new Lion(), "fox", new Fox());

    static Animal get(String key) { return CACHE.get(key).copy(); }
}

public class Main {
    public static void main(String[] args) {
        Animal simba = AnimalCache.get("lion");
        simba.tags.add("scar");
        System.out.println(AnimalCache.get("lion").tags); // [mane]
    }
}`,
  },
};

export default content;
