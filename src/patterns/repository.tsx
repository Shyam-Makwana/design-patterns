import { useState } from 'react';
import { Arrow, Btn, Choice, Controls, Log, Node, Row, Stage, useLog } from '../kit';
import type { PatternContent } from '../types';

type Store = 'sql' | 'memory';
interface Order { id: number; customer: string; items: string[]; status: 'pending' | 'shipped' }

const CUSTOMERS = ['Asha', 'Ravi', 'Meera'];
const ITEMS = ['Mangoes', 'Basmati rice', 'Chai masala', 'Ghee', 'Atta'];

function Demo() {
  const [store, setStore] = useState<Store>('sql');
  const [orders, setOrders] = useState<Order[]>([{ id: 1, customer: 'Asha', items: ['Mangoes', 'Ghee'], status: 'pending' }]);
  const [nextId, setNextId] = useState(2);
  const [hits, setHits] = useState<{ ids: number[]; n: number }>({ ids: [], n: 0 });
  const log = useLog(12);
  const sql = store === 'sql';

  const show = (ids: number[]) => setHits((h) => ({ ids, n: h.n + 1 }));

  const add = () => {
    const customer = CUSTOMERS[nextId % CUSTOMERS.length];
    const items = [ITEMS[nextId % ITEMS.length], ITEMS[(nextId + 2) % ITEMS.length]];
    const o: Order = { id: nextId, customer, items, status: 'pending' };
    log.push(`orders.add(order for ${customer} with ${items.length} items)`, 'idle');
    if (sql) {
      log.push(`SQL: INSERT INTO orders (id, customer, status) VALUES (${o.id}, '${customer}', 'pending')`, 'ok');
      items.forEach((it) => log.push(`SQL: INSERT INTO order_items (order_id, name) VALUES (${o.id}, '${it}')`, 'ok'));
    } else log.push(`Map.set(${o.id}, order)`, 'ok');
    setOrders([...orders, o]);
    setNextId(nextId + 1);
    show([o.id]);
  };

  const pending = () => {
    log.push("orders.pendingFor('Asha')", 'idle');
    if (sql) log.push("SQL: SELECT ... FROM orders JOIN order_items ... WHERE customer = 'Asha' AND status = 'pending'", 'ok');
    else log.push('Filter the map in memory', 'ok');
    const found = orders.filter((o) => o.customer === 'Asha' && o.status === 'pending');
    log.push(`Returned ${found.length} whole Order objects, items included`, found.length ? 'ok' : 'warn');
    show(found.map((o) => o.id));
  };

  const ship = () => {
    const o = orders.find((x) => x.status === 'pending');
    if (!o) return log.push('No pending orders to ship', 'warn');
    log.push(`order.ship() then orders.save(order ${o.id})`, 'idle');
    log.push(sql ? `SQL: UPDATE orders SET status = 'shipped' WHERE id = ${o.id}` : `Map.set(${o.id}, order)`, 'ok');
    setOrders(orders.map((x) => (x.id === o.id ? { ...x, status: 'shipped' } : x)));
    show([o.id]);
  };

  return (
    <Stage>
      <Row>
        <Node title="Domain code" pulse={hits.n || undefined} small>Thinks in orders</Node>
        <Arrow label="add, pendingFor" />
        <Node title="OrderRepository" tone="active" pulse={hits.n || undefined} small>Looks like a collection</Node>
        <Arrow />
        <Node title={sql ? 'Postgres: orders + order_items' : 'In memory Map (tests)'} tone="warn" pulse={store} small>
          {orders.length} orders
        </Node>
      </Row>
      <Row wrap>
        {orders.map((o) => (
          <Node key={o.id} title={`Order ${o.id}: ${o.customer}`} tone={hits.ids.includes(o.id) ? 'ok' : 'idle'} pulse={hits.ids.includes(o.id) ? hits.n : undefined} small>
            {o.items.join(', ')}
            <br />
            {o.status}
          </Node>
        ))}
      </Row>
      <Controls>
        <Choice label="Storage" value={store} onChange={setStore} options={[{ value: 'sql', label: 'Postgres' }, { value: 'memory', label: 'In memory' }]} />
      </Controls>
      <Controls>
        <Btn primary onClick={add}>add(order)</Btn>
        <Btn onClick={pending}>pendingFor('Asha')</Btn>
        <Btn onClick={ship}>Ship one order</Btn>
        <Btn onClick={log.clear}>Clear log</Btn>
      </Controls>
      <Log lines={log.lines} empty="Use the repository. Switch storage and the domain calls stay the same." />
    </Stage>
  );
}

