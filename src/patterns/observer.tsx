import { useState } from 'react';
import { Btn, Controls, Log, Node, Row, Stage, useLog } from '../kit';
import type { PatternContent } from '../types';

const PEOPLE = ['Asha', 'Ravi', 'Meera', 'Kabir'];

function Demo() {
  const [subs, setSubs] = useState<string[]>(['Asha', 'Ravi']);
  const [price, setPrice] = useState(100);
  const [tick, setTick] = useState(0);
  const log = useLog();

  const toggle = (name: string) => {
    const on = subs.includes(name);
    setSubs(on ? subs.filter((s) => s !== name) : [...subs, name]);
    log.push(on ? `${name} unsubscribed` : `${name} subscribed`, 'idle');
  };

  const change = (delta: number) => {
    const next = Math.max(1, price + delta);
    setPrice(next);
    setTick((t) => t + 1);
    if (subs.length === 0) log.push(`Price is now ₹${next}, but nobody is listening`, 'warn');
    subs.forEach((s) => log.push(`${s} got: price is now ₹${next}`, 'ok'));
  };

  return (
    <Stage>
      <Row>
        <Node title="Subject: Mango price" tone="active" pulse={tick}>₹{price}</Node>
      </Row>
      <Row wrap>
        {PEOPLE.map((p) => (
          <button key={p} type="button" className="node-btn" aria-pressed={subs.includes(p)} onClick={() => toggle(p)}>
            <Node title={p} tone={subs.includes(p) ? 'ok' : 'idle'} pulse={subs.includes(p) ? tick : undefined} small>
              {subs.includes(p) ? 'Subscribed' : 'Not listening'}
            </Node>
          </button>
        ))}
      </Row>
      <Controls>
        <Btn primary onClick={() => change(10)}>Raise price</Btn>
        <Btn onClick={() => change(-10)}>Drop price</Btn>
        <Btn onClick={log.clear}>Clear log</Btn>
      </Controls>
      <Log lines={log.lines} />
    </Stage>
  );
}

const content: PatternContent = {
  aka: ['Listener', 'Event emitter'],
  intent: 'Let many objects react when one object changes, without that object knowing who they are.',
  problem: 'A stock price changes and five screens need to update. If the price object calls each screen directly, it has to know about every one of them, and adding a sixth screen means editing the price code.',
  solution: 'The price keeps a list of subscribers. Anyone can add or remove themselves. When the price changes, it walks the list and calls the same update method on each one.',
  analogy: 'A YouTube channel. You hit subscribe and new videos reach you. The creator never needs to know your name.',
  useWhen: [
    'Several parts of the app must react to one change',
    'Listeners come and go while the app runs',
    'You want the sender and the receivers to stay independent',
  ],
  avoidWhen: [
    'There is only ever one receiver. Just call it.',
    'The order of updates matters and must be guaranteed',
    'Chains of observers trigger each other and become hard to follow',
  ],
  inTheWild: ['addEventListener in the browser', 'Node.js EventEmitter', 'RxJS observables', 'React state stores like Redux and Zustand subscribe'],
  related: ['publish-subscribe', 'mediator', 'mvc'],
  scenarios: [
    'When a user changes the theme, the header, sidebar and editor must all repaint. The theme code should not import any of them.',
    'A spreadsheet cell changes and every chart built from that cell must redraw itself.',
  ],
  demoHint: 'Tap people to subscribe or unsubscribe, then change the price. Only subscribers hear about it.',
  Demo,
  code: {
    ts: `type Listener<T> = (value: T) => void;

class Subject<T> {
  private listeners = new Set<Listener<T>>();

  subscribe(fn: Listener<T>) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn); // call to unsubscribe
  }

  notify(value: T) {
    this.listeners.forEach((fn) => fn(value));
  }
}

const price = new Subject<number>();
const stop = price.subscribe((p) => console.log("Asha sees", p));
price.subscribe((p) => console.log("Ravi sees", p));

price.notify(110); // both print
stop();
price.notify(120); // only Ravi prints`,
    java: `import java.util.ArrayList;
import java.util.List;

interface Observer {
    void update(int price);
}

class PriceSubject {
    private final List<Observer> observers = new ArrayList<>();

    void subscribe(Observer o)   { observers.add(o); }
    void unsubscribe(Observer o) { observers.remove(o); }

    void setPrice(int price) {
        for (Observer o : observers) o.update(price);
    }
}

public class Main {
    public static void main(String[] args) {
        PriceSubject mango = new PriceSubject();
        Observer asha = p -> System.out.println("Asha sees " + p);
        mango.subscribe(asha);
        mango.subscribe(p -> System.out.println("Ravi sees " + p));
        mango.setPrice(110);
        mango.unsubscribe(asha);
        mango.setPrice(120);
    }
}`,
  },
};

export default content;
