import { useState } from 'react';
import { Arrow, Btn, Choice, Controls, Log, Node, Row, Stage, useLog } from '../kit';
import type { PatternContent } from '../types';

type Style = 'normal' | 'color';
type Who = 'Mowgli' | 'Sherkhan';
const FACTORY: Record<Style, { cls: string; prefix: string }> = {
  normal: { cls: 'NormalCharacterFactory', prefix: 'Normal' },
  color: { cls: 'ColorCharacterFactory', prefix: 'Color' },
};

function Demo() {
  const [style, setStyle] = useState<Style>('normal');
  const [cast, setCast] = useState<Who[]>(['Mowgli', 'Sherkhan']);
  const [tick, setTick] = useState(0);
  const log = useLog();
  const f = FACTORY[style];

  const switchFactory = (next: Style) => {
    setStyle(next);
    setTick((t) => t + 1);
    log.push(`Animation now holds a ${FACTORY[next].cls}. Every character is now made by it.`, 'warn');
    cast.forEach((c) => log.push(`factory.create${c}() gave ${FACTORY[next].prefix}${c}`, 'ok'));
  };

  const add = (who: Who) => {
    setCast((c) => [...c, who].slice(-6));
    setTick((t) => t + 1);
    log.push(`factory.create${who}() gave ${f.prefix}${who}. Animation never named that class.`, 'ok');
  };

  return (
    <Stage>
      <Row>
        <Node title="Animation (client)" small pulse={tick}>Calls createMowgli() and createSherkhan()</Node>
        <Arrow label="uses" />
        <Node title={f.cls} tone="active" pulse={style}>
          <div>createMowgli() returns {f.prefix}Mowgli</div>
          <div>createSherkhan() returns {f.prefix}Sherkhan</div>
        </Node>
      </Row>
      <Row wrap>
        {cast.map((c, i) => (
          <Node key={i} title={`${f.prefix}${c}`} tone={style === 'color' ? 'ok' : 'idle'} pulse={tick} small>
            {style === 'color' ? 'Rendered in full color' : 'Rendered in black and white'}
          </Node>
        ))}
      </Row>
      <Controls>
        <Choice label="Factory" value={style} onChange={switchFactory} options={[
          { value: 'normal', label: 'Normal' },
          { value: 'color', label: 'Color' },
        ]} />
        <Btn primary onClick={() => add('Mowgli')}>Add Mowgli</Btn>
        <Btn onClick={() => add('Sherkhan')}>Add Sherkhan</Btn>
        <Btn onClick={log.clear}>Clear log</Btn>
      </Controls>
      <Log lines={log.lines} />
    </Stage>
  );
}

const content: PatternContent = {
  aka: ['Kit'],
  intent: 'Create whole families of related objects through one interface, so the pieces always match.',
  problem: 'A Jungle Book cartoon can render in black and white or in color. If scene code calls new ColorMowgli() here and new NormalSherkhan() there, one mistake gives you a colored Mowgli next to a grey tiger. Every new style means edits all over the scene code.',
  solution: 'Define a factory interface with one create method per product, like createMowgli() and createSherkhan(). Each style gets its own factory class. The scene receives one factory and only calls its methods, so every character it gets belongs to the same family.',
  analogy: 'Buying a furniture set from one showroom line. Pick the teak line and the sofa, table and chairs all match. Switch lines and they all switch together.',
  useWhen: [
    'You have several products that must be used together as a family',
    'The family is chosen once, from config, platform or theme',
    'Client code should not know any concrete product class',
  ],
  avoidWhen: [
    'There is only one product type. Factory Method or Simple Factory is enough.',
    'New product types appear often. Each one forces a change to every factory.',
  ],
  inTheWild: ['javax.xml.parsers.DocumentBuilderFactory', 'Swing look and feel classes (UIManager and LookAndFeel)', 'JDBC Connection creating matching Statement and PreparedStatement objects', 'java.awt.Toolkit, which creates native widget peers for each platform'],
  related: ['factory-method', 'simple-factory', 'bridge'],
  scenarios: [
    'Your UI toolkit must draw a Button, a Checkbox and a Menu that all look like macOS or all look like Windows. Code that builds screens should never mix the two.',
    'A data layer needs a Connection, a Command and a Reader that all belong to the same database vendor, picked once at startup.',
  ],
  demoHint: 'Add a few characters, then switch the factory. The whole cast changes style together.',
  Demo,
  code: {
    ts: `interface Character { render(): string }

interface CharacterFactory {
  createMowgli(): Character;
  createSherkhan(): Character;
}

class NormalFactory implements CharacterFactory {
  createMowgli() { return { render: () => "Mowgli in black and white" }; }
  createSherkhan() { return { render: () => "Sherkhan in black and white" }; }
}

class ColorFactory implements CharacterFactory {
  createMowgli() { return { render: () => "Mowgli in color" }; }
  createSherkhan() { return { render: () => "Sherkhan in color" }; }
}

class Animation {
  private cast: Character[];
  constructor(factory: CharacterFactory) {
    this.cast = [factory.createMowgli(), factory.createSherkhan()];
  }
  render() { this.cast.forEach((c) => console.log(c.render())); }
}

const useColor = true;
new Animation(useColor ? new ColorFactory() : new NormalFactory()).render();`,
    java: `import java.util.List;

interface Character { void render(); }

interface CharacterFactory {
    Character createMowgli();
    Character createSherkhan();
}

class NormalCharacterFactory implements CharacterFactory {
    public Character createMowgli()   { return () -> System.out.println("Mowgli in black and white"); }
    public Character createSherkhan() { return () -> System.out.println("Sherkhan in black and white"); }
}

class ColorCharacterFactory implements CharacterFactory {
    public Character createMowgli()   { return () -> System.out.println("Mowgli in color"); }
    public Character createSherkhan() { return () -> System.out.println("Sherkhan in color"); }
}

class Animation {
    private final List<Character> cast;

    Animation(CharacterFactory factory) {
        cast = List.of(factory.createMowgli(), factory.createSherkhan());
    }

    void render() { cast.forEach(Character::render); }
}

public class Main {
    public static void main(String[] args) {
        new Animation(new NormalCharacterFactory()).render();
        new Animation(new ColorCharacterFactory()).render();
    }
}`,
  },
};

export default content;
