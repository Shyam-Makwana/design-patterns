import { useState } from 'react';
import { Arrow, Btn, Controls, Log, Node, Row, Stage, useLog, useTicker } from '../kit';
import type { PatternContent } from '../types';

type Event = { type: 'Opened' } | { type: 'Deposited'; amount: number } | { type: 'Withdrew'; amount: number };
const MAX_EVENTS = 12;

const apply = (balance: number, e: Event) =>
  e.type === 'Deposited' ? balance + e.amount : e.type === 'Withdrew' ? balance - e.amount : 0;

const label = (e: Event) => (e.type === 'Opened' ? 'Account opened' : `${e.type} ₹${e.amount}`);

function Demo() {
  const [events, setEvents] = useState<Event[]>([{ type: 'Opened' }, { type: 'Deposited', amount: 1000 }]);
  const [cursor, setCursor] = useState<number | null>(null);
  const [replaying, setReplaying] = useState(false);
  const log = useLog();

  const upTo = cursor ?? events.length - 1;
  const balance = events.slice(0, upTo + 1).reduce(apply, 0);
  const current = events.reduce(apply, 0);

  useTicker(replaying, 600, () => {
    const next = (cursor ?? -1) + 1;
    if (next >= events.length - 1) {
      setReplaying(false);
      setCursor(null);
      log.push(`Replay finished. Rebuilt balance: ₹${current}`, 'ok');
      return;
    }
    setCursor(next);
  });

  const append = (e: Event) => {
    if (e.type === 'Withdrew' && e.amount > current) {
      log.push(`Withdraw ₹${e.amount} rejected. Balance is only ₹${current}. Nothing is stored.`, 'bad');
      return;
    }
    setEvents([...events, e]);
    setCursor(null);
    log.push(`Appended event #${events.length + 1}: ${label(e)}`, 'active');
  };

  const travel = (i: number) => {
    setReplaying(false);
    setCursor(i === events.length - 1 ? null : i);
    const at = events.slice(0, i + 1).reduce(apply, 0);
    log.push(`Replayed events 1 to ${i + 1}. Balance at that point: ₹${at}`, 'warn');
  };

  const full = events.length >= MAX_EVENTS;

  return (
    <Stage>
      <Row wrap>
        {events.map((e, i) => (
          <button key={i} type="button" className="node-btn" aria-pressed={i <= upTo} onClick={() => travel(i)}>
            <Node title={`#${i + 1}`} tone={i === upTo ? 'active' : i < upTo ? 'ok' : 'idle'} pulse={i === upTo ? upTo : undefined} small>
              {label(e)}
            </Node>
          </button>
        ))}
      </Row>
      <Row>
        <Node title="Event store" small>{events.length} events, append only</Node>
        <Arrow label="replay" />
        <Node title="Priya's balance" tone={cursor === null ? 'ok' : 'warn'} pulse={upTo}>
          ₹{balance}{cursor !== null && ` (as of event #${upTo + 1})`}
        </Node>
      </Row>
      <Controls>
        <Btn primary onClick={() => append({ type: 'Deposited', amount: 500 })} disabled={full}>Deposit ₹500</Btn>
        <Btn onClick={() => append({ type: 'Withdrew', amount: 300 })} disabled={full}>Withdraw ₹300</Btn>
        <Btn onClick={() => { setCursor(0); setReplaying(true); }} disabled={replaying}>Replay from start</Btn>
        <Btn onClick={() => { setEvents(events.slice(0, 2)); setCursor(null); setReplaying(false); log.clear(); }}>Reset</Btn>
      </Controls>
      <Log lines={log.lines} empty="Add deposits and withdrawals, then tap any event to see the balance at that moment." />
    </Stage>
  );
}

