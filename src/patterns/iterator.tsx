import { useState } from 'react';
import { Arrow, Btn, Choice, Controls, Log, Node, Row, Stage, Toggle, useLog, useTicker, type Tone } from '../kit';
import type { PatternContent } from '../types';

const SONGS = ['Kesariya', 'Tum Hi Ho', 'Jai Ho', 'Kun Faya Kun', 'Chaiyya Chaiyya'];
type Mode = 'forward' | 'reverse' | 'shuffle';
const MODES: { value: Mode; label: string }[] = [
  { value: 'forward', label: 'In order' },
  { value: 'reverse', label: 'Reverse' },
  { value: 'shuffle', label: 'Shuffle' },
];

function makeOrder(mode: Mode): number[] {
  const idx = SONGS.map((_, i) => i);
  if (mode === 'reverse') return idx.reverse();
  if (mode === 'shuffle') return idx.sort(() => Math.random() - 0.5);
  return idx;
}

function Demo() {
  const [mode, setMode] = useState<Mode>('forward');
  const [order, setOrder] = useState(() => makeOrder('forward'));
  const [pos, setPos] = useState(0);
  const [auto, setAuto] = useState(false);
  const log = useLog();
  const hasNext = pos < order.length;
  const current = pos > 0 ? order[pos - 1] : -1;

  const next = () => {
    if (!hasNext) {
      log.push('next() called with nothing left. A real iterator would throw here.', 'bad');
      return;
    }
    log.push(`next() returned "${SONGS[order[pos]]}"`, 'ok');
    setPos(pos + 1);
  };

  useTicker(auto && hasNext, 800, next);

  const fresh = (m: Mode) => {
    setMode(m);
    setOrder(makeOrder(m));
    setPos(0);
    log.push(`Asked the playlist for a new ${m} iterator. Cursor back at the start.`, 'idle');
  };

  const tone = (i: number): Tone => {
    if (i === current) return 'active';
    if (order.slice(0, pos).includes(i)) return 'ok';
    return 'idle';
  };

  return (
    <Stage>
      <Row>
        <Node title="Playlist (collection)" small>{SONGS.length} songs in an array</Node>
        <Arrow label="iterator()" />
        <Node title={`Iterator: ${mode}`} tone={hasNext ? 'active' : 'warn'} pulse={pos}>
          {pos} of {order.length} visited, hasNext() is {String(hasNext)}
        </Node>
      </Row>
      <Row wrap>
        {SONGS.map((s, i) => (
          <Node key={s} title={s} tone={tone(i)} pulse={i === current ? pos : undefined} small>
            {i === current ? 'Now playing' : `#${order.indexOf(i) + 1} in this order`}
          </Node>
        ))}
      </Row>
      <Controls>
        <Choice label="Iterator" value={mode} options={MODES} onChange={fresh} />
      </Controls>
      <Controls>
        <Btn onClick={() => log.push(`hasNext() is ${hasNext}`, hasNext ? 'idle' : 'warn')}>hasNext()</Btn>
        <Btn primary onClick={next}>next()</Btn>
        <Toggle label="Loop while hasNext()" on={auto} onChange={setAuto} />
        <Btn onClick={() => fresh(mode)}>New iterator</Btn>
      </Controls>
      <Log lines={log.lines} />
    </Stage>
  );
}

const content: PatternContent = {
  aka: ['Cursor'],
  intent: 'Walk through the items of a collection one by one without knowing how the collection stores them.',
  problem: 'A playlist might keep songs in an array today and a linked list or a server API tomorrow. If every screen loops with indexes, each one breaks when the storage changes, and nobody can offer a shuffle or reverse walk without copying the loop logic.',
  solution: 'The collection hands out an iterator object with two simple methods, hasNext and next. The iterator remembers where it is. Callers just keep asking for the next item, and different iterators can walk the same collection in different orders.',
  analogy: 'A TV remote with a channel up button. You do not need to know how the channels are stored inside the set top box. You press next until you find something to watch.',
  useWhen: [
    'You want to hide how a collection stores its items',
    'You need more than one way to walk the same data, like forward, reverse or shuffle',
    'Items arrive lazily, such as pages from an API or rows from a database',
  ],
  avoidWhen: [
    'A plain array and a for loop are all you need',
    'Callers need random access by index, not one item after another',
  ],
  inTheWild: [
    'java.util.Iterator and the Java for each loop',
    'Symbol.iterator and for...of in JavaScript',
    'Python __iter__ and __next__',
    'JDBC ResultSet.next() reading database rows',
  ],
  related: ['composite', 'visitor', 'factory-method'],
  scenarios: [
    'You want to loop over a custom folder tree with a simple for loop, without the loop knowing how the tree stores its children.',
    'A social feed loads posts page by page from the server, but the UI code should only call next() until there are no more posts.',
  ],
  demoHint: 'Call next() a few times, then switch to Shuffle. The playlist stays the same, only the iterator changes.',
  Demo,
  code: {
    ts: `interface NameIterator {
  hasNext(): boolean;
  next(): string;
}

class NameRepository implements Iterable<string> {
  private names = ["Shyam", "Parth", "Hemal", "Charvi"];

  getIterator(): NameIterator {
    const names = this.names;
    let index = 0;
    return {
      hasNext: () => index < names.length,
      next: () => {
        if (index >= names.length) throw new Error("No more names");
        return names[index++];
      },
    };
  }

  // Lets for...of use the same walk
  *[Symbol.iterator]() {
    const it = this.getIterator();
    while (it.hasNext()) yield it.next();
  }
}

const repo = new NameRepository();
const it = repo.getIterator();
while (it.hasNext()) console.log("Name:", it.next());

for (const name of repo) console.log(name);`,
    java: `import java.util.Iterator;
import java.util.NoSuchElementException;

class NameRepository implements Iterable<String> {
    private final String[] names = {"Shyam", "Parth", "Hemal", "Charvi"};

    @Override
    public Iterator<String> iterator() {
        return new Iterator<>() {
            private int index = 0;

            @Override
            public boolean hasNext() {
                return index < names.length;
            }

            @Override
            public String next() {
                if (!hasNext()) throw new NoSuchElementException();
                return names[index++];
            }
        };
    }
}

public class Main {
    public static void main(String[] args) {
        NameRepository repo = new NameRepository();

        Iterator<String> it = repo.iterator();
        while (it.hasNext()) {
            System.out.println("Name : " + it.next());
        }

        for (String name : repo) System.out.println(name); // same walk, shorter
    }
}`,
  },
};

export default content;
