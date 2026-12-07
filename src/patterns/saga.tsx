import { Fragment, useEffect, useRef, useState } from 'react';
import { Arrow, Btn, Choice, Controls, Log, Node, Row, Stage, sleep, useLog, type Tone } from '../kit';
import type { PatternContent } from '../types';

type Step = 'flight' | 'hotel' | 'payment';
type Status = 'waiting' | 'running' | 'done' | 'failed' | 'undoing' | 'undone';
type FailAt = 'none' | Step;

const STEPS: { id: Step; title: string; doing: string; undo: string }[] = [
  { id: 'flight', title: 'Flight', doing: 'Book Delhi to Goa flight', undo: 'Cancel the flight' },
  { id: 'hotel', title: 'Hotel', doing: 'Reserve beach hotel', undo: 'Release the hotel room' },
  { id: 'payment', title: 'Payment', doing: 'Charge ₹42,000', undo: 'Refund the payment' },
];

const TONE: Record<Status, Tone> = { waiting: 'idle', running: 'active', done: 'ok', failed: 'bad', undoing: 'warn', undone: 'warn' };
const START: Record<Step, Status> = { flight: 'waiting', hotel: 'waiting', payment: 'waiting' };

function Demo() {
  const [failAt, setFailAt] = useState<FailAt>('payment');
  const [status, setStatus] = useState<Record<Step, Status>>(START);
  const [running, setRunning] = useState(false);
  const alive = useRef(true);
  const log = useLog();

  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);

  const set = (id: Step, s: Status) => setStatus((st) => ({ ...st, [id]: s }));

  const run = async () => {
    setRunning(true);
    setStatus(START);
    log.clear();
    const done: typeof STEPS = [];
    for (const step of STEPS) {
      set(step.id, 'running');
      await sleep(600);
      if (!alive.current) return;
      if (failAt === step.id) {
        set(step.id, 'failed');
        log.push(`${step.doing}: failed. Compensating finished steps in reverse.`, 'bad');
        for (const prev of [...done].reverse()) {
          set(prev.id, 'undoing');
          await sleep(600);
          if (!alive.current) return;
          set(prev.id, 'undone');
          log.push(`Compensate: ${prev.undo}`, 'warn');
        }
        log.push('Saga ended. Nothing is half booked.', 'warn');
        setRunning(false);
        return;
      }
      set(step.id, 'done');
      done.push(step);
      log.push(`${step.doing}: done (local transaction committed)`, 'ok');
    }
    log.push('Saga complete. Trip is booked.', 'ok');
    setRunning(false);
  };

  const body = (s: Status, step: (typeof STEPS)[number]) =>
    ({ waiting: 'Waiting', running: step.doing, done: 'Booked', failed: 'Failed', undoing: step.undo, undone: 'Undone' })[s];

  return (
    <Stage>
      <Row>
        <Node title="Trip orchestrator" tone={running ? 'active' : 'idle'} small>{running ? 'Running saga' : 'Idle'}</Node>
        {STEPS.map((step) => (
          <Fragment key={step.id}>
            <Arrow />
            <Node title={step.title} tone={TONE[status[step.id]]} pulse={status[step.id]}>{body(status[step.id], step)}</Node>
          </Fragment>
        ))}
      </Row>
      <Controls>
        <Btn primary onClick={run} disabled={running}>Book the trip</Btn>
        <Choice<FailAt> label="Make this fail" value={failAt} onChange={setFailAt} options={[
          { value: 'none', label: 'Nothing' },
          { value: 'hotel', label: 'Hotel' },
          { value: 'payment', label: 'Payment' },
        ]} />
      </Controls>
      <Log lines={log.lines} empty="Book the trip. When a step fails, finished steps are undone in reverse order." />
    </Stage>
  );
}

const content: PatternContent = {
  intent: 'Run a business transaction that spans several services as a chain of local steps, and undo the finished steps with compensating actions if a later step fails.',
  problem: 'Booking a trip touches the flight, hotel and payment services, each with its own database. There is no single database transaction across them, and a two phase commit locks things for too long or is not supported at all. If payment fails after the flight is booked, the customer is stuck with a flight they did not pay for.',
  solution: 'Split the work into steps, each a local transaction in one service. For every step, write a compensating action that semantically undoes it, like cancel flight or refund payment. If any step fails, run the compensations for the steps that already finished, in reverse order. An orchestrator can drive the steps, or services can react to each other\'s events (choreography). See microservices.io and the Azure Architecture Center Saga pattern.',
  analogy: 'Planning a wedding. You book the hall, then the caterer, then the band. If the band cancels and the date has to move, you call the caterer and then the hall to cancel, one by one.',
  useWhen: [
    'One business action spans several services, each with its own database',
    'Each step can be undone by a clear compensating action',
    'Eventual consistency is acceptable while the saga runs',
  ],
  avoidWhen: [
    'Everything lives in one database. Just use a normal transaction.',
    'Some steps cannot be undone at all, like sending a physical parcel, and you cannot reorder them to the end',
  ],
  inTheWild: ['Temporal workflows with compensation', 'AWS Step Functions saga examples', 'Axon Framework saga support', 'Eventuate Tram Sagas'],
  related: ['outbox', 'command', 'event-sourcing'],
  scenarios: [
    'An order service reserves stock, then charges the card. If the charge fails, it releases the stock it reserved, because the two services have separate databases.',
    'A loan app books a credit check, then opens an account, then transfers money. If the transfer fails, it closes the account and voids the credit check in reverse order.',
  ],
  demoHint: 'Pick a step to fail and book the trip. Watch the finished steps get compensated in reverse order.',
  Demo,
  code: {
    ts: `interface SagaStep {
  name: string;
  run: () => Promise<void>;
  compensate: () => Promise<void>;
}

async function runSaga(steps: SagaStep[]) {
  const done: SagaStep[] = [];
  for (const step of steps) {
    try {
      await step.run();
      done.push(step);
    } catch (err) {
      console.log(step.name + " failed, compensating");
      for (const s of done.reverse()) await s.compensate();
      throw err;
    }
  }
}

const step = (name: string, fail = false): SagaStep => ({
  name,
  run: async () => {
    if (fail) throw new Error(name + " declined");
    console.log("Done: " + name);
  },
  compensate: async () => console.log("Undo: " + name),
});

await runSaga([step("Book flight"), step("Reserve hotel"), step("Charge card", true)])
  .catch((e) => console.log("Trip not booked:", e.message));`,
    java: `import java.util.ArrayDeque;
import java.util.Deque;
import java.util.List;

record SagaStep(String name, Runnable action, Runnable compensation) {}

class Saga {
    static void run(List<SagaStep> steps) {
        Deque<SagaStep> done = new ArrayDeque<>();
        for (SagaStep step : steps) {
            try {
                step.action().run();
                done.push(step);
            } catch (RuntimeException e) {
                System.out.println(step.name() + " failed, compensating");
                while (!done.isEmpty()) done.pop().compensation().run(); // reverse order
                throw e;
            }
        }
    }
}

public class Main {
    static SagaStep step(String name, boolean fail) {
        return new SagaStep(name,
            () -> { if (fail) throw new RuntimeException(name + " declined"); System.out.println("Done: " + name); },
            () -> System.out.println("Undo: " + name));
    }

    public static void main(String[] args) {
        try {
            Saga.run(List.of(step("Book flight", false), step("Reserve hotel", false), step("Charge card", true)));
        } catch (RuntimeException e) {
            System.out.println("Trip not booked: " + e.getMessage());
        }
    }
}`,
  },
};

export default content;
