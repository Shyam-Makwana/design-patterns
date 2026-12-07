import { useState } from 'react';
import { Btn, Choice, Controls, Log, Node, Row, Stage, useLog } from '../kit';
import type { PatternContent } from '../types';

type Shape = { kind: 'Circle'; r: number } | { kind: 'Square'; side: number } | { kind: 'Rectangle'; w: number; h: number };
type Op = 'area' | 'perimeter' | 'svg';

const SHAPES: Shape[] = [{ kind: 'Circle', r: 2 }, { kind: 'Square', side: 3 }, { kind: 'Rectangle', w: 4, h: 2 }, { kind: 'Circle', r: 1 }];

interface Visitor { name: string; circle(r: number): string; square(s: number): string; rectangle(w: number, h: number): string }

const VISITORS: Record<Op, Visitor> = {
  area: { name: 'AreaVisitor', circle: (r) => (Math.PI * r * r).toFixed(2), square: (s) => `${s * s}`, rectangle: (w, h) => `${w * h}` },
  perimeter: { name: 'PerimeterVisitor', circle: (r) => (2 * Math.PI * r).toFixed(2), square: (s) => `${4 * s}`, rectangle: (w, h) => `${2 * (w + h)}` },
  svg: { name: 'SvgExportVisitor', circle: (r) => `<circle r="${r}"/>`, square: (s) => `<rect width="${s}" height="${s}"/>`, rectangle: (w, h) => `<rect width="${w}" height="${h}"/>` },
};

const accept = (s: Shape, v: Visitor) => (s.kind === 'Circle' ? v.circle(s.r) : s.kind === 'Square' ? v.square(s.side) : v.rectangle(s.w, s.h));
const describe = (s: Shape) => (s.kind === 'Circle' ? `r = ${s.r}` : s.kind === 'Square' ? `side = ${s.side}` : `${s.w} x ${s.h}`);

function Demo() {
  const [op, setOp] = useState<Op>('area');
  const [results, setResults] = useState<string[]>([]);
  const [tick, setTick] = useState(0);
  const log = useLog(10);
  const visitor = VISITORS[op];

  const run = () => {
    const out = SHAPES.map((s) => accept(s, visitor));
    setResults(out);
    setTick((t) => t + 1);
    log.clear();
    for (let i = SHAPES.length - 1; i >= 0; i--) {
      const s = SHAPES[i];
      log.push(`${s.kind.toLowerCase()}.accept(${visitor.name}) called visit${s.kind}() and got ${out[i]}`, 'ok');
    }
  };

  const choose = (o: Op) => {
    setOp(o);
    setResults([]);
  };

  return (
    <Stage>
      <Row>
        <Node title={`Visitor: ${visitor.name}`} tone="active" pulse={tick} small>
          One visit method per shape type
        </Node>
      </Row>
      <Row wrap>
        {SHAPES.map((s, i) => (
          <Node key={i} title={s.kind} tone={results[i] ? 'ok' : 'idle'} pulse={results[i] ? tick : undefined} small>
            {describe(s)}
            <br />
            {results[i] ?? 'Not visited yet'}
          </Node>
        ))}
      </Row>
      <Controls>
        <Choice
          label="Operation"
          value={op}
          onChange={choose}
          options={[
            { value: 'area', label: 'Area' },
            { value: 'perimeter', label: 'Perimeter' },
            { value: 'svg', label: 'Export SVG' },
          ]}
        />
      </Controls>
      <Controls>
        <Btn primary onClick={run}>Visit every shape</Btn>
        <Btn onClick={log.clear}>Clear log</Btn>
      </Controls>
      <Log lines={log.lines} empty="Pick an operation and visit the shapes. The shape classes never change." />
    </Stage>
  );
}

