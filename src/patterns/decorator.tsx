import { useState, type ReactNode } from 'react';
import { Btn, Controls, Log, Node, Row, Stage, useLog } from '../kit';
import type { PatternContent } from '../types';

const EXTRAS = [
  { id: 'milk', label: 'Extra milk', cost: 10 },
  { id: 'ginger', label: 'Ginger', cost: 5 },
  { id: 'elaichi', label: 'Elaichi', cost: 8 },
  { id: 'kulhad', label: 'Kulhad cup', cost: 15 },
] as const;

type Extra = (typeof EXTRAS)[number];
const BASE = 20;
const MAX = 5;

function Demo() {
  const [layers, setLayers] = useState<Extra[]>([]);
  const [tick, setTick] = useState(0);
  const log = useLog();

  const total = BASE + layers.reduce((s, l) => s + l.cost, 0);
  const description = ['Chai', ...layers.map((l) => l.label.toLowerCase())].join(', ');

  const wrap = (x: Extra) => {
    setLayers([...layers, x]);
    log.push(`new ${x.label.replace(' ', '')}(current chai). Same interface, ₹${x.cost} more.`, 'idle');
  };

  const unwrap = () => {
    const last = layers[layers.length - 1];
    setLayers(layers.slice(0, -1));
    log.push(`Took off the ${last.label} wrapper`, 'warn');
  };

  const ask = () => {
    setTick((t) => t + 1);
    let running = BASE;
    log.push(`Plain chai returns ₹${BASE}`, 'active');
    layers.forEach((l) => {
      running += l.cost;
      log.push(`${l.label} calls the inner cost(), adds ₹${l.cost}, returns ₹${running}`, 'active');
    });
    log.push(`cost() on the outer object: ₹${running} for "${description}"`, 'ok');
  };

  const nest = (i: number): ReactNode =>
    i < 0 ? (
      <Node title="Plain chai" tone="ok" pulse={tick} small>₹{BASE}</Node>
    ) : (
      <Node title={`${layers[i].label} +₹${layers[i].cost}`} tone="active" pulse={tick} small>{nest(i - 1)}</Node>
    );

  return (
    <Stage>
      <Row>{nest(layers.length - 1)}</Row>
      <Row>
        <Node title="What the customer sees">{description}, ₹{total}</Node>
      </Row>
      <Controls>
        {EXTRAS.map((x) => (
          <Btn key={x.id} onClick={() => wrap(x)} disabled={layers.length >= MAX}>Wrap with {x.label}</Btn>
        ))}
      </Controls>
      <Controls>
        <Btn primary onClick={ask}>Ask for cost()</Btn>
        <Btn onClick={unwrap} disabled={layers.length === 0}>Remove outer wrapper</Btn>
        <Btn onClick={log.clear}>Clear log</Btn>
      </Controls>
      <Log lines={log.lines} />
    </Stage>
  );
}

const content: PatternContent = {
  aka: ['Wrapper'],
  intent: 'Add behavior to an object by wrapping it in another object with the same interface.',
  problem: 'A tea stall sells chai with any mix of extra milk, ginger, elaichi and a kulhad cup. A subclass for every combination, like GingerElaichiKulhadChai, explodes in number. Putting every option as a flag on one class turns it into a mess of if statements.',
  solution: 'Make each extra a small wrapper that implements the same Beverage interface and holds the beverage it wraps. Its cost() calls the inner cost() and adds its own price. You stack wrappers in any order at run time, and the caller still sees just a Beverage.',
  analogy: 'Wearing layers in winter. A sweater, then a jacket, then a shawl. You are still you, each layer adds warmth, and you can take one off without changing the others.',
  useWhen: [
    'You need to add features to single objects at run time, not to a whole class',
    'Features can be combined freely and a subclass per combination would explode',
    'You cannot or should not change the original class',
  ],
  avoidWhen: [
    'There is only one fixed add on. A simple subclass or a parameter is clearer.',
    'The order of wrappers changes the result in confusing ways and is hard to debug',
    'Code checks the exact type of the object, since wrappers hide it',
  ],
  inTheWild: ['Java I/O, like new BufferedReader(new InputStreamReader(stream))', 'Python function decorators such as functools.lru_cache', 'Express and Koa middleware wrapping a request handler', 'React higher order components such as React.memo'],
  related: ['proxy', 'adapter', 'composite', 'chain-of-responsibility'],
  scenarios: [
    'A notifier sends email. Some users also want SMS, some want Slack, some want all three. You wrap the base notifier with extra senders at run time, and each wrapper still exposes send().',
    'You have a DataStream with write(). Sometimes you need compression, sometimes encryption, sometimes both, in that order, without writing CompressedEncryptedStream as its own class.',
  ],
  demoHint: 'Wrap the chai in a few extras, then ask for the cost and watch each layer add its price on the way out.',
  Demo,
  code: {
    ts: `interface Beverage {
  cost(): number;
  description(): string;
}

class Chai implements Beverage {
  cost() { return 20; }
  description() { return "Chai"; }
}

abstract class Extra implements Beverage {
  constructor(protected inner: Beverage) {}
  abstract cost(): number;
  abstract description(): string;
}

class Ginger extends Extra {
  cost() { return this.inner.cost() + 5; }
  description() { return this.inner.description() + ", ginger"; }
}

class Kulhad extends Extra {
  cost() { return this.inner.cost() + 15; }
  description() { return this.inner.description() + ", kulhad cup"; }
}

const order: Beverage = new Kulhad(new Ginger(new Chai()));
console.log(order.description(), order.cost()); // Chai, ginger, kulhad cup 40`,
    java: `interface Shape {
    void draw();
}

class Oval implements Shape {
    public void draw() { System.out.println("Shape: Oval"); }
}

class Rectangle implements Shape {
    public void draw() { System.out.println("Shape: Rectangle"); }
}

abstract class ShapeDecorator implements Shape {
    protected final Shape inner;
    ShapeDecorator(Shape inner) { this.inner = inner; }
}

class SolidBorder extends ShapeDecorator {
    SolidBorder(Shape inner) { super(inner); }
    public void draw() {
        inner.draw();
        System.out.println("Border: Solid");
    }
}

class DottedBorder extends ShapeDecorator {
    DottedBorder(Shape inner) { super(inner); }
    public void draw() {
        inner.draw();
        System.out.println("Border: Dotted");
    }
}

public class Main {
    public static void main(String[] args) {
        Shape plain = new Oval();
        Shape solidOval = new SolidBorder(new Oval());
        Shape fancyRect = new DottedBorder(new SolidBorder(new Rectangle()));

        plain.draw();
        solidOval.draw();
        fancyRect.draw();
    }
}`,
  },
};

export default content;
