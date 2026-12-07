import { useState, type ReactNode } from 'react';
import { Btn, Choice, Controls, Log, Node, Row, Stage, Toggle, useLog, useTicker, type Tone } from '../kit';
import type { PatternContent } from '../types';

type Op = '+' | '-' | '*';
type Expr = { kind: 'num'; value: number } | { kind: 'op'; op: Op; left: Expr; right: Expr };

const num = (value: number): Expr => ({ kind: 'num', value });
const op = (o: Op, left: Expr, right: Expr): Expr => ({ kind: 'op', op: o, left, right });
const NAMES: Record<Op, string> = { '+': 'Add', '-': 'Subtract', '*': 'Multiply' };
const apply = (o: Op, a: number, b: number) => (o === '+' ? a + b : o === '-' ? a - b : a * b);

const PROGRAMS: Record<string, Expr> = {
  a: op('+', num(2), op('*', num(3), num(4))),
  b: op('*', op('-', num(8), num(3)), num(2)),
  c: op('-', op('-', num(10), num(4)), num(1)),
};
const OPTIONS = [
  { value: 'a', label: '2 + 3 * 4' },
  { value: 'b', label: '(8 - 3) * 2' },
  { value: 'c', label: '10 - 4 - 1' },
];

// Children before parents: the order a recursive interpret() finishes in.
const order = (e: Expr): Expr[] => (e.kind === 'num' ? [e] : [...order(e.left), ...order(e.right), e]);

function Demo() {
  const [key, setKey] = useState('a');
  const [step, setStep] = useState(0);
  const [auto, setAuto] = useState(false);
  const log = useLog();

  const steps = order(PROGRAMS[key]);
  const values = new Map<Expr, number>();
  steps.forEach((n) => values.set(n, n.kind === 'num' ? n.value : apply(n.op, values.get(n.left)!, values.get(n.right)!)));
  const finished = step >= steps.length;

  const next = () => {
    if (finished) return;
    const n = steps[step];
    const v = values.get(n)!;
    if (n.kind === 'num') log.push(`Number ${v} interprets to ${v}`, 'idle');
    else log.push(`${NAMES[n.op]}: ${values.get(n.left)} ${n.op} ${values.get(n.right)} = ${v}`, step === steps.length - 1 ? 'ok' : 'warn');
    setStep(step + 1);
  };

  useTicker(auto && !finished, 800, next);

  const pick = (k: string) => {
    setKey(k);
    setStep(0);
    log.clear();
  };

  const draw = (e: Expr): ReactNode => {
    const i = steps.indexOf(e);
    const tone: Tone = i < step ? 'ok' : i === step ? 'active' : 'idle';
    const shown = i < step ? `= ${values.get(e)}` : 'waiting';
    const pulse = i === step - 1 ? step : undefined;
    if (e.kind === 'num') return <Node key={i} small title={`Number ${e.value}`} tone={tone} pulse={pulse}>{shown}</Node>;
    return (
      <Node key={i} title={`${NAMES[e.op]} (${e.op})`} tone={tone} pulse={pulse}>
        <Row>{draw(e.left)}{draw(e.right)}</Row>
        <div>{shown}</div>
      </Node>
    );
  };

  return (
    <Stage>
      <Row>{draw(PROGRAMS[key])}</Row>
      <Controls>
        <Choice label="Expression" value={key} options={OPTIONS} onChange={pick} />
      </Controls>
      <Controls>
        <Btn primary onClick={next} disabled={finished}>Interpret next node</Btn>
        <Toggle label="Auto run" on={auto} onChange={setAuto} />
        <Btn onClick={() => pick(key)}>Start over</Btn>
      </Controls>
      <Log lines={log.lines} empty="Press Interpret next node to start at the leaves." />
    </Stage>
  );
}

const content: PatternContent = {
  intent: 'Represent each rule of a tiny language as a class, then evaluate a sentence by walking a tree of those classes.',
  problem: 'Your app lets admins write rules like "cart total > 500 and city is Pune". A pile of if statements and string splitting quickly breaks when rules get nested, and adding one new operator means rewriting the parser logic everywhere.',
  solution: 'Give every grammar rule its own class with an interpret method: numbers, variables, add, and, or. A sentence becomes a tree of these objects. Calling interpret on the root asks each child to interpret itself first and then combines the results.',
  analogy: 'Reading a recipe. "Mix the batter, then bake it" only makes sense once you know what mix and bake mean. Each word has its own meaning, and you understand the sentence by putting those meanings together.',
  useWhen: [
    'You have a small, stable language such as rules, filters or formulas',
    'Sentences are naturally trees of smaller expressions',
    'Users or config files supply expressions that you evaluate at run time',
  ],
  avoidWhen: [
    'The grammar is large or changes often. Use a parser generator like ANTLR instead.',
    'Speed matters a lot. Walking an object tree is slower than compiled code.',
  ],
  inTheWild: [
    'Spring Expression Language (SpEL)',
    'java.util.regex.Pattern compiles a regex into a tree of match nodes',
    'math.js parse() returning nodes you can evaluate',
  ],
  related: ['composite', 'visitor', 'iterator'],
  scenarios: [
    'Admins type discount rules like "cart > 500 AND city = Pune" and each rule is turned into a tree of rule objects that the app evaluates for every order.',
    'A calculator represents (3 + 4) * 2 as number and operator objects, and asks the top object to compute its value by asking its children first.',
  ],
  demoHint: 'Pick an expression and interpret one node at a time. Leaves go first, then each operator combines its children.',
  Demo,
  code: {
    ts: `type Context = Map<string, number>;

interface Expr {
  interpret(ctx: Context): number;
}

class Num implements Expr {
  constructor(private value: number) {}
  interpret() { return this.value; }
}

class Var implements Expr {
  constructor(private name: string) {}
  interpret(ctx: Context) { return ctx.get(this.name) ?? 0; }
}

class Add implements Expr {
  constructor(private left: Expr, private right: Expr) {}
  interpret(ctx: Context) { return this.left.interpret(ctx) + this.right.interpret(ctx); }
}

class Mul implements Expr {
  constructor(private left: Expr, private right: Expr) {}
  interpret(ctx: Context) { return this.left.interpret(ctx) * this.right.interpret(ctx); }
}

// price * qty + 40
const total = new Add(new Mul(new Var("price"), new Var("qty")), new Num(40));

const ctx = new Map([["price", 120], ["qty", 3]]);
console.log(total.interpret(ctx)); // 400`,
    java: `import java.util.Map;

interface Expr {
    int interpret(Map<String, Integer> ctx);
}

record Num(int value) implements Expr {
    public int interpret(Map<String, Integer> ctx) { return value; }
}

record Var(String name) implements Expr {
    public int interpret(Map<String, Integer> ctx) { return ctx.getOrDefault(name, 0); }
}

record Add(Expr left, Expr right) implements Expr {
    public int interpret(Map<String, Integer> ctx) {
        return left.interpret(ctx) + right.interpret(ctx);
    }
}

record Mul(Expr left, Expr right) implements Expr {
    public int interpret(Map<String, Integer> ctx) {
        return left.interpret(ctx) * right.interpret(ctx);
    }
}

public class Main {
    public static void main(String[] args) {
        // price * qty + 40
        Expr total = new Add(new Mul(new Var("price"), new Var("qty")), new Num(40));
        System.out.println(total.interpret(Map.of("price", 120, "qty", 3))); // 400
    }
}`,
  },
};

export default content;
