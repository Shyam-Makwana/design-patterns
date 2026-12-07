import { useState } from 'react';
import { Arrow, Btn, Controls, Log, Node, Row, Stage, useLog, type Tone } from '../kit';
import type { PatternContent } from '../types';

const PLANES = ['AI 101', '6E 202', 'UK 303'];
type Status = 'flying' | 'waiting' | 'landing' | 'landed';
const TONE: Record<Status, Tone> = { flying: 'idle', waiting: 'warn', landing: 'active', landed: 'ok' };
const LABEL: Record<Status, string> = { flying: 'In the air', waiting: 'Holding', landing: 'On the runway', landed: 'At the gate' };
const allFlying = () => Object.fromEntries(PLANES.map((p) => [p, 'flying'])) as Record<string, Status>;

function Demo() {
  const [status, setStatus] = useState(allFlying);
  const [runway, setRunway] = useState<string | null>(null);
  const [queue, setQueue] = useState<string[]>([]);
  const [tick, setTick] = useState(0);
  const log = useLog();

  const request = (plane: string) => {
    if (status[plane] !== 'flying') {
      log.push(`${plane} is already ${LABEL[status[plane]].toLowerCase()}.`, 'idle');
      return;
    }
    setTick((t) => t + 1);
    log.push(`${plane} to tower: requesting to land.`, 'idle');
    if (runway === null) {
      setRunway(plane);
      setStatus({ ...status, [plane]: 'landing' });
      log.push(`Tower to ${plane}: runway is yours, cleared to land.`, 'ok');
    } else {
      setQueue([...queue, plane]);
      setStatus({ ...status, [plane]: 'waiting' });
      log.push(`Tower to ${plane}: hold. ${runway} is on the runway, you are number ${queue.length + 1}.`, 'warn');
    }
  };

  const clear = () => {
    if (!runway) return;
    setTick((t) => t + 1);
    const [next, ...rest] = queue;
    const s = { ...status, [runway]: 'landed' as Status };
    log.push(`${runway} to tower: runway clear.`, 'idle');
    if (next) {
      s[next] = 'landing';
      log.push(`Tower to ${next}: cleared to land.`, 'ok');
    }
    setStatus(s);
    setRunway(next ?? null);
    setQueue(rest);
  };

  const reset = () => {
    setStatus(allFlying());
    setRunway(null);
    setQueue([]);
    log.clear();
  };

  return (
    <Stage>
      <Row wrap>
        {PLANES.map((p) => (
          <button key={p} type="button" className="node-btn" onClick={() => request(p)}>
            <Node title={`Flight ${p}`} tone={TONE[status[p]]} small>{LABEL[status[p]]}</Node>
          </button>
        ))}
      </Row>
      <Arrow dir="down" label="planes only talk to the tower" />
      <Row>
        <Node title="Control tower (mediator)" tone={runway ? 'active' : 'ok'} pulse={tick}>
          Runway: {runway ?? 'free'}. Queue: {queue.length ? queue.join(', ') : 'empty'}
        </Node>
      </Row>
      <Controls>
        <Btn primary onClick={clear} disabled={!runway}>Runway clear</Btn>
        <Btn onClick={reset}>Reset</Btn>
      </Controls>
      <Log lines={log.lines} empty="Tap a flight to ask the tower for landing." />
    </Stage>
  );
}

const content: PatternContent = {
  intent: 'Make objects talk through one central object instead of directly to each other.',
  problem: 'Three planes want the same runway. If every plane has to ask every other plane before landing, each one needs to know about all the others, and adding a fourth plane means changing all three. The connections grow into a tangled web.',
  solution: 'Put a mediator in the middle. Each object only knows the mediator and sends it messages. The mediator holds the coordination rules and tells the right objects what to do, so the objects stay simple and independent.',
  analogy: 'An air traffic control tower. Pilots never radio each other to decide who lands first. They all talk to the tower, and the tower decides.',
  useWhen: [
    'Many objects interact in complex ways and the links between them are getting messy',
    'You want to reuse a component without dragging along all the others it talks to',
    'The coordination rules change often and should live in one place',
  ],
  avoidWhen: [
    'Only two objects talk. A direct call is clearer.',
    'The mediator starts doing everything and turns into a huge god object',
  ],
  inTheWild: [
    'MediatR library for .NET',
    'Socket.IO rooms relaying messages between connected clients',
    'A React parent component that lifts state up so sibling components never talk directly',
  ],
  related: ['observer', 'facade', 'publish-subscribe'],
  scenarios: [
    'In a booking form, picking a city must refresh the hotel list, and picking a hotel must enable the date picker. You want one form controller to coordinate them so the fields never reference each other.',
    'Players in a game lobby send messages to a room object, and the room decides who receives each message and who is muted. No player holds a reference to another player.',
  ],
  demoHint: 'Tap two or three flights, then press Runway clear. The planes never talk to each other, the tower decides who goes next.',
  Demo,
  code: {
    ts: `class Tower {
  private runway: Plane | null = null;
  private queue: Plane[] = [];

  requestLanding(plane: Plane) {
    if (this.runway) {
      this.queue.push(plane);
      plane.hear("Hold. You are number " + this.queue.length);
    } else {
      this.runway = plane;
      plane.hear("Cleared to land");
    }
  }

  runwayClear() {
    this.runway = this.queue.shift() ?? null;
    this.runway?.hear("Cleared to land");
  }
}

class Plane {
  constructor(public id: string, private tower: Tower) {}
  land() { this.tower.requestLanding(this); }
  hear(msg: string) { console.log(this.id + ": " + msg); }
}

const tower = new Tower();
new Plane("AI 101", tower).land(); // AI 101: Cleared to land
new Plane("6E 202", tower).land(); // 6E 202: Hold. You are number 1
tower.runwayClear();               // 6E 202: Cleared to land`,
    java: `import java.util.ArrayDeque;
import java.util.Deque;

class Tower {
    private Plane runway;
    private final Deque<Plane> queue = new ArrayDeque<>();

    void requestLanding(Plane plane) {
        if (runway != null) {
            queue.add(plane);
            plane.hear("Hold. You are number " + queue.size());
        } else {
            runway = plane;
            plane.hear("Cleared to land");
        }
    }

    void runwayClear() {
        runway = queue.poll();
        if (runway != null) runway.hear("Cleared to land");
    }
}

class Plane {
    private final String id;
    private final Tower tower;

    Plane(String id, Tower tower) { this.id = id; this.tower = tower; }

    void land() { tower.requestLanding(this); }
    void hear(String msg) { System.out.println(id + ": " + msg); }
}

public class Main {
    public static void main(String[] args) {
        Tower tower = new Tower();
        new Plane("AI 101", tower).land();
        new Plane("6E 202", tower).land();
        tower.runwayClear();
    }
}`,
  },
};

export default content;
