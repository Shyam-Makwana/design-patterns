import { useState } from 'react';
import { Arrow, Btn, Choice, Controls, Log, Node, Row, Stage, sleep, useLog } from '../kit';
import type { PatternContent } from '../types';

type Creator = 'road' | 'sea' | 'air';
const INFO: Record<Creator, { cls: string; product: string; eta: string }> = {
  road: { cls: 'RoadLogistics', product: 'Truck', eta: '2 days to Pune' },
  sea: { cls: 'SeaLogistics', product: 'Ship', eta: '12 days to Dubai' },
  air: { cls: 'AirLogistics', product: 'Plane', eta: '1 day to Delhi' },
};

function Demo() {
  const [creator, setCreator] = useState<Creator>('road');
  const [step, setStep] = useState(0);
  const [tick, setTick] = useState(0);
  const [busy, setBusy] = useState(false);
  const log = useLog();
  const info = INFO[creator];

  const plan = async () => {
    setBusy(true);
    setTick((t) => t + 1);
    setStep(1);
    log.push(`${info.cls}.planDelivery() starts. This code lives in the base class.`, 'idle');
    await sleep(450);
    setStep(2);
    log.push(`Base class calls createTransport(). ${info.cls} overrides it and returns new ${info.product}().`, 'warn');
    await sleep(450);
    setStep(3);
    log.push(`Base class calls transport.deliver() without knowing it is a ${info.product}: ${info.eta}.`, 'ok');
    setBusy(false);
  };

  return (
    <Stage>
      <Row>
        <Node title="Logistics (base class)" tone={step === 1 || step === 3 ? 'active' : 'idle'} pulse={step === 1 || step === 3 ? `${tick}-${step}` : undefined}>
          planDelivery() {'{'} t = createTransport(); t.deliver() {'}'}
        </Node>
        <Arrow label="calls the hook" />
        <Node title={`${info.cls} (subclass)`} tone={step === 2 ? 'warn' : 'idle'} pulse={step === 2 ? tick : undefined}>
          createTransport() returns new {info.product}()
        </Node>
        <Arrow label="Transport" />
        <Node title={`Product: ${info.product}`} tone={step >= 2 ? 'ok' : 'idle'} pulse={step === 3 ? tick : undefined} small>
          {step >= 2 ? info.eta : 'Not created yet'}
        </Node>
      </Row>
      <Controls>
        <Choice label="Subclass" value={creator} onChange={(v) => { setCreator(v); setStep(0); }} options={[
          { value: 'road', label: 'Road' },
          { value: 'sea', label: 'Sea' },
          { value: 'air', label: 'Air' },
        ]} />
        <Btn primary onClick={plan} disabled={busy}>Call planDelivery()</Btn>
        <Btn onClick={log.clear}>Clear log</Btn>
      </Controls>
      <Log lines={log.lines} />
    </Stage>
  );
}

const content: PatternContent = {
  aka: ['Virtual constructor'],
  intent: 'Let a base class run the workflow while subclasses decide which object to create inside it.',
  problem: 'Your delivery code was written around trucks. Now you also ship by sea and air. If planDelivery() calls new Truck() directly, you must copy the whole method for each transport or fill it with if checks.',
  solution: 'The base class keeps the shared steps and calls an overridable method, createTransport(), whenever it needs a product. Each subclass overrides that one method to return a Truck, Ship or Plane. The base code only talks to the Transport interface.',
  analogy: 'A franchise kitchen. Head office writes the recipe steps. Each branch decides which local bread to bake when the recipe says "make the bread".',
  useWhen: [
    'A base class or framework owns the flow but cannot know the exact product class',
    'You want users of your library to plug in their own product by subclassing',
    'Each subclass naturally pairs with one kind of product',
  ],
  avoidWhen: [
    'You only need to pick a class from an input value. A Simple Factory is lighter.',
    'You would create a subclass just to change one object. Passing a function or the object itself is simpler.',
  ],
  inTheWild: ['Iterable.iterator() in Java, where each collection returns its own Iterator', 'RecyclerView.Adapter.onCreateViewHolder() in Android', 'Spring AbstractRefreshableApplicationContext.createBeanFactory()', 'java.net.URLStreamHandler.openConnection()'],
  related: ['simple-factory', 'abstract-factory', 'template-method'],
  scenarios: [
    'A Dialog base class has a render() method that calls createButton(). WindowsDialog returns a WindowsButton and WebDialog returns an HtmlButton, while render() stays in the base class.',
    'Each collection class in a library has a method that returns its own iterator type, and generic code only uses the Iterator interface it gets back.',
  ],
  demoHint: 'Pick a subclass and call planDelivery(). The base steps stay the same; only the created product changes.',
  Demo,
  code: {
    ts: `interface Transport { deliver(): string }

class Truck implements Transport { deliver() { return "by road"; } }
class Ship implements Transport { deliver() { return "by sea"; } }

abstract class Logistics {
  protected abstract createTransport(): Transport; // the factory method

  planDelivery(item: string) {
    const transport = this.createTransport();
    return item + " goes " + transport.deliver();
  }
}

class RoadLogistics extends Logistics {
  protected createTransport() { return new Truck(); }
}

class SeaLogistics extends Logistics {
  protected createTransport() { return new Ship(); }
}

console.log(new RoadLogistics().planDelivery("Mangoes"));
console.log(new SeaLogistics().planDelivery("Spices"));`,
    java: `interface Transport { String deliver(); }

class Truck implements Transport { public String deliver() { return "by road"; } }
class Ship implements Transport { public String deliver() { return "by sea"; } }

abstract class Logistics {
    protected abstract Transport createTransport();

    public String planDelivery(String item) {
        Transport transport = createTransport();
        return item + " goes " + transport.deliver();
    }
}

class RoadLogistics extends Logistics {
    @Override protected Transport createTransport() { return new Truck(); }
}

class SeaLogistics extends Logistics {
    @Override protected Transport createTransport() { return new Ship(); }
}

public class Main {
    public static void main(String[] args) {
        System.out.println(new RoadLogistics().planDelivery("Mangoes"));
        System.out.println(new SeaLogistics().planDelivery("Spices"));
    }
}`,
  },
};

export default content;