const content: PatternContent = {
  intent: 'Store every change as an event in an append only log, and rebuild the current state by replaying those events.',
  problem: 'Your accounts table holds only the latest balance. When a customer asks why their balance dropped last Tuesday, you have no answer. Each update overwrote the past, so audits, debugging and new reports about history are guesswork.',
  solution: 'Never update the balance in place. Record facts like Deposited ₹500 and Withdrew ₹300 as events and only ever append them. To get the balance, start from zero and apply each event in order. You get a full audit trail for free, you can rebuild state at any past moment, and you can build new views later by replaying old events. Big streams use snapshots so replays stay fast. The Azure Architecture Center describes this as the Event Sourcing pattern.',
  analogy: 'A bank passbook. Every line is a deposit or withdrawal written in ink, never erased. The balance is just the sum of all the lines.',
  useWhen: [
    'You need a full, trustworthy history, as in banking, accounting or healthcare',
    'You want to answer "what did this look like at 3 pm last Friday?"',
    'New features will need views of past data you have not thought of yet',
  ],
  avoidWhen: [
    'Simple CRUD data where nobody cares about history',
    'Your team is new to it and the domain is small. Replays, versioning and snapshots add real complexity.',
    'Data must be truly deleted on request and you cannot design around that, for example with crypto shredding',
  ],
  inTheWild: ['EventStoreDB (now KurrentDB)', 'Axon Server and Axon Framework', 'Marten for .NET on Postgres', 'Git, which stores commits and rebuilds files from them'],
  related: ['cqrs', 'memento', 'command'],
  scenarios: [
    'A wallet app never stores the balance. It saves every top up and payment as an immutable record and adds them up to show the balance at any date.',
    'An auditor asks what a customer\'s cart looked like before a bug. You replay the stored ItemAdded and ItemRemoved records up to that time to rebuild it exactly.',
  ],
  demoHint: 'Add deposits and withdrawals, then tap any event to rebuild the balance at that moment, or replay from the start.',
  Demo,
  code: {
    ts: `type AccountEvent =
  | { type: "Opened" }
  | { type: "Deposited"; amount: number }
  | { type: "Withdrew"; amount: number };

class Account {
  private events: AccountEvent[] = [{ type: "Opened" }];

  get balance() {
    return Account.replay(this.events);
  }

  static replay(events: AccountEvent[]) {
    return events.reduce((bal, e) =>
      e.type === "Deposited" ? bal + e.amount : e.type === "Withdrew" ? bal - e.amount : bal, 0);
  }

  deposit(amount: number) {
    this.events.push({ type: "Deposited", amount });
  }

  withdraw(amount: number) {
    if (amount > this.balance) throw new Error("Insufficient funds");
    this.events.push({ type: "Withdrew", amount });
  }

  history() {
    return [...this.events];
  }
}

const priya = new Account();
priya.deposit(1000);
priya.withdraw(300);
console.log(priya.balance); // 700
console.log(Account.replay(priya.history().slice(0, 2))); // 1000, before the withdrawal`,
    java: `import java.util.ArrayList;
import java.util.List;

sealed interface AccountEvent permits Deposited, Withdrew {}
record Deposited(int amount) implements AccountEvent {}
record Withdrew(int amount) implements AccountEvent {}

class Account {
    private final List<AccountEvent> events = new ArrayList<>();

    static int replay(List<AccountEvent> events) {
        int balance = 0;
        for (AccountEvent e : events) {
            balance += switch (e) {
                case Deposited d -> d.amount();
                case Withdrew w -> -w.amount();
            };
        }
        return balance;
    }

    int balance() { return replay(events); }
    void deposit(int amount) { events.add(new Deposited(amount)); }

    void withdraw(int amount) {
        if (amount > balance()) throw new IllegalStateException("Insufficient funds");
        events.add(new Withdrew(amount));
    }

    List<AccountEvent> history() { return List.copyOf(events); }
}

public class Main {
    public static void main(String[] args) {
        Account priya = new Account();
        priya.deposit(1000);
        priya.withdraw(300);
        System.out.println(priya.balance());
        System.out.println(Account.replay(priya.history().subList(0, 1)));
    }
}`,
  },
};

export default content;
