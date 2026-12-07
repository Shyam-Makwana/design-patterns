import { useEffect, useRef, useState } from 'react';
import { Arrow, Btn, Choice, Controls, Log, Node, Row, Stage, Toggle, sleep, useLog, type Tone } from '../kit';
import type { PatternContent } from '../types';

const MAX = 5;
const BASE = 1;
const MS_PER_SECOND = 250;

type Fails = '1' | '3' | 'all';
interface Attempt { n: number; ok: boolean; cap: number; wait: number }

function Demo() {
  const [fails, setFails] = useState<Fails>('3');
  const [jitter, setJitter] = useState(true);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [running, setRunning] = useState(false);
  const alive = useRef(true);
  const log = useLog();

  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);

  const run = async () => {
    setRunning(true);
    setAttempts([]);
    log.clear();
    const failCount = fails === 'all' ? Infinity : Number(fails);
    for (let n = 1; n <= MAX; n++) {
      const ok = n > failCount;
      const cap = BASE * 2 ** (n - 1);
      const last = ok || n === MAX;
      const wait = last ? 0 : jitter ? Math.round(Math.random() * cap * 10) / 10 : cap;
      setAttempts((a) => [...a, { n, ok, cap, wait }]);
      if (ok) {
        log.push(`Attempt ${n} succeeded.`, 'ok');
        break;
      }
      if (n === MAX) {
        log.push(`Attempt ${n} failed. Out of retries, so report the error.`, 'bad');
        break;
      }
      log.push(jitter ? `Attempt ${n} failed. Cap is ${cap}s, random wait is ${wait}s.` : `Attempt ${n} failed. Waiting ${wait}s.`, 'warn');
      await sleep(wait * MS_PER_SECOND + 150);
      if (!alive.current) return;
    }
    setRunning(false);
  };

  const tone = (a: Attempt): Tone => (a.ok ? 'ok' : a.n === MAX ? 'bad' : 'warn');

  return (
    <Stage>
      <Row>
        <Node title="Your app" tone={running ? 'active' : 'idle'} pulse={attempts.length} small>
          {running ? `Attempt ${attempts.length} of ${MAX}` : 'Ready'}
        </Node>
        <Arrow label="call" />
        <Node title="Weather API" tone={fails === 'all' ? 'bad' : 'warn'} small>
          {fails === 'all' ? 'Always fails' : `Fails the first ${fails}`}
        </Node>
      </Row>
      <Row wrap>
        {attempts.map((a) => (
          <Node key={a.n} title={`Try ${a.n}`} tone={tone(a)} pulse={a.n} small>
            {a.ok ? 'Worked' : a.wait ? `Wait ${a.wait}s${jitter ? ` (cap ${a.cap}s)` : ''}` : 'Gave up'}
          </Node>
        ))}
      </Row>
      <Controls>
        <Btn primary onClick={run} disabled={running}>Call the API</Btn>
        <Choice<Fails> label="Service fails" value={fails} onChange={setFails} options={[
          { value: '1', label: 'Once' },
          { value: '3', label: '3 times' },
          { value: 'all', label: 'Always' },
        ]} />
        <Toggle label="Add jitter" on={jitter} onChange={setJitter} />
      </Controls>
      <Log lines={log.lines} empty="Press the button. Each wait doubles: 1s, 2s, 4s, 8s (sped up here)." />
    </Stage>
  );
}

const content: PatternContent = {
  aka: ['Exponential backoff', 'Retry pattern'],
  intent: 'When a call fails for a passing reason, try again, and wait a little longer before each new try.',
  problem: 'Networks blip, servers restart and databases get busy for a second. If you fail at once, the user sees an error for something that would have worked a moment later. If you retry instantly in a tight loop, thousands of clients hammer a server that is already struggling.',
  solution: 'Retry only errors that are likely temporary, like timeouts or a 503. Wait before each retry and double the wait each time, up to a limit, then give up. Add jitter, a random part of the wait, so clients that failed together do not all come back at the same moment. The Azure Architecture Center describes this as the Retry pattern.',
  analogy: 'Calling a friend whose phone is busy. You try again after a minute, then after five, then after an hour, instead of redialling every second.',
  useWhen: [
    'Failures are usually short lived, like timeouts, 429 or 503 responses',
    'The operation is safe to repeat, or you send an idempotency key',
    'A short extra delay is better for the user than an instant error',
  ],
  avoidWhen: [
    'The error is permanent, like a 400 Bad Request or a wrong password',
    'The operation is not safe to repeat, such as charging a card without an idempotency key',
    'The service is clearly down for a long time. Pair retries with a circuit breaker instead.',
  ],
  inTheWild: ['AWS SDKs retry throttled calls with exponential backoff and jitter', 'Resilience4j Retry for Java', 'Polly for .NET', 'gRPC retry policies'],
  related: ['circuit-breaker', 'throttling', 'outbox'],
  scenarios: [
    'An upload to cloud storage sometimes times out. You want the app to quietly try again after 1, 2 and then 4 seconds before showing an error.',
    'After an outage, ten thousand phones reconnect at once. You add a random part to each phone\'s growing wait so they spread out.',
  ],
  demoHint: 'Pick how often the API fails and call it. Watch each wait double, then turn jitter on and off to see the random spread.',
  Demo,
  code: {
    ts: `const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function retry<T>(fn: () => Promise<T>, maxAttempts = 5, baseMs = 200, maxMs = 5000): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (attempt >= maxAttempts) throw err;
      const cap = Math.min(maxMs, baseMs * 2 ** (attempt - 1));
      await sleep(Math.random() * cap); // full jitter
    }
  }
}

const weather = await retry(async () => {
  const res = await fetch("/api/weather?city=Pune");
  if (res.status >= 500) throw new Error("Server busy: " + res.status);
  return res.json();
});
console.log(weather);`,
    java: `import java.util.concurrent.Callable;
import java.util.concurrent.ThreadLocalRandom;

class Retry {
    static <T> T withBackoff(Callable<T> action, int maxAttempts, long baseMs, long maxMs) throws Exception {
        for (int attempt = 1; ; attempt++) {
            try {
                return action.call();
            } catch (Exception e) {
                if (attempt >= maxAttempts) throw e;
                long cap = Math.min(maxMs, baseMs * (1L << (attempt - 1)));
                Thread.sleep(ThreadLocalRandom.current().nextLong(cap + 1)); // full jitter
            }
        }
    }
}

public class Main {
    static int calls = 0;

    public static void main(String[] args) throws Exception {
        String result = Retry.withBackoff(() -> {
            if (++calls < 3) throw new RuntimeException("Timeout on try " + calls);
            return "Sunny in Pune";
        }, 5, 100, 2000);
        System.out.println(result + " after " + calls + " tries");
    }
}`,
  },
};

export default content;