const content: PatternContent = {
  intent: 'Add new operations to a group of classes without changing those classes, by moving each operation into a visitor object.',
  problem: 'You have Circle, Square and Rectangle classes. First you need area, then perimeter, then SVG export, then JSON export. Adding each one to every shape class bloats them with unrelated code and means editing stable classes again and again.',
  solution: 'Each shape gets one accept(visitor) method that calls back the matching visitCircle, visitSquare or visitRectangle. Every new operation becomes a visitor class with one method per shape type. The shapes stay untouched.',
  analogy: 'A tax officer visiting shops in a market. Each shop just lets the officer in, and the officer knows how to assess a sweet shop differently from a mobile shop. Next month a health inspector visits the same shops with different rules.',
  useWhen: [
    'The set of classes is stable but you keep adding new operations over them',
    'An operation needs different logic for each concrete type',
    'You walk a tree of mixed node types, like a syntax tree, and run passes over it',
  ],
  avoidWhen: [
    'New element types are added often. Every visitor must then change.',
    'Your language has pattern matching over sealed types and a simple switch does the job',
    'There are only one or two operations',
  ],
  inTheWild: ['Babel plugins visiting AST nodes', 'ESLint rules written as node visitors', 'javax.lang.model ElementVisitor in Java annotation processing', 'Java FileVisitor used by Files.walkFileTree'],
  related: ['composite', 'iterator', 'interpreter'],
  scenarios: [
    'A compiler has a fixed set of syntax tree node classes. You want to add a type checker pass and later a code formatter pass without editing the node classes.',
    'An insurance app has Car, Home and Health policy classes that rarely change. You keep adding new calculations over all of them, like premium, tax and risk score, each with different logic per policy type.',
  ],
  demoHint: 'Pick an operation and visit every shape. Each shape calls back the right visit method, and no shape class changes.',
  Demo,
  code: {
    ts: `interface ShapeVisitor<R> {
  visitCircle(c: Circle): R;
  visitSquare(s: Square): R;
}

interface Shape {
  accept<R>(v: ShapeVisitor<R>): R;
}

class Circle implements Shape {
  constructor(public r: number) {}
  accept<R>(v: ShapeVisitor<R>) { return v.visitCircle(this); }
}

class Square implements Shape {
  constructor(public side: number) {}
  accept<R>(v: ShapeVisitor<R>) { return v.visitSquare(this); }
}

const area: ShapeVisitor<number> = {
  visitCircle: (c) => Math.PI * c.r * c.r,
  visitSquare: (s) => s.side * s.side,
};

const toSvg: ShapeVisitor<string> = {
  visitCircle: (c) => '<circle r="' + c.r + '"/>',
  visitSquare: (s) => '<rect width="' + s.side + '"/>',
};

const shapes: Shape[] = [new Circle(2), new Square(3)];
shapes.forEach((s) => console.log(s.accept(area), s.accept(toSvg)));`,
    java: `interface ShapeVisitor<R> {
    R visitCircle(Circle c);
    R visitSquare(Square s);
}

interface Shape {
    <R> R accept(ShapeVisitor<R> v);
}

record Circle(double r) implements Shape {
    public <R> R accept(ShapeVisitor<R> v) { return v.visitCircle(this); }
}

record Square(double side) implements Shape {
    public <R> R accept(ShapeVisitor<R> v) { return v.visitSquare(this); }
}

class AreaVisitor implements ShapeVisitor<Double> {
    public Double visitCircle(Circle c) { return Math.PI * c.r() * c.r(); }
    public Double visitSquare(Square s) { return s.side() * s.side(); }
}

class SvgVisitor implements ShapeVisitor<String> {
    public String visitCircle(Circle c) { return "<circle r=\\"" + c.r() + "\\"/>"; }
    public String visitSquare(Square s) { return "<rect width=\\"" + s.side() + "\\"/>"; }
}

public class Main {
    public static void main(String[] args) {
        Shape[] shapes = { new Circle(2), new Square(3) };
        for (Shape s : shapes) {
            System.out.println(s.accept(new AreaVisitor()) + " " + s.accept(new SvgVisitor()));
        }
    }
}`,
  },
};

export default content;
