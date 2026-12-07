import { useState } from 'react';
import { Arrow, Btn, Choice, Controls, Log, Node, Row, Stage, useLog, useTicker } from '../kit';
import type { PatternContent } from '../types';

const CAPACITY = 5;
type Rate = '1000' | '2500';

function Demo() {
  const [tokens, setTokens] = useState(CAPACITY);
  const [rate, setRate] = useState<Rate>('1000');
  const [accepted, setAccepted] = useState(0);
  const [rejected, setRejected] = useState(0);
  const [tick, setTick] = useState(0);
  const [refills, setRefills] = useState(0);
  const log = useLog();

  useTicker(tokens < CAPACITY, Number(rate), () => {
    setTokens((t) => Math.min(CAPACITY, t + 1));
    setRefills((r) => r + 1);
  });

  const send = (count: number) => {
    let left = tokens;
    let ok = 0;
    for (let i = 0; i < count; i++) {
      if (left > 0) {
        left--;
        ok++;
      }
    }
    const no = count - ok;
    setTokens(left);
    setAccepted((a) => a + ok);
    setRejected((r) => r + no);
    setTick((t) => t + 1);
    if (ok) log.push(`${ok} request${ok > 1 ? 's' : ''} let through. ${left} token${left === 1 ? '' : 's'} left.`, 'ok');
    if (no) log.push(`${no} rejected with 429 Too Many Requests. Bucket is empty.`, 'bad');
  };

  const dots = '●'.repeat(tokens) + '○'.repeat(CAPACITY - tokens);

  return (
    <Stage>
      <Row>
        <Node title="Clients" pulse={tick} small>Sending requests</Node>
        <Arrow label="request" />
        <Node title="Token bucket" tone={tokens === 0 ? 'bad' : tokens < 2 ? 'warn' : 'ok'} pulse={refills}>
          <div aria-hidden="true">{dots}</div>
          <div>{tokens} of {CAPACITY} tokens, +1 every {Number(rate) / 1000}s</div>
        </Node>
        <Arrow label="if a token" />
        <Node title="Order API" tone="ok" pulse={accepted} small>{accepted} served</Node>
      </Row>
      <Row>
        <Node title="Rejected" tone={rejected ? 'bad' : 'idle'} pulse={rejected} small>{rejected} got 429</Node>
      </Row>
      <Controls>
        <Btn primary onClick={() => send(1)}>Send 1 request</Btn>
        <Btn onClick={() => send(4)}>Burst of 4</Btn>
        <Choice<Rate> label="Refill" value={rate} onChange={setRate} options={[
          { value: '1000', label: '1 per second' },
          { value: '2500', label: '1 per 2.5s' },
        ]} />
        <Btn onClick={log.clear}>Clear log</Btn>
      </Controls>
      <Log lines={log.lines} empty="Send a burst to drain the bucket, then watch tokens drip back in." />
    </Stage>
  );
}

const content: PatternContent = {
  aka: ['Throttling', 'Token bucket'],
  intent: 'Cap how many requests a client may make in a period of time, and turn away or delay the rest.',
  problem: 'One buggy script or one greedy customer sends thousands of requests a second. Your API slows down for everyone, your database bill shoots up, and good users get timeouts because of one bad user.',
  solution: 'Give each client a bucket of tokens that refills at a steady rate. Each request takes one token. If the bucket is empty, reply with 429 Too Many Requests and a Retry-After header. Short bursts are fine up to the bucket size, but the long run average can never beat the refill rate. The Azure Architecture Center covers this as the Throttling and Rate Limiting patterns.',
  analogy: 'A metro station turnstile that lets a few people through quickly, then only one every few seconds once the crowd builds up.',
  useWhen: [
    'Your API is shared by many clients and one should not starve the rest',
    'You call a paid or limited third party API and must stay under its quota',
    'You want to allow short bursts but control the average rate',
  ],
  avoidWhen: [
    'Traffic is internal, low and trusted, and the limit would only add latency',
    'Dropping requests is never acceptable. Queue the work instead.',
  ],
  inTheWild: ['GitHub REST API limits with X-RateLimit headers', 'AWS API Gateway throttling uses a token bucket', 'NGINX limit_req', 'Redis based limiters like redis-cell'],
  related: ['retry-backoff', 'circuit-breaker', 'proxy'],
  scenarios: [
    'Your public API must let each API key make at most 100 calls a minute, with small bursts allowed, and answer 429 when they go over.',
    'A login endpoint should stop one IP address from trying thousands of passwords a minute.',
  ],
  demoHint: 'Fire a burst to empty the bucket and see requests get a 429, then wait as tokens refill one by one.',
  Demo,
  code: {
    ts: `class TokenBucket {
  private tokens: number;
  private last = Date.now();

  constructor(private capacity: number, private refillPerSecond: number) {
    this.tokens = capacity;
  }

  tryTake(): boolean {
    const now = Date.now();
    const refill = ((now - this.last) / 1000) * this.refillPerSecond;
    this.tokens = Math.min(this.capacity, this.tokens + refill);
    this.last = now;
    if (this.tokens < 1) return false;
    this.tokens -= 1;
    return true;
  }
}

const buckets = new Map<string, TokenBucket>();

function handle(apiKey: string): number {
  if (!buckets.has(apiKey)) buckets.set(apiKey, new TokenBucket(5, 1));
  return buckets.get(apiKey)!.tryTake() ? 200 : 429;
}

for (let i = 0; i < 7; i++) console.log(handle("ananya-key")); // five 200s, then 429s`,
    java: `class TokenBucket {
    private final int capacity;
    private final double refillPerSecond;
    private double tokens;
    private long last = System.nanoTime();

    TokenBucket(int capacity, double refillPerSecond) {
        this.capacity = capacity;
        this.refillPerSecond = refillPerSecond;
        this.tokens = capacity;
    }

    synchronized boolean tryTake() {
        long now = System.nanoTime();
        tokens = Math.min(capacity, tokens + (now - last) / 1e9 * refillPerSecond);
        last = now;
        if (tokens < 1) return false;
        tokens -= 1;
        return true;
    }
}

public class Main {
    public static void main(String[] args) {
        TokenBucket bucket = new TokenBucket(5, 1);
        for (int i = 1; i <= 7; i++) {
            System.out.println("Request " + i + ": " + (bucket.tryTake() ? 200 : 429));
        }
    }
}`,
  },
};

export default content;
