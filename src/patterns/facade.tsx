import { useState } from 'react';
import { Arrow, Btn, Choice, Controls, Log, Node, Row, Stage, Toggle, sleep, useLog } from '../kit';
import type { PatternContent } from '../types';

type Phone = 'iphone' | 'oneplus';

const STEPS = [
  { id: 'diagnose', title: 'Diagnosis desk', call: 'diagnose(phone)' },
  { id: 'parts', title: 'Parts store', call: 'orderPart("screen")' },
  { id: 'tech', title: 'Technician', call: 'repair(phone)' },
  { id: 'qc', title: 'Quality check', call: 'test(phone)' },
];

function Demo() {
  const [phone, setPhone] = useState<Phone>('iphone');
  const [facade, setFacade] = useState(true);
  const [done, setDone] = useState(0);
  const [busy, setBusy] = useState(false);
  const [tick, setTick] = useState(0);
  const log = useLog();
  const name = phone === 'iphone' ? 'iPhone 15' : 'OnePlus 12';
  const tech = phone === 'iphone' ? 'iPhone specialist' : 'Android specialist';

  const reset = (p: Phone) => {
    setPhone(p);
    setDone(0);
  };

  const runStep = (i: number) => {
    if (done === STEPS.length) {
      log.push(`${name} is already fixed. Pick a phone to start again.`, 'idle');
      return;
    }
    if (i !== done) {
      log.push(`You called ${STEPS[i].call} too early. Call ${STEPS[done].title} first.`, 'bad');
      return;
    }
    setDone(i + 1);
    setTick((t) => t + 1);
    log.push(`You called ${STEPS[i].title}.${STEPS[i].call}`, i === STEPS.length - 1 ? 'ok' : 'idle');
    if (i === STEPS.length - 1) log.push(`${name} is working again. You did all the work yourself.`, 'ok');
  };

  const counter = async () => {
    setBusy(true);
    setDone(0);
    log.push(`RepairShop.repair(${name}) called once`, 'active');
    for (let i = 0; i < STEPS.length; i++) {
      await sleep(450);
      setDone(i + 1);
      setTick((t) => t + 1);
      log.push(`Shop calls ${STEPS[i].title}.${STEPS[i].call}`, 'idle');
    }
    log.push(`${name} is working again. You made one call.`, 'ok');
    setBusy(false);
  };

  return (
    <Stage>
      <Row>
        <Node title="You" small>{name}, {done === STEPS.length ? 'working' : 'cracked screen'}</Node>
        <Arrow label={facade ? 'one call' : 'four calls'} />
        {facade && (
          <>
            <Node title="RepairShop counter" tone={busy ? 'active' : 'idle'} pulse={busy ? tick : undefined} small>repair(phone)</Node>
            <Arrow />
          </>
        )}
      </Row>
      <Row wrap>
        {STEPS.map((s, i) => (
          <Node key={s.id} title={i === 2 ? `${s.title} (${tech})` : s.title} tone={i < done ? 'ok' : 'idle'} pulse={i === done - 1 ? tick : undefined} small>
            {s.call}
          </Node>
        ))}
      </Row>
      <Controls>
        <Choice label="Phone" value={phone} options={[{ value: 'iphone', label: 'iPhone' }, { value: 'oneplus', label: 'OnePlus' }]} onChange={reset} />
        <Toggle label="Use the shop counter" on={facade} onChange={(v) => { setFacade(v); setDone(0); }} />
      </Controls>
      <Controls>
        {facade ? (
          <Btn primary onClick={counter} disabled={busy}>Repair my phone</Btn>
        ) : (
          STEPS.map((s, i) => <Btn key={s.id} onClick={() => runStep(i)}>{s.title}</Btn>)
        )}
        <Btn onClick={log.clear}>Clear log</Btn>
      </Controls>
      <Log lines={log.lines} />
    </Stage>
  );
}

