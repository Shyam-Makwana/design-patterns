import { useState } from 'react';
import { Arrow, Btn, Choice, Controls, Log, Node, Row, Stage, Toggle, useLog, useTicker } from '../kit';
import type { PatternContent } from '../types';

type Item = 'Dosa' | 'Idli' | 'Vada';
const TTL = 8;

function Demo() {
  const [item, setItem] = useState<Item>('Dosa');
  const [db, setDb] = useState<Record<Item, number>>({ Dosa: 80, Idli: 50, Vada: 40 });
  const [cache, setCache] = useState<Partial<Record<Item, { price: number; ttl: number }>>>({});
  const [skipInvalidate, setSkipInvalidate] = useState(false);
  const [stats, setStats] = useState({ hits: 0, misses: 0 });
  const [flash, setFlash] = useState<{ cache: number; db: number }>({ cache: 0, db: 0 });
  const log = useLog();

  useTicker(Object.keys(cache).length > 0, 1000, () => {
    setCache((c) => {
      const next: typeof c = {};
      (Object.keys(c) as Item[]).forEach((k) => {
        const e = c[k]!;
        if (e.ttl > 1) next[k] = { ...e, ttl: e.ttl - 1 };
      });
      return next;
    });
  });

  const read = () => {
    const hit = cache[item];
    if (hit) {
      setStats((s) => ({ ...s, hits: s.hits + 1 }));
      setFlash((f) => ({ ...f, cache: f.cache + 1 }));
      const stale = hit.price !== db[item];
      log.push(`Cache hit: ${item} costs ₹${hit.price}${stale ? `, but the database says ₹${db[item]}. Stale!` : ''}`, stale ? 'bad' : 'ok');
      return;
    }
    setStats((s) => ({ ...s, misses: s.misses + 1 }));
    setFlash((f) => ({ cache: f.cache + 1, db: f.db + 1 }));
    setCache((c) => ({ ...c, [item]: { price: db[item], ttl: TTL } }));
    log.push(`Cache miss: read ${item} = ₹${db[item]} from the database, then store it for ${TTL}s`, 'warn');
  };

  const write = () => {
    const price = db[item] + 10;
    setDb({ ...db, [item]: price });
    setFlash((f) => ({ ...f, db: f.db + 1 }));
    if (skipInvalidate) {
      log.push(`Database: ${item} is now ₹${price}. Cache was not cleared.`, 'warn');
      return;
    }
    setCache((c) => {
      const next = { ...c };
      delete next[item];
      return next;
    });
    log.push(`Database: ${item} is now ₹${price}. Cache entry deleted, next read reloads it.`, 'ok');
  };

  const entries = (Object.keys(cache) as Item[]).map((k) => `${k} ₹${cache[k]!.price} (${cache[k]!.ttl}s)`);

  return (
    <Stage>
      <Row>
        <Node title="Menu app" small>{stats.hits} hits, {stats.misses} misses</Node>
        <Arrow label="1. check" />
        <Node title="Cache (Redis)" tone={cache[item] ? 'ok' : 'idle'} pulse={flash.cache}>
          {entries.length ? entries.map((e) => <div key={e}>{e}</div>) : 'Empty'}
        </Node>
        <Arrow label="2. on miss" />
        <Node title="Database" tone="active" pulse={flash.db}>
          {(Object.keys(db) as Item[]).map((k) => <div key={k}>{k} ₹{db[k]}</div>)}
        </Node>
      </Row>
      <Controls>
        <Choice<Item> label="Item" value={item} onChange={setItem} options={[
          { value: 'Dosa', label: 'Dosa' },
          { value: 'Idli', label: 'Idli' },
          { value: 'Vada', label: 'Vada' },
        ]} />
        <Btn primary onClick={read}>Read price</Btn>
        <Btn onClick={write}>Raise price by ₹10</Btn>
        <Toggle label="Forget to invalidate on write" on={skipInvalidate} onChange={setSkipInvalidate} />
      </Controls>
      <Log lines={log.lines} empty={`Read an item twice: a miss, then a hit. Entries expire after ${TTL}s.`} />
    </Stage>
  );
}

