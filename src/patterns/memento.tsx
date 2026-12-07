import { useState } from 'react';
import { Arrow, Btn, Controls, Log, Node, Row, Stage, useLog, type Tone } from '../kit';
import type { PatternContent } from '../types';

interface Hero { level: number; health: number; coins: number }
interface Slot { id: number; snap: Readonly<Hero> }
const START: Hero = { level: 1, health: 100, coins: 50 };
const MAX_SLOTS = 4;
const describe = (h: Hero) => `Level ${h.level}, health ${h.health}, ${h.coins} coins`;

function Demo() {
  const [hero, setHero] = useState<Hero>(START);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [saved, setSaved] = useState(0);
  const [tick, setTick] = useState(0);
  const [restored, setRestored] = useState<number | null>(null);
  const log = useLog();
  const fainted = hero.health <= 0;

  const change = (next: Hero, text: string, tone: Tone) => {
    setHero(next);
    setTick((t) => t + 1);
    setRestored(null);
    log.push(text, tone);
  };

  const fight = () => {
    if (fainted) return log.push('The hero has fainted. Load a save to continue.', 'bad');
    const next = { level: hero.level + 1, health: Math.max(0, hero.health - 40), coins: hero.coins + 50 };
    if (next.health === 0) change(next, 'The monster won. Hero fainted!', 'bad');
    else change(next, 'Won the fight. +1 level, +50 coins, but lost 40 health.', 'warn');
  };

  const rest = () => {
    if (fainted) return log.push('Too late to rest. Load a save.', 'bad');
    if (hero.coins < 20) return log.push('Not enough coins for the inn.', 'warn');
    change({ ...hero, health: Math.min(100, hero.health + 30), coins: hero.coins - 20 }, 'Rested at the inn for 20 coins. +30 health.', 'ok');
  };

  const save = () => {
    const id = saved + 1;
    setSaved(id);
    setSlots([...slots, { id, snap: { ...hero } }].slice(-MAX_SLOTS));
    log.push(`Hero handed over snapshot ${id}. The save list just stores it.`, 'ok');
  };

  const restore = (slot: Slot) => {
    setHero({ ...slot.snap });
    setTick((t) => t + 1);
    setRestored(slot.id);
    log.push(`Restored snapshot ${slot.id}: ${describe(slot.snap)}.`, 'ok');
  };

  return (
    <Stage>
      <Row>
        <Node title="Hero (originator)" tone={fainted ? 'bad' : 'active'} pulse={tick}>{describe(hero)}</Node>
        <Arrow label="save() / restore()" />
        <Node title="Save list (caretaker)" small>Holds snapshots, never looks inside</Node>
      </Row>
      <Row wrap>
        {slots.length === 0 && <Node title="No saves yet" small>Press Save game</Node>}
        {slots.map((s) => (
          <button key={s.id} type="button" className="node-btn" onClick={() => restore(s)}>
            <Node title={`Snapshot ${s.id}`} tone={restored === s.id ? 'ok' : 'idle'} pulse={restored === s.id ? tick : undefined} small>
              {describe(s.snap)}
            </Node>
          </button>
        ))}
      </Row>
      <Controls>
        <Btn primary onClick={save}>Save game</Btn>
        <Btn onClick={fight}>Fight a monster</Btn>
        <Btn onClick={rest}>Rest at the inn</Btn>
        <Btn onClick={log.clear}>Clear log</Btn>
      </Controls>
      <Log lines={log.lines} empty="Save, fight a few monsters, then tap a snapshot to go back." />
    </Stage>
  );
}

const content: PatternContent = {
  aka: ['Snapshot', 'Token'],
  intent: 'Capture an object\'s internal state so you can restore it later, without exposing its private details.',
  problem: 'A game needs save points. If the save system reads and writes the hero\'s private fields directly, those fields must become public, and every new field means changing the save code too. Encapsulation is gone.',
  solution: 'The object itself creates a snapshot of its own state, called a memento, and later restores from one. Another object, the caretaker, keeps the mementos in a list but treats them as sealed boxes it never opens.',
  analogy: 'A save point in a video game. You save before the boss fight, and if things go badly, you load it and are back exactly where you were. You never edit the save file by hand.',
  useWhen: [
    'You need undo, checkpoints or save and load',
    'Exposing the object\'s fields just to copy them would break encapsulation',
    'You want to roll back after a failed multi step operation',
  ],
  avoidWhen: [
    'The state is huge and snapshots would eat too much memory. Store changes instead.',
    'Each action can reverse itself cheaply, so Command style undo is simpler',
  ],
  inTheWild: [
    'Redux DevTools time travel through saved store states',
    'Browser history.pushState storing a state object per entry',
    'Quick save and load in video games',
  ],
  related: ['command', 'prototype', 'event-sourcing'],
  scenarios: [
    'A game must let players save before a boss fight and load that exact point later, without making the hero\'s private fields public.',
    'A form wizard keeps a sealed snapshot of the draft after each step so the user can jump back to any earlier step and continue from there.',
  ],
  demoHint: 'Save, fight until the hero faints, then tap an older snapshot to bring the hero back.',
  Demo,
  code: {
    ts: `class Memento {
  constructor(readonly level: number, readonly health: number) {}
}

class Hero {
  private level = 1;
  private health = 100;

  fight() { this.level++; this.health -= 40; }

  save(): Memento { return new Memento(this.level, this.health); }

  restore(m: Memento) {
    this.level = m.level;
    this.health = m.health;
  }

  toString() { return "Level " + this.level + ", health " + this.health; }
}

const hero = new Hero();
const saves: Memento[] = []; // caretaker: stores, never edits

saves.push(hero.save());
hero.fight();
hero.fight();
hero.fight();
console.log(hero.toString()); // Level 4, health -20

hero.restore(saves[0]);
console.log(hero.toString()); // Level 1, health 100`,
    java: `import java.util.ArrayDeque;
import java.util.Deque;

class Hero {
    private int level = 1;
    private int health = 100;

    // Only Hero can read or create a Memento
    static final class Memento {
        private final int level;
        private final int health;

        private Memento(int level, int health) {
            this.level = level;
            this.health = health;
        }
    }

    void fight() { level++; health -= 40; }

    Memento save() { return new Memento(level, health); }

    void restore(Memento m) {
        level = m.level;
        health = m.health;
    }

    @Override
    public String toString() { return "Level " + level + ", health " + health; }
}

public class Main {
    public static void main(String[] args) {
        Hero hero = new Hero();
        Deque<Hero.Memento> saves = new ArrayDeque<>();

        saves.push(hero.save());
        hero.fight(); hero.fight(); hero.fight();
        System.out.println(hero); // Level 4, health -20

        hero.restore(saves.pop());
        System.out.println(hero); // Level 1, health 100
    }
}`,
  },
};

export default content;
