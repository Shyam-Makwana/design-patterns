import { useState } from 'react';
import { Arrow, Btn, Controls, Log, Node, Row, Stage, Toggle, useLog } from '../kit';
import type { PatternContent } from '../types';

type Kind = 'circle' | 'rectangle' | 'triangle';
const LABEL: Record<Kind, string> = { circle: 'Circle', rectangle: 'Rectangle', triangle: 'Triangle' };

function Demo() {
  const [shapes, setShapes] = useState<{ id: number; kind: Kind }[]>([]);
  const [triangle, setTriangle] = useState(false);
  const [last, setLast] = useState<Kind | null>(null);
  const [tick, setTick] = useState(0);
  const [failed, setFailed] = useState(false);
  const log = useLog();

  const supported: Kind[] = triangle ? ['circle', 'rectangle', 'triangle'] : ['circle', 'rectangle'];

  const ask = (kind: Kind) => {
    setTick((t) => t + 1);
    setLast(kind);
    if (!supported.includes(kind)) {
      setFailed(true);
      log.push(`ShapeFactory.create("${kind}") has no case for it. Unknown shape.`, 'bad');
      return;
    }
    setFailed(false);
    setShapes((s) => [...s, { id: tick + 1, kind }].slice(-6));
    log.push(`Canvas asked for "${kind}". Factory ran new ${LABEL[kind]}().`, 'ok');
  };

  const toggleTriangle = (on: boolean) => {
    setTriangle(on);
    log.push(on ? 'Added one case to the factory. Canvas code did not change.' : 'Removed the triangle case from the factory.', 'warn');
  };

  return (
    <Stage>
      <Row>
        <Node title="Canvas (client)" pulse={tick} small>Only knows the word "{last ?? '...'}"</Node>
        <Arrow label="create(type)" />
        <Node title="ShapeFactory" tone={failed ? 'bad' : last ? 'active' : 'idle'} pulse={tick}>
          {supported.map((k) => (
            <div key={k}>{k === last && !failed ? '> ' : ''}case "{k}": new {LABEL[k]}()</div>
          ))}
        </Node>
        <Arrow label="Shape" />
        <Node title="Shapes on canvas" tone={shapes.length ? 'ok' : 'idle'} small>
          {shapes.length ? shapes.map((s) => LABEL[s.kind]).join(', ') : 'Empty'}
        </Node>
      </Row>
      <Controls>
        <Btn primary onClick={() => ask('circle')}>Add circle</Btn>
        <Btn onClick={() => ask('rectangle')}>Add rectangle</Btn>
        <Btn onClick={() => ask('triangle')}>Add triangle</Btn>
        <Toggle label="Factory knows Triangle" on={triangle} onChange={toggleTriangle} />
        <Btn onClick={log.clear}>Clear log</Btn>
      </Controls>
      <Log lines={log.lines} />
    </Stage>
  );
}

const content: PatternContent = {
  aka: ['Static factory', 'Factory function'],
  intent: 'Put the decision of which class to create inside one function, so callers just say what they want.',
  problem: 'A drawing app creates shapes in ten places with new Circle and new Rectangle. Each place repeats the same if or switch on the shape name. Adding a Triangle means hunting down every copy.',
  solution: 'Move that switch into one factory function. Callers pass a name or a setting and get back the common Shape type. Only the factory knows the concrete classes, so a new shape is a one line change in one place.',
  analogy: 'A tea stall counter. You say "one cutting chai" and get a cup. You never walk into the kitchen to pick the pot and the milk yourself.',
  useWhen: [
    'The class to create depends on input, config or a user choice',
    'The same creation switch is copied in several places',
    'Callers should depend on an interface, not on concrete classes',
  ],
  avoidWhen: [
    'There is only one class. A plain constructor is clearer.',
    'New types are added so often that the switch keeps growing. A registry map or Factory Method fits better.',
  ],
  inTheWild: ['java.util.Calendar.getInstance()', 'NumberFormat.getInstance(locale) in Java', 'document.createElement("div") in the browser', 'Integer.valueOf and List.of in Java'],
  related: ['factory-method', 'abstract-factory', 'singleton'],
  scenarios: [
    'A function reads the "payment" field from a request and returns a UpiPayment, CardPayment or WalletPayment object. Callers only see the Payment interface.',
    'Your app has one static parse(fileName) helper that looks at the extension and returns a CsvReader or a JsonReader, so callers never call new on them.',
  ],
  demoHint: 'Add shapes, then try a triangle. Turn on the triangle case and only the factory changes.',
  Demo,
  code: {
    ts: `interface Shape { draw(): string }

class Circle implements Shape { draw() { return "Circle"; } }
class Rectangle implements Shape { draw() { return "Rectangle"; } }

type ShapeType = "circle" | "rectangle";

function createShape(type: ShapeType): Shape {
  switch (type) {
    case "circle": return new Circle();
    case "rectangle": return new Rectangle();
  }
}

class Canvas {
  private shapes: Shape[] = [];
  add(type: ShapeType) { this.shapes.push(createShape(type)); }
  redraw() { this.shapes.forEach((s) => console.log(s.draw())); }
}

const canvas = new Canvas();
canvas.add("circle");
canvas.add("rectangle");
canvas.redraw();`,
    java: `import java.util.ArrayList;
import java.util.List;

interface Shape { void draw(); }

record Circle(int x, int y, int radius) implements Shape {
    public void draw() { System.out.println("Circle r=" + radius); }
}

record Rectangle(int length, int height) implements Shape {
    public void draw() { System.out.println("Rectangle " + length + "x" + height); }
}

final class ShapeFactory {
    private ShapeFactory() {}

    static Shape create(String type) {
        return switch (type) {
            case "Circle" -> new Circle(10, 10, 20);
            case "Rectangle" -> new Rectangle(10, 20);
            default -> throw new IllegalArgumentException("Unknown shape: " + type);
        };
    }
}

public class Main {
    public static void main(String[] args) {
        List<Shape> canvas = new ArrayList<>();
        canvas.add(ShapeFactory.create("Circle"));
        canvas.add(ShapeFactory.create("Rectangle"));
        canvas.forEach(Shape::draw);
    }
}`,
  },
};

export default content;
