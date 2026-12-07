import { useState } from 'react';
import { Arrow, Btn, Controls, Log, Node, Row, Stage, useLog } from '../kit';
import type { PatternContent } from '../types';

type Topic = 'orders' | 'payments';
const TOPICS: Topic[] = ['orders', 'payments'];
const SERVICES = ['Email', 'Inventory', 'Analytics', 'Fraud check'];
const PUBLISHER: Record<Topic, string> = { orders: 'Order service', payments: 'Payment service' };
const MESSAGE: Record<Topic, string> = { orders: 'OrderPlaced #', payments: 'PaymentCaptured #' };

function Demo() {
  const [subs, setSubs] = useState<Record<Topic, string[]>>({ orders: ['Email', 'Inventory'], payments: ['Email', 'Fraud check'] });
  const [last, setLast] = useState<{ topic: Topic; n: number } | null>(null);
  const [n, setN] = useState(0);
  const log = useLog();

  const toggle = (topic: Topic, name: string) => {
    const on = subs[topic].includes(name);
    setSubs({ ...subs, [topic]: on ? subs[topic].filter((s) => s !== name) : [...subs[topic], name] });
    log.push(on ? `${name} unsubscribed from "${topic}"` : `${name} subscribed to "${topic}"`, 'idle');
  };

  const publish = (topic: Topic) => {
    const id = n + 1;
    setN(id);
    setLast({ topic, n: id });
    log.push(`${PUBLISHER[topic]} published ${MESSAGE[topic]}${id} to "${topic}". It does not know who listens.`, 'active');
    if (subs[topic].length === 0) log.push(`Broker: no subscribers on "${topic}", message dropped`, 'warn');
    subs[topic].forEach((s) => log.push(`Broker delivered ${MESSAGE[topic]}${id} to ${s}`, 'ok'));
  };

  const hit = (topic: Topic) => (last?.topic === topic ? last.n : undefined);

  return (
    <Stage>
      <Row>
        <Node title={PUBLISHER.orders} pulse={hit('orders')} small>Publisher</Node>
        <Node title={PUBLISHER.payments} pulse={hit('payments')} small>Publisher</Node>
        <Arrow label="publish to a topic" />
        <Node title="Message broker" tone="active" pulse={last?.n}>Routes by topic</Node>
      </Row>
      {TOPICS.map((topic) => (
        <Row wrap key={topic}>
          <Node title={`Topic: ${topic}`} tone={last?.topic === topic ? 'active' : 'idle'} pulse={hit(topic)} small>
            {subs[topic].length} subscriber{subs[topic].length === 1 ? '' : 's'}
          </Node>
          <Arrow />
          {SERVICES.map((s) => {
            const on = subs[topic].includes(s);
            return (
              <button key={s} type="button" className="node-btn" aria-pressed={on} onClick={() => toggle(topic, s)}>
                <Node title={s} tone={on ? 'ok' : 'idle'} pulse={on ? hit(topic) : undefined} small>{on ? 'Subscribed' : 'Not subscribed'}</Node>
              </button>
            );
          })}
        </Row>
      ))}
      <Controls>
        <Btn primary onClick={() => publish('orders')}>Place an order</Btn>
        <Btn primary onClick={() => publish('payments')}>Capture a payment</Btn>
        <Btn onClick={log.clear}>Clear log</Btn>
      </Controls>
      <Log lines={log.lines} />
    </Stage>
  );
}

const content: PatternContent = {
  aka: ['Pub/Sub', 'Publisher Subscriber'],
  intent: 'Let services announce events to named topics on a broker, so any number of other services can receive them without the sender knowing who they are.',
  problem: 'When an order is placed, the order service calls email, inventory and analytics one by one. Each new team that cares about orders means another code change and another direct call. If analytics is slow, checkout is slow too.',
  solution: 'Put a message broker in the middle. Publishers send messages to a topic and move on. Subscribers tell the broker which topics they want, and the broker copies each message to every one of them. Unlike Observer, nobody holds a list of listeners in their own code, and the two sides can run in different processes, languages or even clouds. The Azure Architecture Center calls this the Publisher Subscriber pattern.',
  analogy: 'A WhatsApp broadcast channel. The cricket club posts match updates to the channel, and whoever follows it gets them. The club never keeps a list of phone numbers.',
  useWhen: [
    'Several independent services must react to the same event',
    'Publishers and subscribers are deployed separately and should not call each other',
    'Senders should not wait for slow receivers',
  ],
  avoidWhen: [
    'You need an immediate reply from the receiver. Use a normal request instead.',
    'Everything lives in one process with one or two listeners. A simple Observer is enough.',
    'Strict ordering across all messages matters and your broker cannot promise it',
  ],
  inTheWild: ['Apache Kafka topics and consumer groups', 'Google Cloud Pub/Sub', 'AWS SNS with SQS subscriptions', 'Redis Pub/Sub channels'],
  related: ['observer', 'mediator', 'outbox'],
  scenarios: [
    'Your checkout service sends an OrderPlaced message to a broker topic. Email, warehouse and loyalty services each pick it up, and checkout has no idea they exist.',
    'Microservices written in Go, Java and Python must all get user signup events through Kafka without calling each other.',
  ],
  demoHint: 'Tap services to subscribe them to each topic, then publish. Only subscribers of that topic get the message.',
  Demo,
  code: {
    ts: `type Handler = (message: string) => void;

class Broker {
  private topics = new Map<string, Set<Handler>>();

  subscribe(topic: string, handler: Handler) {
    if (!this.topics.has(topic)) this.topics.set(topic, new Set());
    this.topics.get(topic)!.add(handler);
    return () => this.topics.get(topic)!.delete(handler);
  }

  publish(topic: string, message: string) {
    // Deliver asynchronously so the publisher never waits on subscribers
    this.topics.get(topic)?.forEach((h) => queueMicrotask(() => h(message)));
  }
}

const broker = new Broker();
broker.subscribe("orders", (m) => console.log("Email:", m));
broker.subscribe("orders", (m) => console.log("Inventory:", m));
broker.subscribe("payments", (m) => console.log("Fraud check:", m));

broker.publish("orders", "OrderPlaced #42 by Rohan");
broker.publish("payments", "PaymentCaptured #42");`,
    java: `import java.util.*;
import java.util.concurrent.*;
import java.util.function.Consumer;

class Broker {
    private final Map<String, List<Consumer<String>>> topics = new ConcurrentHashMap<>();
    private final ExecutorService pool = Executors.newCachedThreadPool();

    void subscribe(String topic, Consumer<String> handler) {
        topics.computeIfAbsent(topic, t -> new CopyOnWriteArrayList<>()).add(handler);
    }

    void publish(String topic, String message) {
        for (Consumer<String> h : topics.getOrDefault(topic, List.of())) {
            pool.submit(() -> h.accept(message));
        }
    }

    void shutdown() { pool.shutdown(); }
}

public class Main {
    public static void main(String[] args) {
        Broker broker = new Broker();
        broker.subscribe("orders", m -> System.out.println("Email: " + m));
        broker.subscribe("orders", m -> System.out.println("Inventory: " + m));
        broker.subscribe("payments", m -> System.out.println("Fraud check: " + m));
        broker.publish("orders", "OrderPlaced #42 by Rohan");
        broker.publish("payments", "PaymentCaptured #42");
        broker.shutdown();
    }
}`,
  },
};

export default content;
