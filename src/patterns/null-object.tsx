import { useState } from 'react';
import { Arrow, Btn, Choice, Controls, Log, Node, Row, Stage, Toggle, useLog, type Tone } from '../kit';
import type { PatternContent } from '../types';

type Who = 'asha' | 'ravi' | 'guest';
const DB: Record<string, { name: string; discount: number }> = {
  asha: { name: 'Asha', discount: 10 },
  ravi: { name: 'Ravi', discount: 5 },
};

function Demo() {
  const [who, setWho] = useState<Who>('asha');
  const [useNull, setUseNull] = useState(false);
  const [tick, setTick] = useState(0);
  const [result, setResult] = useState<{ text: string; tone: Tone } | null>(null);
  const log = useLog();

  const found = DB[who];
  const returned = found ? `RealCustomer(${found.name})` : useNull ? 'GuestCustomer' : 'null';

  const checkout = () => {
    setTick((t) => t + 1);
    const price = 500;
    if (!found && !useNull) {
      setResult({ text: 'Crashed', tone: 'bad' });
      log.push('customer.discount() threw TypeError: cannot read properties of null', 'bad');
      return;
    }
    const name = found ? found.name : 'Guest';
    const discount = found ? found.discount : 0;
    const total = price - (price * discount) / 100;
    setResult({ text: `₹${total}`, tone: 'ok' });
    log.push(`${name}: discount ${discount}%, pays ₹${total}${found ? '' : '. GuestCustomer just returned safe defaults.'}`, found ? 'ok' : 'warn');
  };

  return (
    <Stage>
      <Row>
        <Node title="findCustomer(id)" pulse={tick} small>Looks up "{who}"</Node>
        <Arrow label="returns" />
        <Node title={returned} tone={found ? 'ok' : useNull ? 'warn' : 'bad'} pulse={tick}>
          {found ? `name ${found.name}, discount ${found.discount}%` : useNull ? 'name "Guest", discount 0%, sendOffer() does nothing' : 'Nothing at all'}
        </Node>
        <Arrow label="checkout" />
        <Node title="Total for ₹500 cart" tone={result?.tone ?? 'idle'} pulse={result ? tick : undefined} small>
          {result?.text ?? 'Not run'}
        </Node>
      </Row>
      <Controls>
        <Choice label="Customer id" value={who} onChange={(v) => { setWho(v); setResult(null); }} options={[
          { value: 'asha', label: 'asha' },
          { value: 'ravi', label: 'ravi' },
          { value: 'guest', label: 'unknown' },
        ]} />
        <Toggle label="Return a Null Object" on={useNull} onChange={(v) => { setUseNull(v); setResult(null); }} />
        <Btn primary onClick={checkout}>Checkout</Btn>
        <Btn onClick={log.clear}>Clear log</Btn>
      </Controls>
      <Log lines={log.lines} />
    </Stage>
  );
}

const content: PatternContent = {
  aka: ['Special Case', 'Active Nothing'],
  intent: 'Return an object that safely does nothing instead of null, so callers never need a null check.',
  problem: 'findCustomer() returns null for a visitor who is not logged in. Now every caller must write if (customer != null) before asking for a name or a discount. Forget it once and checkout crashes.',
  solution: 'Create a class that implements the same interface with harmless defaults: name "Guest", discount 0, sendOffer() does nothing. Return it instead of null. Callers treat every customer the same way and the null checks disappear.',
  analogy: 'A blank cheque leaf with "Nil" written on it. Accounts can process it like any other cheque, and nothing gets paid out.',
  useWhen: [
    'Many callers repeat the same null check with the same default behavior',
    'A sensible "do nothing" behavior exists, like a silent logger or zero discount',
    'You want optional collaborators, such as no op listeners, without if checks',
  ],
  avoidWhen: [
    'Missing data is a real error that should fail loudly',
    'Callers need to act differently when the value is absent. Optional or a nullable type makes that explicit.',
  ],
  inTheWild: ['Collections.emptyList() in Java', 'NullLogger in PHP PSR-3 and in .NET Microsoft.Extensions.Logging', 'NOPLogger in SLF4J', 'Returning an empty array instead of null in JavaScript APIs'],
  related: ['strategy', 'state', 'proxy'],
  scenarios: [
    'When no logger is configured, your library uses a logger whose methods are empty, so the rest of the code can call log.info() without any checks.',
    'An unknown visitor gets a GuestCustomer object with zero discount and an empty cart history, instead of a null that every page must test for.',
  ],
  demoHint: 'Pick the unknown customer and check out. Then turn on the Null Object and try again.',
  Demo,
  code: {
    ts: `interface Customer {
  name(): string;
  discount(): number;
  sendOffer(text: string): void;
}

class RealCustomer implements Customer {
  constructor(private n: string, private d: number) {}
  name() { return this.n; }
  discount() { return this.d; }
  sendOffer(text: string) { console.log("To " + this.n + ": " + text); }
}

class GuestCustomer implements Customer {
  name() { return "Guest"; }
  discount() { return 0; }
  sendOffer() {} // intentionally does nothing
}

const db = new Map<string, Customer>([["asha", new RealCustomer("Asha", 10)]]);

function findCustomer(id: string): Customer {
  return db.get(id) ?? new GuestCustomer();
}

const c = findCustomer("unknown");
console.log(c.name(), 500 * (1 - c.discount() / 100)); // Guest 500
c.sendOffer("Diwali sale");                             // no crash, no check`,
    java: `import java.util.Map;

interface Customer {
    String name();
    int discount();
    void sendOffer(String text);
}

record RealCustomer(String name, int discount) implements Customer {
    public void sendOffer(String text) { System.out.println("To " + name + ": " + text); }
}

final class GuestCustomer implements Customer {
    static final GuestCustomer INSTANCE = new GuestCustomer();
    public String name() { return "Guest"; }
    public int discount() { return 0; }
    public void sendOffer(String text) {}
}

public class Main {
    static final Map<String, Customer> DB = Map.of("asha", new RealCustomer("Asha", 10));

    static Customer findCustomer(String id) {
        return DB.getOrDefault(id, GuestCustomer.INSTANCE);
    }

    public static void main(String[] args) {
        Customer c = findCustomer("unknown");
        System.out.println(c.name() + " pays " + 500 * (100 - c.discount()) / 100);
        c.sendOffer("Diwali sale");
    }
}`,
  },
};

export default content;
