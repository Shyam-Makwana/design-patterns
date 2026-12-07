import { useState } from 'react';
import { Arrow, Btn, Choice, Controls, Log, Node, Row, Stage, Toggle, useLog } from '../kit';
import type { PatternContent } from '../types';

type Sender = 'sms' | 'email' | 'fake';
const NAME: Record<Sender, string> = { sms: 'SmsSender', email: 'EmailSender', fake: 'FakeSender' };

function Demo() {
  const [injected, setInjected] = useState<Sender>('sms');
  const [hardcoded, setHardcoded] = useState(false);
  const [tick, setTick] = useState(0);
  const [sentReal, setSentReal] = useState(0);
  const log = useLog();

  const used: Sender = hardcoded ? 'sms' : injected;

  const run = (asTest: boolean) => {
    setTick((t) => t + 1);
    const who = asTest ? 'Unit test' : 'Customer Meera';
    if (used === 'fake') {
      log.push(`${who}: OrderService called FakeSender. It just recorded "Order placed". Fast and safe.`, 'ok');
      return;
    }
    if (asTest) {
      setSentReal((n) => n + 1);
      log.push(`Unit test sent a REAL ${used === 'sms' ? 'SMS' : 'email'} through ${NAME[used]}. ${hardcoded ? 'The test cannot swap it because the class creates it itself.' : 'Inject FakeSender for tests.'}`, 'bad');
      return;
    }
    log.push(`${who} placed an order. ${NAME[used]} sent the confirmation.`, 'ok');
  };

  return (
    <Stage>
      <Row>
        <Node title={hardcoded ? 'No injector' : 'Injector (composition root)'} tone={hardcoded ? 'idle' : 'active'} pulse={hardcoded ? undefined : injected} small>
          {hardcoded ? 'Nothing to configure' : `new OrderService(new ${NAME[injected]}())`}
        </Node>
        <Arrow label={hardcoded ? undefined : 'passes in'} />
        <Node title="OrderService" tone={hardcoded ? 'warn' : 'ok'} pulse={tick}>
          {hardcoded ? 'this.sender = new SmsSender() inside the class' : 'constructor(sender: Sender)'}
        </Node>
        <Arrow label="sender.send()" />
        <Node title={NAME[used]} tone={used === 'fake' ? 'ok' : 'active'} pulse={tick} small>
          {used === 'fake' ? 'Records messages in memory' : `Real messages sent by tests: ${sentReal}`}
        </Node>
      </Row>
      <Controls>
        <Choice label="Inject" value={injected} onChange={(v) => { setInjected(v); log.push(`Injector now wires ${NAME[v]} into OrderService. OrderService code is unchanged.`, 'idle'); }} options={[
          { value: 'sms', label: 'SMS' },
          { value: 'email', label: 'Email' },
          { value: 'fake', label: 'Fake (tests)' },
        ]} />
        <Toggle label="Hard code the dependency" on={hardcoded} onChange={setHardcoded} />
        <Btn primary onClick={() => run(false)}>Place order</Btn>
        <Btn onClick={() => run(true)}>Run unit test</Btn>
        <Btn onClick={log.clear}>Clear log</Btn>
      </Controls>
      <Log lines={log.lines} />
    </Stage>
  );
}

const content: PatternContent = {
  aka: ['DI', 'Inversion of Control (IoC)'],
  intent: 'Give an object the things it needs from outside, instead of letting it create or look them up itself.',
  problem: 'OrderService does this.sender = new SmsSender() in its constructor. Now every unit test sends a real SMS, and moving to email means editing OrderService. The class quietly hides what it depends on.',
  solution: 'OrderService asks for a Sender in its constructor and only uses the interface. One place at startup, called the composition root, or a DI container, decides which real class to create and passes it in. Tests pass a fake. The dependencies are plain to see in the constructor.',
  analogy: 'A cricket batter does not make their own bat. The kit manager hands one over before the match, and in the nets they can be handed a practice bat instead.',
  useWhen: [
    'You want to unit test a class with fakes or mocks',
    'The same class should work with different implementations, like SMS or email',
    'You want dependencies visible in the constructor instead of hidden in static calls',
  ],
  avoidWhen: [
    'A small script or a value object with no real collaborators',
    'A heavy container adds magic and startup cost the app does not need. Passing objects into constructors by hand is still DI.',
  ],
  inTheWild: ['Spring and Spring Boot constructor injection', 'Angular\'s injector and inject()', 'ASP.NET Core IServiceCollection', 'Google Guice, and Dagger or Hilt on Android'],
  related: ['singleton', 'strategy', 'repository'],
  scenarios: [
    'A ReportService receives its database client through its constructor, so tests can pass an in memory fake and production passes the real client.',
    'At startup, one main function creates the logger, the HTTP client and the cache, then passes them into the services that need them. No service calls new on its collaborators.',
  ],
  demoHint: 'Run the unit test with SMS injected, then inject the fake. Then hard code the dependency and see why tests suffer.',
  Demo,
  code: {
    ts: `interface Sender { send(to: string, text: string): void }

class SmsSender implements Sender {
  send(to: string, text: string) { console.log("SMS to " + to + ": " + text); }
}

class FakeSender implements Sender {
  sent: string[] = [];
  send(_to: string, text: string) { this.sent.push(text); }
}

class OrderService {
  constructor(private readonly sender: Sender) {} // injected

  place(phone: string) {
    this.sender.send(phone, "Order placed");
  }
}

// Composition root: the one place that picks real classes
const service = new OrderService(new SmsSender());
service.place("9800000010");

// In a test
const fake = new FakeSender();
new OrderService(fake).place("test");
console.log(fake.sent); // ["Order placed"]`,
    java: `import java.util.ArrayList;
import java.util.List;

interface Sender { void send(String to, String text); }

class SmsSender implements Sender {
    public void send(String to, String text) { System.out.println("SMS to " + to + ": " + text); }
}

class FakeSender implements Sender {
    final List<String> sent = new ArrayList<>();
    public void send(String to, String text) { sent.add(text); }
}

class OrderService {
    private final Sender sender;

    OrderService(Sender sender) { this.sender = sender; }

    void place(String phone) {
        sender.send(phone, "Order placed");
    }
}

public class Main {
    public static void main(String[] args) {
        new OrderService(new SmsSender()).place("9800000010");

        FakeSender fake = new FakeSender();
        new OrderService(fake).place("test");
        System.out.println(fake.sent); // [Order placed]
    }
}`,
  },
};

export default content;
