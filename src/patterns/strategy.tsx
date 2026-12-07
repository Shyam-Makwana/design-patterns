import { useState } from 'react';
import { Arrow, Btn, Choice, Controls, Log, Node, Row, Stage, useLog } from '../kit';
import type { PatternContent } from '../types';

type Pick = 'asc' | 'desc' | 'even';

const START = [55, 11, 44, 99, 66, 77, 22];

const STRATEGIES: Record<Pick, { name: string; rule: string; sort: (n: number[]) => number[] }> = {
  asc: { name: 'AscendingSort', rule: 'Smallest first', sort: (n) => [...n].sort((a, b) => a - b) },
  desc: { name: 'DescendingSort', rule: 'Largest first', sort: (n) => [...n].sort((a, b) => b - a) },
  even: { name: 'EvensFirstSort', rule: 'Even numbers, then odd', sort: (n) => [...n].sort((a, b) => (a % 2) - (b % 2) || a - b) },
};

function Demo() {
  const [pick, setPick] = useState<Pick>('asc');
  const [numbers, setNumbers] = useState(START);
  const [tick, setTick] = useState(0);
  const log = useLog();
  const strategy = STRATEGIES[pick];

  const choose = (p: Pick) => {
    setPick(p);
    log.push(`Arranger now holds ${STRATEGIES[p].name}. Arranger code did not change.`, 'idle');
  };

  const arrange = () => {
    const next = strategy.sort(numbers);
    setNumbers(next);
    setTick((t) => t + 1);
    log.push(`arranger.arrange() called ${strategy.name}.sort() and got [${next.join(', ')}]`, 'ok');
  };

  const shuffle = () => {
    setNumbers([...numbers].sort(() => Math.random() - 0.5));
    log.push('Numbers shuffled', 'idle');
  };

  return (
    <Stage>
      <Row>
        <Node title="Context: Arranger" pulse={tick} small>arrange(numbers)</Node>
        <Arrow label="sort()" />
        <Node title={`Strategy: ${strategy.name}`} tone="active" pulse={tick}>{strategy.rule}</Node>
      </Row>
      <Row>
        <Node title="Numbers" tone="ok" pulse={tick}>[{numbers.join(', ')}]</Node>
      </Row>
      <Controls>
        <Choice
          label="Strategy"
          value={pick}
          onChange={choose}
          options={[
            { value: 'asc', label: 'Ascending' },
            { value: 'desc', label: 'Descending' },
            { value: 'even', label: 'Evens first' },
          ]}
        />
      </Controls>
      <Controls>
        <Btn primary onClick={arrange}>Arrange</Btn>
        <Btn onClick={shuffle}>Shuffle</Btn>
        <Btn onClick={log.clear}>Clear log</Btn>
      </Controls>
      <Log lines={log.lines} />
    </Stage>
  );
}

const content: PatternContent = {
  aka: ['Policy'],
  intent: 'Put each version of an algorithm in its own object and let the caller swap them at run time.',
  problem: 'Your sorting code has an if for ascending, another for descending, and soon one for every new rule. Each new rule means editing and retesting the same big method, and the branches get tangled.',
  solution: 'Write one small interface, like sort(numbers), and one class per rule. The context holds a reference to whichever strategy it was given and simply calls it. Adding a rule means adding a class, not editing old code.',
  analogy: 'Getting to the office. You can take the metro, an auto or your bike. The trip is the same, you just pick how to make it today.',
  useWhen: [
    'You have several ways to do the same job and want to pick one at run time',
    'A method is growing a long if or switch over "which way should I do this"',
    'You want to test each algorithm on its own',
  ],
  avoidWhen: [
    'There are only two simple options that will never grow. An if is clearer.',
    'The choice depends on the object\'s own changing condition. That is the State pattern.',
  ],
  inTheWild: ['Comparator passed to Collections.sort in Java', 'The compare function passed to Array.prototype.sort', 'Passport.js login strategies', 'Payment gateways chosen at checkout behind one interface'],
  related: ['state', 'template-method', 'command', 'dependency-injection'],
  scenarios: [
    'At checkout the customer picks standard, express or same day delivery. Each option prices the order in its own way, and checkout code should not change when a new option is added.',
    'A file export screen lets the user choose zip, gzip or no compression. The export code calls one compress method on whichever choice was made.',
  ],
  demoHint: 'Pick a strategy, then press Arrange. The Arranger stays the same while the sorting rule changes.',
  Demo,
  code: {
    ts: `interface SortStrategy {
  sort(numbers: number[]): number[];
}

const ascending: SortStrategy = { sort: (n) => [...n].sort((a, b) => a - b) };
const descending: SortStrategy = { sort: (n) => [...n].sort((a, b) => b - a) };

class Arranger {
  constructor(private strategy: SortStrategy) {}

  setStrategy(strategy: SortStrategy) {
    this.strategy = strategy;
  }

  arrange(numbers: number[]) {
    return this.strategy.sort(numbers);
  }
}

const numbers = [55, 11, 44, 99, 66];
const arranger = new Arranger(ascending);
console.log(arranger.arrange(numbers)); // [11, 44, 55, 66, 99]

arranger.setStrategy(descending);
console.log(arranger.arrange(numbers)); // [99, 66, 55, 44, 11]`,
    java: `import java.util.Arrays;

interface SortingStrategy {
    void sort(Integer[] numbers);
}

class AscendingSorting implements SortingStrategy {
    public void sort(Integer[] numbers) { Arrays.sort(numbers); }
}

class DescendingSorting implements SortingStrategy {
    public void sort(Integer[] numbers) { Arrays.sort(numbers, (a, b) -> b - a); }
}

class Arranger {
    private SortingStrategy strategy;

    Arranger(SortingStrategy strategy) { this.strategy = strategy; }

    void setStrategy(SortingStrategy strategy) { this.strategy = strategy; }

    void arrange(Integer[] numbers) { strategy.sort(numbers); }
}

public class Main {
    public static void main(String[] args) {
        Integer[] numbers = {55, 11, 44, 99, 66, 77, 22};
        Arranger arranger = new Arranger(new AscendingSorting());
        arranger.arrange(numbers);
        System.out.println(Arrays.toString(numbers));

        arranger.setStrategy(new DescendingSorting());
        arranger.arrange(numbers);
        System.out.println(Arrays.toString(numbers));
    }
}`,
  },
};

export default content;
