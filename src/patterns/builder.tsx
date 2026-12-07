import { useState } from 'react';
import { Arrow, Btn, Controls, Log, Node, Row, Stage, useLog } from '../kit';
import type { PatternContent } from '../types';

type Size = 'small' | 'medium' | 'large';
interface Draft { size?: Size; toppings: string[]; cheese: boolean }
interface Pizza { size: Size; toppings: string[]; cheese: boolean }

const EMPTY: Draft = { toppings: [], cheese: false };

function Demo() {
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [pizzas, setPizzas] = useState<Pizza[]>([]);
  const [tick, setTick] = useState(0);
  const [err, setErr] = useState(false);
  const log = useLog();

  const step = (label: string, next: Draft) => {
    setDraft(next);
    setTick((t) => t + 1);
    setErr(false);
    log.push(`.${label} returns the same builder, so calls can chain`, 'idle');
  };

  const build = () => {
    setTick((t) => t + 1);
    if (!draft.size) {
      setErr(true);
      log.push('.build() refused: size is required. No half made pizza escapes.', 'bad');
      return;
    }
    const p: Pizza = { size: draft.size, toppings: [...draft.toppings], cheese: draft.cheese };
    setPizzas((list) => [p, ...list].slice(0, 3));
    log.push(`.build() checked the rules and returned a finished ${p.size} pizza`, 'ok');
  };

  const addTopping = (t: string) => step(`topping("${t}")`, { ...draft, toppings: draft.toppings.includes(t) ? draft.toppings : [...draft.toppings, t] });

  return (
    <Stage>
      <Row>
        <Node title="PizzaBuilder (work in progress)" tone={err ? 'bad' : 'active'} pulse={tick}>
          <div>size: {draft.size ?? 'not set (required)'}</div>
          <div>toppings: {draft.toppings.join(', ') || 'none'}</div>
          <div>extra cheese: {draft.cheese ? 'yes' : 'no'}</div>
        </Node>
        <Arrow label="build()" />
        <Node title="Finished pizzas" tone={pizzas.length ? 'ok' : 'idle'} small>
          {pizzas.length === 0 ? 'None yet' : pizzas.map((p, i) => (
            <div key={i}>{p.size}, {p.toppings.join(' + ') || 'plain'}{p.cheese ? ', extra cheese' : ''}</div>
          ))}
        </Node>
      </Row>
      <Controls>
        <Btn onClick={() => step('size("medium")', { ...draft, size: 'medium' })}>size medium</Btn>
        <Btn onClick={() => step('size("large")', { ...draft, size: 'large' })}>size large</Btn>
        <Btn onClick={() => addTopping('paneer')}>+ paneer</Btn>
        <Btn onClick={() => addTopping('onion')}>+ onion</Btn>
        <Btn onClick={() => step('extraCheese()', { ...draft, cheese: true })}>extra cheese</Btn>
        <Btn primary onClick={build}>build()</Btn>
        <Btn onClick={() => { setDraft(EMPTY); setErr(false); log.push('new PizzaBuilder() started fresh', 'idle'); }}>New builder</Btn>
      </Controls>
      <Log lines={log.lines} />
    </Stage>
  );
}

const content: PatternContent = {
  intent: 'Build a complex object step by step through a helper, then get the finished object in one final call.',
  problem: 'A Pizza has a required size and many optional parts. A constructor like new Pizza("large", null, true, false, null) is unreadable, and it is easy to swap two booleans. Setting fields one by one on the real object leaves it half made and changeable.',
  solution: 'A separate builder collects the values through small named methods that return the builder itself, so calls chain. A final build() checks the rules and returns a complete, often immutable, object. Callers only set what they need.',
  analogy: 'Ordering at a Subway counter. You pick bread, fillings and sauces one at a time, and only at the end do you get a wrapped sandwich.',
  useWhen: [
    'An object has many optional fields or several valid combinations',
    'You want the finished object to be immutable and always valid',
    'Telescoping constructors or long argument lists are getting hard to read',
  ],
  avoidWhen: [
    'The object has two or three fields. A constructor is fine.',
    'Your language has named and default arguments, or object literals, that already read clearly',
  ],
  inTheWild: ['StringBuilder in Java and .NET', 'java.net.http.HttpRequest.newBuilder()', 'Lombok @Builder', 'Query builders like Knex and the Prisma fluent API'],
  related: ['abstract-factory', 'prototype', 'composite'],
  scenarios: [
    'An HttpRequest has a required URL and optional headers, timeout and body. You want calls like request().url(u).timeout(5).header(k, v).create() that refuse to finish without a URL.',
    'An immutable Email object has a recipient, subject, optional cc, bcc and attachments. Callers set only what they need through chained methods, then get the final object.',
  ],
  demoHint: 'Add toppings in any order and press build(). Try it before picking a size and see the builder refuse.',
  Demo,
  code: {
    ts: `class Pizza {
  constructor(
    readonly size: string,
    readonly toppings: readonly string[],
    readonly extraCheese: boolean,
  ) {}
}

class PizzaBuilder {
  private size?: string;
  private toppings: string[] = [];
  private cheese = false;

  setSize(size: string) { this.size = size; return this; }
  topping(t: string) { this.toppings.push(t); return this; }
  extraCheese() { this.cheese = true; return this; }

  build(): Pizza {
    if (!this.size) throw new Error("Size is required");
    return new Pizza(this.size, [...this.toppings], this.cheese);
  }
}

const pizza = new PizzaBuilder()
  .setSize("large")
  .topping("paneer")
  .topping("onion")
  .extraCheese()
  .build();`,
    java: `import java.util.ArrayList;
import java.util.List;

public final class Pizza {
    private final String size;
    private final List<String> toppings;
    private final boolean extraCheese;

    private Pizza(Builder b) {
        this.size = b.size;
        this.toppings = List.copyOf(b.toppings);
        this.extraCheese = b.extraCheese;
    }

    public static class Builder {
        private String size;
        private final List<String> toppings = new ArrayList<>();
        private boolean extraCheese;

        public Builder size(String size) { this.size = size; return this; }
        public Builder topping(String t) { toppings.add(t); return this; }
        public Builder extraCheese()     { extraCheese = true; return this; }

        public Pizza build() {
            if (size == null) throw new IllegalStateException("Size is required");
            return new Pizza(this);
        }
    }

    public static void main(String[] args) {
        Pizza p = new Pizza.Builder().size("large").topping("paneer").extraCheese().build();
        System.out.println(p.size + " " + p.toppings + " cheese=" + p.extraCheese);
    }
}`,
  },
};

export default content;
