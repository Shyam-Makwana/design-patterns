import { useState } from 'react';
import { Arrow, Btn, Controls, Log, Node, Row, Stage, Toggle, useLog } from '../kit';
import type { PatternContent } from '../types';

const MODULES = ['Cart', 'Payment', 'Search'];

function Demo() {
  const [instances, setInstances] = useState<number[]>([]);
  const [broken, setBroken] = useState(false);
  const [caller, setCaller] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  const log = useLog();

  const ask = (mod: string) => {
    setCaller(mod);
    setTick((t) => t + 1);
    if (broken) {
      const id = instances.length + 1;
      setInstances([...instances, id]);
      log.push(`${mod} ran new Logger() and got its own copy, Logger #${id}`, 'bad');
      return;
    }
    if (instances.length === 0) {
      setInstances([1]);
      log.push(`${mod} called getInstance(). First call, so Logger #1 is created now.`, 'warn');
      return;
    }
    log.push(`${mod} called getInstance() and got the same Logger #${instances[0]}`, 'ok');
  };

  return (
    <Stage>
      <Row wrap>
        {MODULES.map((m) => (
          <button key={m} type="button" className="node-btn" onClick={() => ask(m)}>
            <Node title={m} tone={caller === m ? 'active' : 'idle'} pulse={caller === m ? tick : undefined} small>Needs a logger</Node>
          </button>
        ))}
      </Row>
      <Arrow dir="down" label={broken ? 'new Logger()' : 'Logger.getInstance()'} />
      <Row wrap>
        {instances.length === 0 && <Node title="Logger" small>Not created yet (lazy)</Node>}
        {instances.map((id) => (
          <Node key={id} title={`Logger #${id}`} tone={instances.length > 1 ? 'bad' : 'ok'} pulse={id === instances[instances.length - 1] ? tick : undefined} small>
            {instances.length > 1 ? 'Duplicate' : 'The only instance'}
          </Node>
        ))}
      </Row>
      <Controls>
        <Toggle label="Make the constructor public" on={broken} onChange={(v) => { setBroken(v); setInstances([]); log.push(v ? 'Constructor is public now. Nothing stops extra copies.' : 'Constructor is private again. Instances reset.', 'warn'); }} />
        <Btn onClick={() => { setInstances([]); log.clear(); }}>Reset</Btn>
      </Controls>
      <Log lines={log.lines} empty="Tap a module to ask for the logger." />
    </Stage>
  );
}

const content: PatternContent = {
  intent: 'Make sure a class has exactly one instance and give everyone one global way to reach it.',
  problem: 'Your app writes logs from fifty places. If each place creates its own Logger, you get fifty open file handles and lines written out of order. Passing one logger through every constructor feels like a lot of plumbing.',
  solution: 'Make the constructor private and add a static getInstance() that creates the object on first use and returns that same object forever after. Be careful though: it is hidden global state. Tests cannot easily swap it, and code that calls getInstance() hides what it depends on. Today most teams create one instance and pass it in with Dependency Injection instead.',
  analogy: 'The one Prime Minister of a country. Everyone who needs "the PM" reaches the same person through the same office, and you cannot appoint a second one on a whim.',
  useWhen: [
    'There truly must be one instance, such as a hardware device driver or a process wide registry',
    'The object is costly to create and is safe to share',
    'You have no DI container and need a quick, explicit shared object',
  ],
  avoidWhen: [
    'You want to unit test callers with a fake. Inject the dependency instead.',
    'The "only one" rule is just today\'s assumption. Tomorrow you may need two databases or one per tenant.',
    'It holds mutable state that many threads change',
  ],
  inTheWild: ['java.lang.Runtime.getRuntime()', 'Spring beans, which are singleton scoped by default (one per container)', 'ES modules, which are evaluated once so an exported object is shared', 'Java enum singletons, recommended in Effective Java'],
  related: ['dependency-injection', 'simple-factory', 'flyweight'],
  scenarios: [
    'A class has a private constructor and a static method that always returns the same object, so the whole app shares one configuration reader.',
    'You must guarantee only one object ever talks to the printer spooler in this process, and every caller reaches it through a static accessor.',
  ],
  demoHint: 'Tap modules to ask for the logger. Then make the constructor public and watch duplicates appear.',
  Demo,
  code: {
    ts: `class Logger {
  private static instance?: Logger;
  private lines: string[] = [];

  private constructor() {}

  static getInstance(): Logger {
    if (!Logger.instance) Logger.instance = new Logger();
    return Logger.instance;
  }

  log(msg: string) { this.lines.push(msg); console.log(msg); }
}

const a = Logger.getInstance();
const b = Logger.getInstance();
a.log("Cart loaded");
console.log(a === b); // true

// In TypeScript a module export is often simpler:
// export const logger = new Logger();`,
    java: `public final class Logger {
    private Logger() {}

    // The JVM loads Holder on first use and does it thread safely.
    private static class Holder {
        static final Logger INSTANCE = new Logger();
    }

    public static Logger getInstance() {
        return Holder.INSTANCE;
    }

    public void log(String message) {
        System.err.println(message);
    }

    public static void main(String[] args) {
        Logger a = Logger.getInstance();
        Logger b = Logger.getInstance();
        a.log("Cart loaded");
        System.out.println(a == b); // true
    }
}`,
  },
};

export default content;
