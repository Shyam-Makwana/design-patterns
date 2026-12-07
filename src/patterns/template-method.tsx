import { useState } from 'react';
import { Btn, Choice, Controls, Log, Node, Row, Stage, Toggle, useLog, useTicker, type Tone } from '../kit';
import type { PatternContent } from '../types';

type Drink = 'tea' | 'coffee';

const BREW: Record<Drink, string> = { tea: 'Steep tea leaves with ginger', coffee: 'Drip coffee through a filter' };
const EXTRAS: Record<Drink, string> = { tea: 'Add milk and sugar', coffee: 'Add frothy milk' };

function Demo() {
  const [drink, setDrink] = useState<Drink>('tea');
  const [extras, setExtras] = useState(true);
  const [step, setStep] = useState(-1);
  const log = useLog();

  const steps = [
    { name: 'boilWater()', text: 'Boil water', fixed: true },
    { name: 'brew()', text: BREW[drink], fixed: false },
    { name: 'pourInCup()', text: 'Pour into a cup', fixed: true },
    { name: 'addExtras()', text: extras ? EXTRAS[drink] : 'Skipped by the hook', fixed: false },
  ];

  useTicker(step >= 0, 700, () => {
    const s = steps[step];
    if (step === 3 && !extras) log.push(`wantsExtras() said no, so ${s.name} is skipped`, 'warn');
    else log.push(`${s.name}: ${s.text}${s.fixed ? ' (base class)' : ` (${drink === 'tea' ? 'Tea' : 'Coffee'} class)`}`, s.fixed ? 'idle' : 'ok');
    if (step === 3) {
      log.push(`prepare() finished. Your ${drink} is ready.`, 'ok');
      setStep(-1);
    } else setStep(step + 1);
  });

  const tone = (i: number): Tone => {
    if (step === i) return 'active';
    if (i === 3 && !extras) return 'idle';
    return steps[i].fixed ? 'idle' : 'ok';
  };

  return (
    <Stage>
      <Row>
        <Node title="Template method: prepare()" tone={step >= 0 ? 'active' : 'idle'} small>Runs the four steps in this exact order</Node>
      </Row>
      <Row wrap>
        {steps.map((s, i) => (
          <Node key={s.name} title={s.name} tone={tone(i)} pulse={step === i ? `${i}${drink}` : undefined} small>
            {s.text}
            <br />
            {s.fixed ? 'Fixed in base class' : `Filled in by ${drink === 'tea' ? 'Tea' : 'Coffee'}`}
          </Node>
        ))}
      </Row>
      <Controls>
        <Choice label="Subclass" value={drink} onChange={setDrink} options={[{ value: 'tea', label: 'Masala tea' }, { value: 'coffee', label: 'Filter coffee' }]} />
        <Toggle label="Customer wants extras (hook)" on={extras} onChange={setExtras} />
      </Controls>
      <Controls>
        <Btn primary onClick={() => setStep(0)} disabled={step >= 0}>Make a drink</Btn>
        <Btn onClick={log.clear}>Clear log</Btn>
      </Controls>
      <Log lines={log.lines} />
    </Stage>
  );
}

const content: PatternContent = {
  intent: 'Define the steps of an algorithm once in a base class and let subclasses fill in only the steps that differ.',
  problem: 'Making tea and making coffee share most steps. If each class writes the whole recipe, the shared steps get copied, and one day someone changes the order in one copy but not the other.',
  solution: 'The base class owns a final method that calls the steps in a fixed order. Shared steps live in the base class. The varying steps are abstract, so each subclass fills them in. Optional hooks let a subclass skip or tweak a step.',
  analogy: 'A printed exam form. The layout and order of sections never change, and each student only fills in the blanks.',
  useWhen: [
    'Several classes run the same steps in the same order with small differences',
    'You want to stop subclasses from changing the overall flow',
    'A framework needs to call your code at fixed points',
  ],
  avoidWhen: [
    'The variations are large or need to change at run time. Use Strategy instead.',
    'You would need a deep class hierarchy just to share a few lines',
  ],
  inTheWild: ['AbstractList in Java, where you implement get and size', 'HttpServlet.service calling doGet and doPost', 'JUnit setUp and tearDown around each test', 'React class component lifecycle methods'],
  related: ['strategy', 'factory-method', 'builder'],
  scenarios: [
    'Every report runs the same flow: load data, format rows, add a footer. Only the row formatting differs between PDF and Excel, and nobody should be able to reorder the steps.',
    'A base Game class has a final play method that calls start, takeTurn and end in a loop. Chess and Ludo subclasses only override those three methods.',
  ],
  demoHint: 'Switch between tea and coffee and make a drink. The fixed steps never change. Turn off the hook to skip the extras step.',
  Demo,
  code: {
    ts: `abstract class Beverage {
  // The template method: the order of steps is fixed here
  prepare() {
    this.boilWater();
    this.brew();
    this.pourInCup();
    if (this.wantsExtras()) this.addExtras();
  }

  private boilWater() { console.log("Boil water"); }
  private pourInCup() { console.log("Pour into cup"); }

  protected abstract brew(): void;
  protected abstract addExtras(): void;
  protected wantsExtras() { return true; } // hook
}

class Tea extends Beverage {
  protected brew() { console.log("Steep tea leaves"); }
  protected addExtras() { console.log("Add milk and sugar"); }
}

class BlackCoffee extends Beverage {
  protected brew() { console.log("Drip coffee"); }
  protected addExtras() { console.log("Add milk"); }
  protected wantsExtras() { return false; }
}

new Tea().prepare();
new BlackCoffee().prepare();`,
    java: `abstract class Beverage {
    public final void prepare() {
        boilWater();
        brew();
        pourInCup();
        if (wantsExtras()) addExtras();
    }

    private void boilWater() { System.out.println("Boil water"); }
    private void pourInCup() { System.out.println("Pour into cup"); }

    protected abstract void brew();
    protected abstract void addExtras();
    protected boolean wantsExtras() { return true; }
}

class Tea extends Beverage {
    protected void brew() { System.out.println("Steep tea leaves"); }
    protected void addExtras() { System.out.println("Add milk and sugar"); }
}

class BlackCoffee extends Beverage {
    protected void brew() { System.out.println("Drip coffee"); }
    protected void addExtras() { System.out.println("Add milk"); }
    @Override protected boolean wantsExtras() { return false; }
}

public class Main {
    public static void main(String[] args) {
        new Tea().prepare();
        new BlackCoffee().prepare();
    }
}`,
  },
};

export default content;
