import { useState } from 'react';
import { Arrow, Btn, Choice, Controls, Log, Node, Row, Stage, useLog, useTicker } from '../kit';
import type { PatternContent } from '../types';

interface Order { id: number; who: string; amount: number; open: boolean }
interface Change { kind: 'placed' | 'cancelled'; amount: number }
interface View { orders: number; revenue: number; cancelled: number }

const CUSTOMERS = ['Aarav', 'Diya', 'Kiran', 'Neha'];
type Lag = '700' | '2500';

function Demo() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [queue, setQueue] = useState<Change[]>([]);
  const [view, setView] = useState<View>({ orders: 0, revenue: 0, cancelled: 0 });
  const [lag, setLag] = useState<Lag>('2500');
  const [writes, setWrites] = useState(0);
  const [applied, setApplied] = useState(0);
  const log = useLog();

  useTicker(queue.length > 0, Number(lag), () => {
    const [c, ...rest] = queue;
    setQueue(rest);
    setApplied((a) => a + 1);
    setView((v) => c.kind === 'placed'
      ? { ...v, orders: v.orders + 1, revenue: v.revenue + c.amount }
      : { ...v, cancelled: v.cancelled + 1, revenue: v.revenue - c.amount });
    log.push(`Projector updated the read view (${c.kind} ₹${c.amount})`, 'ok');
  });

  const place = () => {
    const id = orders.length + 1;
    const order = { id, who: CUSTOMERS[id % CUSTOMERS.length], amount: 100 * (1 + (id % 4)), open: true };
    setOrders([...orders, order]);
    setQueue((q) => [...q, { kind: 'placed', amount: order.amount }]);
    setWrites((w) => w + 1);
    log.push(`Command PlaceOrder #${id} for ${order.who}, ₹${order.amount}. Saved in the write model.`, 'active');
  };

  const cancel = () => {
    const open = [...orders].reverse().find((o) => o.open);
    if (!open) {
      log.push('Command CancelOrder rejected: no open orders. The write side enforces the rules.', 'bad');
      return;
    }
    setOrders(orders.map((o) => (o.id === open.id ? { ...o, open: false } : o)));
    setQueue((q) => [...q, { kind: 'cancelled', amount: open.amount }]);
    setWrites((w) => w + 1);
    log.push(`Command CancelOrder #${open.id} accepted.`, 'active');
  };

  const query = () => {
    const behind = queue.length;
    log.push(`Query: ${view.orders} orders, ₹${view.revenue} revenue${behind ? `. ${behind} change${behind > 1 ? 's' : ''} not shown yet.` : '. Up to date.'}`, behind ? 'warn' : 'ok');
  };

  return (
    <Stage>
      <Row>
        <Node title="Write model" tone="active" pulse={writes}>
          {orders.length === 0 ? 'No orders' : orders.slice(-4).map((o) => <div key={o.id}>#{o.id} {o.who} ₹{o.amount} {o.open ? 'open' : 'cancelled'}</div>)}
        </Node>
        <Arrow label="changes" />
        <Node title="Projector" tone={queue.length ? 'warn' : 'idle'} small>{queue.length} waiting</Node>
        <Arrow />
        <Node title="Read view: dashboard" tone={queue.length ? 'warn' : 'ok'} pulse={applied}>
          <div>{view.orders} orders placed</div>
          <div>{view.cancelled} cancelled</div>
          <div>₹{view.revenue} revenue</div>
        </Node>
      </Row>
      <Controls>
        <Btn primary onClick={place}>Place order</Btn>
        <Btn onClick={cancel}>Cancel last order</Btn>
        <Btn onClick={query}>Query dashboard</Btn>
        <Choice<Lag> label="Projector" value={lag} onChange={setLag} options={[
          { value: '700', label: 'Fast' },
          { value: '2500', label: 'Slow' },
        ]} />
      </Controls>
      <Log lines={log.lines} empty="Place a few orders quickly, then query the dashboard before it catches up." />
    </Stage>
  );
}

const content: PatternContent = {
  aka: ['Command Query Responsibility Segregation'],
  intent: 'Use one model to change data and a separate model, shaped for screens and reports, to read it.',
  problem: 'One set of tables serves both the checkout and the sales dashboard. Checkout needs strict rules and small, safe updates. The dashboard needs big joins and totals. Tuning the schema for one hurts the other, and heavy reports slow down orders.',
  solution: 'Split the code in two. Commands like PlaceOrder go to a write model that checks the rules and saves changes. Each change is then projected into read models that are already shaped for each query, often in a separate store. Reads become simple lookups, and each side can scale on its own. The catch is that read models usually lag a little behind. The Azure Architecture Center has a good guide on the CQRS pattern.',
  analogy: 'A restaurant kitchen and its menu board. Cooks take orders and follow the recipes. A waiter updates the "sold out" board a minute later. Diners read the board, never the kitchen\'s order slips.',
  useWhen: [
    'Reads and writes have very different shapes or very different load',
    'Many screens need their own view of the same data',
    'Business rules on writes are complex and should not leak into query code',
  ],
  avoidWhen: [
    'The app is simple CRUD where one model fits both sides fine',
    'Users must always read their own write instantly and you cannot design around a short lag',
  ],
  inTheWild: ['Axon Framework for Java', 'MediatR commands and queries in .NET', 'NestJS CQRS module', 'Postgres for writes with Elasticsearch for search views'],
  related: ['event-sourcing', 'publish-subscribe', 'repository'],
  scenarios: [
    'Orders are saved through a normalized SQL model that checks stock rules, while a separate denormalized table feeds the sales dashboard and updates a second later.',
    'Your app has one class for handling commands that change bookings and a completely separate, read only model optimized for the search screen.',
  ],
  demoHint: 'Place a few orders fast with the slow projector, then query. The dashboard is behind until the projector catches up.',
  Demo,
  code: {
    ts: `interface Order { id: number; amount: number }

class OrderCommands {
  private orders = new Map<number, Order>();
  constructor(private onChange: (o: Order) => void) {}

  placeOrder(id: number, amount: number) {
    if (amount <= 0) throw new Error("Amount must be positive");
    if (this.orders.has(id)) throw new Error("Duplicate order");
    const order = { id, amount };
    this.orders.set(id, order);
    this.onChange(order); // usually sent through a queue
  }
}

class SalesDashboard {
  private count = 0;
  private revenue = 0;

  project(o: Order) {
    this.count++;
    this.revenue += o.amount;
  }

  summary() {
    return { count: this.count, revenue: this.revenue };
  }
}

const dashboard = new SalesDashboard();
const commands = new OrderCommands((o) => dashboard.project(o));
commands.placeOrder(1, 300);
commands.placeOrder(2, 450);
console.log(dashboard.summary()); // { count: 2, revenue: 750 }`,
    java: `import java.util.*;
import java.util.function.Consumer;

record Order(int id, int amount) {}

class OrderCommands {
    private final Map<Integer, Order> orders = new HashMap<>();
    private final Consumer<Order> onChange;

    OrderCommands(Consumer<Order> onChange) { this.onChange = onChange; }

    void placeOrder(int id, int amount) {
        if (amount <= 0) throw new IllegalArgumentException("Amount must be positive");
        if (orders.containsKey(id)) throw new IllegalStateException("Duplicate order");
        Order order = new Order(id, amount);
        orders.put(id, order);
        onChange.accept(order);
    }
}

class SalesDashboard {
    private int count;
    private int revenue;

    void project(Order o) { count++; revenue += o.amount(); }
    String summary() { return count + " orders, revenue " + revenue; }
}

public class Main {
    public static void main(String[] args) {
        SalesDashboard dashboard = new SalesDashboard();
        OrderCommands commands = new OrderCommands(dashboard::project);
        commands.placeOrder(1, 300);
        commands.placeOrder(2, 450);
        System.out.println(dashboard.summary());
    }
}`,
  },
};

export default content;
