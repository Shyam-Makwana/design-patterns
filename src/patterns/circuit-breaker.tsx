import { useState } from 'react';
import { Arrow, Btn, Controls, Log, Node, Row, Stage, Toggle, useLog, useTicker, type Tone } from '../kit';
import type { PatternContent } from '../types';

type BreakerState = 'closed' | 'open' | 'half-open';
const LIMIT = 3;
const COOLDOWN = 5;

const TONE: Record<BreakerState, Tone> = { closed: 'ok', open: 'bad', 'half-open': 'warn' };

function Demo() {
  const [healthy, setHealthy] = useState(true);
  const [state, setState] = useState<BreakerState>('closed');
  const [fails, setFails] = useState(0);
  const [wait, setWait] = useState(0);
  const [tick, setTick] = useState(0);
  const log = useLog();

  useTicker(state === 'open', 1000, () => {
    setWait((w) => {
      if (w <= 1) {
        setState('half-open');
        log.push('Cool down over. Next call is a trial run.', 'warn');
        return 0;
      }
      return w - 1;
    });
  });

  const call = () => {
    setTick((t) => t + 1);
    if (state === 'open') {
      log.push(`Blocked instantly. Breaker is open for ${wait}s more.`, 'bad');
      return;
    }
    if (healthy) {
      if (state === 'half-open') log.push('Trial call worked. Breaker closes again.', 'ok');
      else log.push('Call succeeded.', 'ok');
      setState('closed');
      setFails(0);
      return;
    }
    const n = state === 'half-open' ? LIMIT : fails + 1;
    setFails(n);
    if (n >= LIMIT) {
      setState('open');
      setWait(COOLDOWN);
      log.push(`Failure ${n} of ${LIMIT}. Breaker opens for ${COOLDOWN}s.`, 'bad');
    } else {
      log.push(`Call failed (${n} of ${LIMIT}).`, 'warn');
    }
  };

  return (
    <Stage>
      <Row>
        <Node title="Your app" pulse={tick} small>Calls the service</Node>
        <Arrow label="request" />
        <Node title="Breaker" tone={TONE[state]} pulse={state}>
          {state === 'closed' && `Closed, ${fails} of ${LIMIT} failures`}
          {state === 'open' && `Open, retry in ${wait}s`}
          {state === 'half-open' && 'Half open, one trial call'}
        </Node>
        <Arrow />
        <Node title="Payment service" tone={healthy ? 'ok' : 'bad'} small>{healthy ? 'Working' : 'Down'}</Node>
      </Row>
      <Controls>
        <Btn primary onClick={call}>Send a request</Btn>
        <Toggle label="Service is down" on={!healthy} onChange={(v) => setHealthy(!v)} />
        <Btn onClick={log.clear}>Clear log</Btn>
      </Controls>
      <Log lines={log.lines} />
    </Stage>
  );
}

const content: PatternContent = {
  intent: 'Stop calling a service that keeps failing, give it time to recover, then test it carefully.',
  problem: 'A payment service goes down. Every checkout still waits 30 seconds for a timeout, threads pile up, and soon your whole app is slow, not just payments.',
  solution: 'Wrap calls in a breaker that counts failures. After too many it opens and rejects calls instantly. After a cool down it lets one trial call through and closes again only if that call works.',
  analogy: 'The breaker in your home fuse box. A short circuit trips it so the rest of the house stays safe, and you flip it back once the fault is fixed.',
  useWhen: [
    'You call a remote service that can be slow or down',
    'Failing fast is better than waiting on timeouts',
    'You can show a fallback, like cached data or a friendly message',
  ],
  avoidWhen: [
    'Calls are local and cheap, like reading memory',
    'Every single call must be attempted, such as writing to an audit log',
  ],
  inTheWild: ['Resilience4j for Java', 'Polly for .NET', 'opossum for Node.js', 'Envoy and Istio outlier detection'],
  related: ['retry-backoff', 'throttling', 'proxy'],
  scenarios: [
    'Your recommendations API keeps timing out. You want pages to skip it for a while instead of hanging, then try it again later.',
    'After five failed calls to a shipping partner, the app should stop calling it for a minute and show cached delivery dates.',
  ],
  demoHint: 'Turn the service off and send requests. Watch the breaker open, wait out the cool down, then turn the service back on.',
  Demo,
  code: {
    ts: `type State = "closed" | "open" | "half-open";

class CircuitBreaker {
  private state: State = "closed";
  private failures = 0;
  private openedAt = 0;

  constructor(private limit = 3, private coolDownMs = 5000) {}

  async call<T>(fn: () => Promise<T>): Promise<T> {
    if (this.state === "open") {
      if (Date.now() - this.openedAt < this.coolDownMs) throw new Error("Circuit open");
      this.state = "half-open"; // allow one trial call
    }
    try {
      const result = await fn();
      this.state = "closed";
      this.failures = 0;
      return result;
    } catch (err) {
      this.failures++;
      if (this.state === "half-open" || this.failures >= this.limit) {
        this.state = "open";
        this.openedAt = Date.now();
      }
      throw err;
    }
  }
}

const breaker = new CircuitBreaker();
await breaker.call(() => fetch("/api/pay").then((r) => r.json()));`,
    java: `import java.util.function.Supplier;

class CircuitBreaker {
    enum State { CLOSED, OPEN, HALF_OPEN }

    private State state = State.CLOSED;
    private int failures = 0;
    private long openedAt = 0;
    private final int limit;
    private final long coolDownMs;

    CircuitBreaker(int limit, long coolDownMs) {
        this.limit = limit;
        this.coolDownMs = coolDownMs;
    }

    synchronized <T> T call(Supplier<T> action) {
        if (state == State.OPEN) {
            if (System.currentTimeMillis() - openedAt < coolDownMs) {
                throw new IllegalStateException("Circuit open");
            }
            state = State.HALF_OPEN;
        }
        try {
            T result = action.get();
            state = State.CLOSED;
            failures = 0;
            return result;
        } catch (RuntimeException e) {
            failures++;
            if (state == State.HALF_OPEN || failures >= limit) {
                state = State.OPEN;
                openedAt = System.currentTimeMillis();
            }
            throw e;
        }
    }
}`,
  },
};

export default content;
