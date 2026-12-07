import { useState } from 'react';
import { Arrow, Btn, Choice, Controls, Log, Node, Row, Stage, Toggle, useLog, useTicker } from '../kit';
import type { PatternContent } from '../types';

type Mode = 'dual' | 'outbox';
interface OutboxRow { id: number; sent: boolean }

function Demo() {
  const [mode, setMode] = useState<Mode>('outbox');
  const [crash, setCrash] = useState(true);
  const [orders, setOrders] = useState(0);
  const [outbox, setOutbox] = useState<OutboxRow[]>([]);
  const [delivered, setDelivered] = useState(0);
  const [relayTick, setRelayTick] = useState(0);
  const log = useLog();

  const pending = outbox.filter((r) => !r.sent);

  useTicker(mode === 'outbox' && pending.length > 0, 1200, () => {
    const row = pending[0];
    setOutbox((rows) => rows.map((r) => (r.id === row.id ? { ...r, sent: true } : r)));
    setDelivered((d) => d + 1);
    setRelayTick((t) => t + 1);
    log.push(`Relay published OrderPlaced #${row.id} and marked the outbox row as sent`, 'ok');
  });

  const placeOrder = () => {
    const id = orders + 1;
    setOrders(id);
    if (mode === 'outbox') {
      setOutbox((rows) => [...rows, { id, sent: false }]);
      log.push(`One transaction: saved order #${id} and its outbox row together. Commit.`, 'active');
      if (crash) log.push('App crashed after commit. No problem, the event is safe in the outbox.', 'warn');
      return;
    }
    log.push(`Saved order #${id} in the database. Commit.`, 'active');
    if (crash) {
      log.push(`App crashed before publishing. Event for order #${id} is lost forever.`, 'bad');
      return;
    }
    setDelivered((d) => d + 1);
    log.push(`Published OrderPlaced #${id} straight to the broker`, 'ok');
  };

  const switchMode = (m: Mode) => {
    setMode(m);
    setOrders(0);
    setOutbox([]);
    setDelivered(0);
    log.clear();
  };

  const lost = mode === 'dual' ? orders - delivered : 0;

  return (
    <Stage>
      <Row>
        <Node title="Order service" pulse={orders} small>{crash ? 'Crashes after commit' : 'Healthy'}</Node>
        <Arrow label={mode === 'outbox' ? '1 transaction' : 'save, then publish'} />
        <Node title="Database" tone="active" pulse={orders}>
          <div>orders: {orders} rows</div>
          {mode === 'outbox' && <div>outbox: {pending.length} pending, {outbox.length - pending.length} sent</div>}
        </Node>
        {mode === 'outbox' && (
          <>
            <Arrow label="polls" />
            <Node title="Relay" tone={pending.length ? 'warn' : 'idle'} pulse={relayTick} small>{pending.length ? 'Publishing' : 'Waiting'}</Node>
          </>
        )}
        <Arrow />
        <Node title="Broker to Email service" tone={lost ? 'bad' : 'ok'} pulse={delivered}>
          {delivered} events received{lost ? `, ${lost} missing` : ''}
        </Node>
      </Row>
      <Controls>
        <Btn primary onClick={placeOrder}>Place order</Btn>
        <Choice<Mode> label="Approach" value={mode} onChange={switchMode} options={[
          { value: 'dual', label: 'Dual write' },
          { value: 'outbox', label: 'Outbox' },
        ]} />
        <Toggle label="Crash between steps" on={crash} onChange={setCrash} />
      </Controls>
      <Log lines={log.lines} empty="Place orders with the crash on. Compare dual write with the outbox." />
    </Stage>
  );
}