const content: PatternContent = {
  aka: ['Lazy loading cache', 'Look aside cache'],
  intent: 'Read from a cache first, load from the database only on a miss, and clear the cached copy whenever the data changes.',
  problem: 'Your menu page reads the same prices from the database thousands of times a minute. The database gets busy, pages get slow, and you pay for a bigger server just to answer the same question again and again.',
  solution: 'The application owns the cache logic. On a read it checks the cache. On a hit it returns at once. On a miss it reads the database, stores the result with a time to live (TTL), and returns it. On a write it updates the database and deletes the cache entry, so the next read loads fresh data. The Azure Architecture Center documents this as the Cache Aside pattern.',
  analogy: 'Keeping the phone numbers you use most on a sticky note. You check the note first, open the big diary only when the number is missing, and cross it out when someone changes their number.',
  useWhen: [
    'Data is read far more often than it changes',
    'Your cache cannot load data by itself, so the app must fill it',
    'A few seconds of stale data is acceptable for the use case',
  ],
  avoidWhen: [
    'Every read must see the very latest write, like a bank balance during a transfer',
    'Data is rarely read twice, so almost every read is a miss',
  ],
  inTheWild: ['Redis or Memcached in front of a SQL database', 'Amazon ElastiCache lazy loading strategy', 'Spring @Cacheable with @CacheEvict', 'Rails.cache.fetch'],
  related: ['proxy', 'repository', 'cqrs'],
  scenarios: [
    'Your product page first looks in Redis. If the product is missing, it loads it from Postgres and stores it in Redis for ten minutes. Editing a product deletes its Redis key.',
    'User profiles are read on every request but change rarely. The service checks Memcached, falls back to the database on a miss, and fills Memcached itself.',
  ],
  demoHint: 'Read an item twice to see a miss then a hit. Change the price with invalidation off and read again to see stale data.',
  Demo,
  code: {
    ts: `interface Entry<T> { value: T; expires: number }

class CacheAside<T> {
  private cache = new Map<string, Entry<T>>();

  constructor(private load: (key: string) => Promise<T>, private ttlMs = 60_000) {}

  async get(key: string): Promise<T> {
    const hit = this.cache.get(key);
    if (hit && hit.expires > Date.now()) return hit.value;
    const value = await this.load(key); // miss: go to the database
    this.cache.set(key, { value, expires: Date.now() + this.ttlMs });
    return value;
  }

  invalidate(key: string) {
    this.cache.delete(key);
  }
}

const db = new Map([["dosa", 80]]);
const prices = new CacheAside(async (k) => db.get(k) ?? 0);

console.log(await prices.get("dosa")); // miss, loads 80
console.log(await prices.get("dosa")); // hit
db.set("dosa", 90);
prices.invalidate("dosa"); // always clear after a write
console.log(await prices.get("dosa")); // miss, loads 90`,
    java: `import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Function;

class CacheAside<V> {
    private record Entry<V>(V value, long expires) {}

    private final Map<String, Entry<V>> cache = new ConcurrentHashMap<>();
    private final Function<String, V> loader;
    private final long ttlMs;

    CacheAside(Function<String, V> loader, long ttlMs) {
        this.loader = loader;
        this.ttlMs = ttlMs;
    }

    V get(String key) {
        Entry<V> hit = cache.get(key);
        if (hit != null && hit.expires() > System.currentTimeMillis()) return hit.value();
        V value = loader.apply(key);
        cache.put(key, new Entry<>(value, System.currentTimeMillis() + ttlMs));
        return value;
    }

    void invalidate(String key) { cache.remove(key); }
}

public class Main {
    public static void main(String[] args) {
        Map<String, Integer> db = new ConcurrentHashMap<>(Map.of("dosa", 80));
        CacheAside<Integer> prices = new CacheAside<>(db::get, 60_000);
        System.out.println(prices.get("dosa"));
        db.put("dosa", 90);
        prices.invalidate("dosa");
        System.out.println(prices.get("dosa"));
    }
}`,
  },
};

export default content;
