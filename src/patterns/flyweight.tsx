import { useState } from 'react';
import { Btn, Controls, Log, Node, Row, Stage, Toggle, useLog } from '../kit';
import type { PatternContent } from '../types';

const TYPES = ['Neem', 'Mango', 'Peepal', 'Banyan'] as const;
type TreeType = (typeof TYPES)[number];
const SHARED_KB = 40;
const OWN_KB = 0.02;

const empty = (): Record<TreeType, number> => ({ Neem: 0, Mango: 0, Peepal: 0, Banyan: 0 });
const size = (kb: number) => (kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb.toFixed(1)} KB`);

function Demo() {
  const [counts, setCounts] = useState(empty);
  const [shared, setShared] = useState(true);
  const [last, setLast] = useState<TreeType | null>(null);
  const [tick, setTick] = useState(0);
  const log = useLog();

  const trees = TYPES.reduce((s, t) => s + counts[t], 0);
  const kinds = TYPES.filter((t) => counts[t] > 0).length;
  const withSharing = kinds * SHARED_KB + trees * OWN_KB;
  const withoutSharing = trees * (SHARED_KB + OWN_KB);
  const used = shared ? withSharing : withoutSharing;

  const plant = (n: number) => {
    const next = { ...counts };
    const added = empty();
    for (let i = 0; i < n; i++) added[TYPES[Math.floor(Math.random() * TYPES.length)]]++;
    TYPES.forEach((t) => {
      if (added[t] === 0) return;
      if (!shared) log.push(`${t}: ${added[t]} more copies of the ${SHARED_KB} KB texture`, 'warn');
      else if (counts[t] === 0) log.push(`Factory: no ${t} yet, created one shared ${t} type`, 'active');
      else log.push(`Factory: reused the ${t} type for ${added[t]} more tree${added[t] > 1 ? 's' : ''}`, 'ok');
      next[t] += added[t];
      setLast(t);
    });
    setCounts(next);
    setTick((k) => k + 1);
  };

  const reset = () => {
    setCounts(empty());
    setLast(null);
    log.push('Forest cleared', 'idle');
  };

  return (
    <Stage>
      <Row wrap>
        {TYPES.map((t) => (
          <Node key={t} title={shared ? `Shared ${t} type` : `${t} trees`} tone={counts[t] === 0 ? 'idle' : shared ? 'ok' : 'warn'} pulse={t === last ? tick : undefined} small>
            {shared ? `${counts[t] > 0 ? 1 : 0} texture, used by ${counts[t]}` : `${counts[t]} textures`}
          </Node>
        ))}
      </Row>
      <Row wrap>
        <Node title="Trees planted" pulse={tick}>{trees.toLocaleString('en-IN')}, each keeps only x, y and size</Node>
        <Node title="Memory used" tone={shared ? 'ok' : trees > 500 ? 'bad' : 'warn'} pulse={tick}>
          {size(used)}
          {shared && trees > 0 && `, saved ${size(withoutSharing - withSharing)}`}
        </Node>
      </Row>
      <Controls>
        <Btn primary onClick={() => plant(1)}>Plant 1 tree</Btn>
        <Btn onClick={() => plant(1000)}>Plant 1,000 trees</Btn>
        <Toggle label="Share tree types (flyweight)" on={shared} onChange={setShared} />
        <Btn onClick={reset}>Reset</Btn>
        <Btn onClick={log.clear}>Clear log</Btn>
      </Controls>
      <Log lines={log.lines} />
    </Stage>
  );
}

const content: PatternContent = {
  intent: 'Save memory by sharing the heavy, unchanging part of many similar objects instead of copying it into each one.',
  problem: 'A map game draws a forest of a million trees. If every tree stores its own name, colour and 40 KB texture, you need tens of gigabytes, even though there are only four kinds of tree.',
  solution: 'Split each object into shared state (the tree type with its texture) and unique state (x, y and size). A factory keeps one object per tree type and hands out the same one every time. Each tree stores only its small unique data plus a reference to the shared type.',
  analogy: 'A printed newspaper. There is one plate for the letter "a", and it prints every "a" on the page. Nobody carves a new letter for each word.',
  useWhen: [
    'You create a huge number of similar objects and memory is the bottleneck',
    'Most of each object\'s data is identical across many objects',
    'The shared part can be made immutable',
  ],
  avoidWhen: [
    'You only have a few hundred objects. The saving is tiny and the code gets harder.',
    'The shared part needs to change per object, so it cannot really be shared',
  ],
  inTheWild: ['Java String interning and the string pool', 'Integer.valueOf caching small numbers from minus 128 to 127', 'Font glyph caches in text editors and browsers', 'Instanced rendering in game engines like Unity and Unreal'],
  related: ['composite', 'singleton', 'prototype'],
  scenarios: [
    'A word processor shows a 300 page document. Each character needs a font, size and glyph image, but there are only a few hundred distinct glyphs, so characters should point to shared glyph objects and store just their position.',
    'A bullet hell game spawns 50,000 bullets that share the same sprite and damage stats. Only the position and speed differ, and memory is running out.',
  ],
  demoHint: 'Plant a thousand trees a few times, then turn sharing off and watch memory jump.',
  Demo,
  code: {
    ts: `class TreeType {
  constructor(readonly name: string, readonly texture: Uint8Array) {}
  draw(x: number, y: number) {
    console.log("Draw", this.name, "at", x, y);
  }
}

class TreeFactory {
  private static types = new Map<string, TreeType>();

  static get(name: string): TreeType {
    let type = this.types.get(name);
    if (!type) {
      type = new TreeType(name, new Uint8Array(40_000)); // heavy, loaded once
      this.types.set(name, type);
    }
    return type;
  }
}

class Tree {
  constructor(private x: number, private y: number, private type: TreeType) {}
  draw() {
    this.type.draw(this.x, this.y);
  }
}

const forest: Tree[] = [];
for (let i = 0; i < 100_000; i++) {
  const name = i % 2 ? "Neem" : "Mango";
  forest.push(new Tree(Math.random() * 1000, Math.random() * 1000, TreeFactory.get(name)));
}
// 100,000 trees, but only 2 textures in memory`,
    java: `import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

record TreeType(String name, byte[] texture) {
    void draw(int x, int y) {
        System.out.println("Draw " + name + " at " + x + "," + y);
    }
}

class TreeFactory {
    private static final Map<String, TreeType> TYPES = new HashMap<>();

    static TreeType get(String name) {
        return TYPES.computeIfAbsent(name, n -> new TreeType(n, new byte[40_000]));
    }

    static int count() { return TYPES.size(); }
}

record Tree(int x, int y, TreeType type) {
    void draw() { type.draw(x, y); }
}

public class Main {
    public static void main(String[] args) {
        List<Tree> forest = new ArrayList<>();
        String[] names = {"Neem", "Mango", "Peepal"};
        for (int i = 0; i < 100_000; i++) {
            forest.add(new Tree(i % 500, i / 500, TreeFactory.get(names[i % names.length])));
        }
        forest.get(0).draw();
        System.out.println(forest.size() + " trees share " + TreeFactory.count() + " types");
    }
}`,
  },
};

export default content;
