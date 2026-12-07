import { Fragment, useState } from 'react';
import { Arrow, Btn, Choice, Controls, Log, Node, Row, Stage, Toggle, sleep, useLog, type Tone } from '../kit';
import type { PatternContent } from '../types';

const HANDLERS = [
  { name: 'Team lead', limit: 10000 },
  { name: 'Manager', limit: 50000 },
  { name: 'Director', limit: 200000 },
];
const rupees = (n: number) => '₹' + n.toLocaleString('en-IN');
const AMOUNTS = [4000, 25000, 120000, 500000].map((n) => ({ value: String(n), label: rupees(n) }));

function Demo() {
  const [amount, setAmount] = useState('25000');
  const [onLeave, setOnLeave] = useState(false);
  const [at, setAt] = useState(-1);
  const [done, setDone] = useState<'ok' | 'bad' | null>(null);
  const [busy, setBusy] = useState(false);
  const log = useLog();
  const chain = HANDLERS.filter((h) => !(onLeave && h.name === 'Manager'));

  const reset = () => {
    setAt(-1);
    setDone(null);
  };

  const submit = async () => {
    const amt = Number(amount);
    setBusy(true);
    setDone(null);
    log.push(`Asha submits a claim for ${rupees(amt)}`, 'idle');
    for (let i = 0; i < chain.length; i++) {
      setAt(i);
      await sleep(700);
      if (amt <= chain[i].limit) {
        log.push(`${chain[i].name} approved it.`, 'ok');
        setDone('ok');
        setBusy(false);
        return;
      }
      log.push(`${chain[i].name} can approve up to ${rupees(chain[i].limit)}. Passed on.`, 'warn');
    }
    setAt(chain.length);
    setDone('bad');
    setBusy(false);
    log.push('End of the chain. Nobody could approve it.', 'bad');
  };

  const tone = (i: number): Tone => {
    if (i < at) return 'warn';
    if (i === at) return done === 'ok' ? 'ok' : 'active';
    return 'idle';
  };

  return (
    <Stage>
      <Row wrap>
        <Node title="Asha" small>{rupees(Number(amount))} claim</Node>
        {chain.map((h, i) => (
          <Fragment key={h.name}>
            <Arrow label={i === 0 ? 'request' : 'next'} />
            <Node title={h.name} tone={tone(i)} pulse={i === at ? `${at}-${done}` : undefined}>
              {i === at && done === 'ok' ? 'Approved' : `Up to ${rupees(h.limit)}`}
            </Node>
          </Fragment>
        ))}
        <Arrow />
        <Node title="End of chain" tone={done === 'bad' ? 'bad' : 'idle'} small>
          {done === 'bad' ? 'Rejected' : 'Nobody left'}
        </Node>
      </Row>
      <Controls>
        <Choice label="Amount" value={amount} options={AMOUNTS} onChange={(v) => { if (!busy) { setAmount(v); reset(); } }} />
        <Toggle label="Manager on leave" on={onLeave} onChange={(v) => { if (!busy) { setOnLeave(v); reset(); } }} />
        <Btn primary onClick={submit} disabled={busy}>Submit claim</Btn>
        <Btn onClick={log.clear}>Clear log</Btn>
      </Controls>
      <Log lines={log.lines} />
    </Stage>
  );
}

const content: PatternContent = {
  aka: ['Chain of handlers', 'Middleware pipeline'],
  intent: 'Pass a request along a line of handlers until one of them deals with it.',
  problem: 'An expense claim can be approved by a team lead, a manager or a director, depending on the amount. If the claim form decides who to call, it needs to know every approver and their limits, and every change in the company rules means editing the form.',
  solution: 'Link the approvers into a chain. The sender hands the request to the first one only. Each handler either handles it or passes it to the next, so you can add, remove or reorder handlers without touching the sender.',
  analogy: 'Calling a bank helpline. The bot tries first, then a support agent, then a supervisor. You dial one number and the call moves up until someone can help.',
  useWhen: [
    'More than one object might handle a request and you do not know which one ahead of time',
    'You want to add, remove or reorder handlers while the app runs',
    'The sender should not depend on who finally handles the request',
  ],
  avoidWhen: [
    'There is only one handler. Just call it.',
    'Every request must be handled and a silent fall off the end would be a bug',
    'The chain grows so long that finding out who handled a request becomes hard to debug',
  ],
  inTheWild: [
    'Express and Koa middleware calling next()',
    'Java Servlet FilterChain',
    'Spring Security filter chain',
    'DOM events bubbling up from a button to its parents',
  ],
  related: ['intercepting-filter', 'decorator', 'command'],
  scenarios: [
    'A leave request is approved by a team lead for up to 2 days, by a manager for up to 10 days, and by HR beyond that. The employee only submits it once and should not know who will approve it.',
    'A support ticket goes to a bot first, then a junior agent, then a senior engineer. Each one either solves it or hands it to the next person in line.',
  ],
  demoHint: 'Pick an amount and submit. Watch the claim move along until someone can approve it, then send the manager on leave and try again.',
  Demo,
  code: {
    ts: `class Approver {
  private next?: Approver;

  constructor(private name: string, private limit: number) {}

  setNext(next: Approver): Approver {
    this.next = next;
    return next; // lets you chain the calls
  }

  handle(amount: number): string {
    if (amount <= this.limit) return this.name + " approved " + amount;
    if (this.next) return this.next.handle(amount);
    return "Nobody can approve " + amount;
  }
}

const lead = new Approver("Team lead", 10_000);
lead
  .setNext(new Approver("Manager", 50_000))
  .setNext(new Approver("Director", 200_000));

console.log(lead.handle(4_000));   // Team lead approved 4000
console.log(lead.handle(120_000)); // Director approved 120000
console.log(lead.handle(500_000)); // Nobody can approve 500000`,
    java: `class Approver {
    private final String name;
    private final int limit;
    private Approver next;

    Approver(String name, int limit) {
        this.name = name;
        this.limit = limit;
    }

    Approver setNext(Approver next) {
        this.next = next;
        return next;
    }

    String handle(int amount) {
        if (amount <= limit) return name + " approved " + amount;
        if (next != null) return next.handle(amount);
        return "Nobody can approve " + amount;
    }
}

public class Main {
    public static void main(String[] args) {
        Approver lead = new Approver("Team lead", 10_000);
        lead.setNext(new Approver("Manager", 50_000))
            .setNext(new Approver("Director", 200_000));

        System.out.println(lead.handle(4_000));   // Team lead approved 4000
        System.out.println(lead.handle(120_000)); // Director approved 120000
        System.out.println(lead.handle(500_000)); // Nobody can approve 500000
    }
}`,
  },
};

export default content;