const content: PatternContent = {
  intent: 'Give one simple entry point to a group of classes that are complicated to use together.',
  problem: 'Fixing a phone means calling a diagnosis desk, a parts store, the right technician and a quality check, in the right order. If every caller does this itself, each one must know all four classes and their order, and a change to any step breaks them all.',
  solution: 'Add a RepairShop class with one method, repair(phone). It knows which subsystems to call and in what order. Callers talk only to the shop, while the subsystems stay available for anyone who truly needs fine control.',
  analogy: 'The counter at a phone repair shop. You hand over your phone and get it back fixed. You never walk into the back room to find a technician or order a screen yourself.',
  useWhen: [
    'A subsystem has many classes and most callers need only a common task from it',
    'You want to cut how many classes your code depends on',
    'You are layering a system and want one clear door into each layer',
  ],
  avoidWhen: [
    'The subsystem is already simple. The facade just adds a pointless hop.',
    'The facade keeps growing until it becomes a god object that does everything',
  ],
  inTheWild: ['jQuery, which wrapped messy browser DOM and AJAX APIs behind $()', 'SLF4J LoggerFactory, a simple front over a logging setup', 'Spring JdbcTemplate, hiding connections, statements and result sets', 'AWS SDK high level helpers like the S3 Transfer Manager'],
  related: ['adapter', 'mediator', 'proxy', 'singleton'],
  scenarios: [
    'Placing an order needs inventory, payment, invoice and shipping services called in sequence. Controllers should call a single placeOrder() method instead of all four.',
    'A video library needs a decoder, an audio mixer, a buffer and a codec picker just to convert a file. You add one convert(file, format) method so app code never touches those classes.',
  ],
  demoHint: 'Repair a phone through the counter, then turn the counter off and try doing the four steps yourself.',
  Demo,
  code: {
    ts: `class DiagnosisDesk {
  diagnose(phone: string) { console.log("Checking", phone); return "screen"; }
}
class PartsStore {
  order(part: string) { console.log("Ordering", part); }
}
class Technician {
  constructor(private skill: string) {}
  repair(phone: string) { console.log(this.skill, "fixes", phone); }
}
class QualityCheck {
  test(phone: string) { console.log(phone, "passed"); return true; }
}

class RepairShop {
  private desk = new DiagnosisDesk();
  private store = new PartsStore();
  private iphoneTech = new Technician("iPhone specialist");
  private androidTech = new Technician("Android specialist");
  private qc = new QualityCheck();

  repair(phone: string) {
    const part = this.desk.diagnose(phone);
    this.store.order(part);
    const tech = phone.startsWith("iPhone") ? this.iphoneTech : this.androidTech;
    tech.repair(phone);
    return this.qc.test(phone);
  }
}

const shop = new RepairShop();
shop.repair("iPhone 15");
shop.repair("OnePlus 12");`,
    java: `abstract class Gadget {
    private final String name;
    private String status = "Not Working";
    Gadget(String name) { this.name = name; }
    String name() { return name; }
    String status() { return status; }
    void setStatus(String s) { status = s; }
}

class IphoneMobile extends Gadget  { IphoneMobile(String n)  { super(n); } }
class AndroidMobile extends Gadget { AndroidMobile(String n) { super(n); } }

interface Repairer { void repair(Gadget g); }

class IphoneRepairer implements Repairer {
    public void repair(Gadget g) { System.out.println("iPhone expert fixing " + g.name()); g.setStatus("Working"); }
}

class AndroidRepairer implements Repairer {
    public void repair(Gadget g) { System.out.println("Android expert fixing " + g.name()); g.setStatus("Working"); }
}

class RepairShop {
    private final Repairer iphone = new IphoneRepairer();
    private final Repairer android = new AndroidRepairer();

    void repair(Gadget g) {
        System.out.println("Diagnosing " + g.name());
        (g instanceof IphoneMobile ? iphone : android).repair(g);
        System.out.println(g.name() + " is " + g.status());
    }
}

public class Main {
    public static void main(String[] args) {
        RepairShop shop = new RepairShop();
        shop.repair(new IphoneMobile("iPhone 15"));
        shop.repair(new AndroidMobile("OnePlus 12"));
    }
}`,
  },
};

export default content;