const content: PatternContent = {
  aka: ['Transactional Outbox', 'Outbox pattern'],
  intent: 'Save a data change and the event that announces it in the same database transaction, then publish the event separately.',
  problem: 'Your order service saves an order, then publishes OrderPlaced to Kafka. These are two different systems, so you cannot commit both at once. If the app crashes between the two steps, the order exists but nobody is told. Publish first instead, and a failed save sends an event about an order that does not exist.',
  solution: 'Add an outbox table next to your business tables. In one local transaction, write the order row and an outbox row holding the event. Either both are saved or neither is. A separate relay reads unsent outbox rows, publishes them to the broker and marks them sent, either by polling or by tailing the database log. Delivery becomes at least once, so consumers should be idempotent. microservices.io documents this as the Transactional Outbox pattern.',
  analogy: 'Writing a cheque and putting it in your office outbox tray together with the letter. Even if you leave early, the office assistant posts everything in the tray later.',
  useWhen: [
    'A service must update its database and publish an event, and losing either is not acceptable',
    'Your broker cannot join a transaction with your database',
    'Other services, like a saga, depend on those events to move forward',
  ],
  avoidWhen: [
    'Losing an occasional event is fine, such as for a rough analytics counter',
    'You are already event sourced, where the event store itself is the source to publish from',
  ],
  inTheWild: ['Debezium outbox event router for Kafka Connect', 'Eventuate Tram transactional messaging', 'MassTransit transactional outbox for .NET', 'Spring Modulith event publication registry'],
  related: ['saga', 'publish-subscribe', 'retry-backoff'],
  scenarios: [
    'When a user signs up, you insert the user row and a "UserRegistered" row into a special table in the same transaction. A background job sends those rows to Kafka later.',
    'Orders were sometimes saved without the warehouse ever hearing about them because the app crashed right after the commit. You fix it by storing the message in the same transaction as the order.',
  ],
  demoHint: 'Turn the crash on and place orders in Dual write mode, then switch to Outbox and see that no event goes missing.',
  Demo,
  code: {
    ts: `interface OutboxRow { id: number; topic: string; payload: string; sent: boolean }

// A tiny in-memory stand in for a database with transactions
const db = { orders: [] as { id: number; item: string }[], outbox: [] as OutboxRow[] };

function transaction(work: () => void) {
  const snapshot = structuredClone(db);
  try { work(); } catch (e) { Object.assign(db, snapshot); throw e; }
}

function placeOrder(id: number, item: string) {
  transaction(() => {
    db.orders.push({ id, item });
    db.outbox.push({ id, topic: "orders", payload: JSON.stringify({ type: "OrderPlaced", id }), sent: false });
  });
}

async function relayOnce(publish: (topic: string, payload: string) => Promise<void>) {
  for (const row of db.outbox.filter((r) => !r.sent)) {
    await publish(row.topic, row.payload); // may repeat on crash, consumers dedupe by id
    row.sent = true;
  }
}

placeOrder(1, "Masala chai");
placeOrder(2, "Samosa");
await relayOnce(async (topic, payload) => console.log("Published to", topic, payload));`,
    java: `import java.sql.*;

class OrderService {
    private final Connection conn;

    OrderService(Connection conn) { this.conn = conn; }

    void placeOrder(long id, String item) throws SQLException {
        conn.setAutoCommit(false);
        try (PreparedStatement order = conn.prepareStatement("INSERT INTO orders(id, item) VALUES (?, ?)");
             PreparedStatement outbox = conn.prepareStatement(
                 "INSERT INTO outbox(aggregate_id, type, payload) VALUES (?, 'OrderPlaced', ?)")) {
            order.setLong(1, id);
            order.setString(2, item);
            order.executeUpdate();
            outbox.setLong(1, id);
            outbox.setString(2, "{\\"id\\":" + id + "}");
            outbox.executeUpdate();
            conn.commit(); // both rows or neither
        } catch (SQLException e) {
            conn.rollback();
            throw e;
        }
    }
}

class OutboxRelay {
    // Runs on a schedule; a crash here only causes a resend, never a loss
    void publishPending(Connection conn, Publisher broker) throws SQLException {
        try (Statement st = conn.createStatement();
             ResultSet rs = st.executeQuery("SELECT id, type, payload FROM outbox WHERE sent_at IS NULL ORDER BY id")) {
            while (rs.next()) {
                broker.send(rs.getString("type"), rs.getString("payload"));
                try (PreparedStatement done = conn.prepareStatement("UPDATE outbox SET sent_at = now() WHERE id = ?")) {
                    done.setLong(1, rs.getLong("id"));
                    done.executeUpdate();
                }
            }
        }
    }
}

interface Publisher { void send(String topic, String payload); }`,
  },
};

export default content;