const content: PatternContent = {
  intent: 'Give the domain a collection like object for loading and saving whole domain objects, so it never thinks about tables or queries.',
  problem: 'An Order is stored across an orders table and an order_items table. If services build these queries themselves, every service must know the schema, rebuild orders from rows, and remember to save the items too.',
  solution: 'An OrderRepository acts like an in memory list of orders: add, findById, remove and domain queries such as pendingFor(customer). Behind it, one class handles every table and maps rows back into complete orders. Tests can swap in a simple in memory version.',
  analogy: 'A library counter. You ask for a book by its title and get the whole book back. You never see the shelves, the catalogue cards or the storeroom.',
  useWhen: [
    'You have a domain model with aggregates, like an Order with its items',
    'You want domain code and tests free of SQL and ORM details',
    'Queries should be named in business terms, like pendingFor(customer)',
  ],
  avoidWhen: [
    'A simple CRUD app over flat tables, where a DAO or the ORM directly is enough',
    'You end up wrapping an ORM that already gives you repositories, adding a layer with no new meaning',
  ],
  inTheWild: ['Spring Data JPA repositories', 'Entity Framework Core DbSet used as a repository', 'TypeORM Repository', 'Doctrine repositories in Symfony'],
  related: ['dao', 'cqrs', 'dependency-injection', 'facade'],
  scenarios: [
    'Domain code calls orders.add(order) and orders.pendingFor(customer) and always gets back complete Order objects with their items, never rows. Tests pass in an in memory version.',
    'Following Domain Driven Design, each aggregate root like Customer gets one collection like interface for loading and saving it as a whole, named in business language.',
  ],
  demoHint: 'Add orders and query them. One add can write to two tables. Switch to in memory storage and the domain calls stay exactly the same.',
  Demo,
  code: {
    ts: `interface Order {
  id: number;
  customer: string;
  items: string[];
  status: "pending" | "shipped";
}

interface OrderRepository {
  add(order: Order): Promise<void>;
  findById(id: number): Promise<Order | undefined>;
  pendingFor(customer: string): Promise<Order[]>;
}

// Used in tests; a Postgres version would write to orders and order_items
class InMemoryOrderRepository implements OrderRepository {
  private orders = new Map<number, Order>();

  async add(order: Order) {
    this.orders.set(order.id, structuredClone(order));
  }

  async findById(id: number) {
    return this.orders.get(id);
  }

  async pendingFor(customer: string) {
    return [...this.orders.values()].filter((o) => o.customer === customer && o.status === "pending");
  }
}

const orders: OrderRepository = new InMemoryOrderRepository();
await orders.add({ id: 1, customer: "Asha", items: ["Mangoes", "Ghee"], status: "pending" });
console.log(await orders.pendingFor("Asha"));`,
    java: `import java.util.*;

record Order(long id, String customer, List<String> items, boolean shipped) {}

interface OrderRepository {
    void add(Order order);
    Optional<Order> findById(long id);
    List<Order> pendingFor(String customer);
}

class InMemoryOrderRepository implements OrderRepository {
    private final Map<Long, Order> orders = new HashMap<>();

    public void add(Order order) { orders.put(order.id(), order); }

    public Optional<Order> findById(long id) { return Optional.ofNullable(orders.get(id)); }

    public List<Order> pendingFor(String customer) {
        return orders.values().stream()
                .filter(o -> o.customer().equals(customer) && !o.shipped())
                .toList();
    }
}

// With Spring Data JPA you declare the interface and the query is derived from the name:
// interface OrderRepository extends JpaRepository<Order, Long> {
//     List<Order> findByCustomerAndShippedFalse(String customer);
// }

public class Main {
    public static void main(String[] args) {
        OrderRepository orders = new InMemoryOrderRepository();
        orders.add(new Order(1, "Asha", List.of("Mangoes", "Ghee"), false));
        System.out.println(orders.pendingFor("Asha"));
    }
}`,
  },
};

export default content;
