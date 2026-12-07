import { useState } from 'react';
import { Arrow, Btn, Controls, Log, Node, Row, Stage, useLog } from '../kit';
import type { PatternContent } from '../types';

interface Command {
  label: string;
  execute: (doc: string) => string;
  undo: (doc: string) => string;
}

const typeText = (words: string): Command => ({
  label: `Type "${words.trim()}"`,
  execute: (d) => d + words,
  undo: (d) => d.slice(0, d.length - words.length),
});

// Commands that cannot reverse themselves keep what they need to undo.
const uppercase = (before: string): Command => ({ label: 'Uppercase', execute: (d) => d.toUpperCase(), undo: () => before });
const clearAll = (before: string): Command => ({ label: 'Clear all', execute: () => '', undo: () => before });

function Stack({ title, items }: { title: string; items: Command[] }) {
  return (
    <Node title={title} small>
      {items.length === 0 ? 'empty' : [...items].reverse().map((c, i) => <div key={i}>{c.label}</div>)}
    </Node>
  );
}

function Demo() {
  const [doc, setDoc] = useState('');
  const [done, setDone] = useState<Command[]>([]);
  const [undone, setUndone] = useState<Command[]>([]);
  const [tick, setTick] = useState(0);
  const log = useLog();

  const run = (cmd: Command) => {
    setDoc(cmd.execute(doc));
    setDone([...done, cmd]);
    setUndone([]);
    setTick((t) => t + 1);
    log.push(`Ran ${cmd.label} and pushed it on the undo stack${undone.length ? '. Redo stack cleared.' : '.'}`, 'ok');
  };

  const undo = () => {
    const cmd = done[done.length - 1];
    if (!cmd) return;
    setDoc(cmd.undo(doc));
    setDone(done.slice(0, -1));
    setUndone([...undone, cmd]);
    setTick((t) => t + 1);
    log.push(`Undo: ${cmd.label} reversed itself.`, 'warn');
  };

  const redo = () => {
    const cmd = undone[undone.length - 1];
    if (!cmd) return;
    setDoc(cmd.execute(doc));
    setUndone(undone.slice(0, -1));
    setDone([...done, cmd]);
    setTick((t) => t + 1);
    log.push(`Redo: ${cmd.label} ran again.`, 'ok');
  };

  return (
    <Stage>
      <Row>
        <Node title="Buttons (invoker)" small>Make command objects</Node>
        <Arrow label="execute()" />
        <Node title="Document (receiver)" tone="active" pulse={tick}>"{doc}"</Node>
      </Row>
      <Row>
        <Stack title="Undo stack" items={done} />
        <Stack title="Redo stack" items={undone} />
      </Row>
      <Controls>
        <Btn onClick={() => run(typeText('Namaste'))}>Type "Namaste"</Btn>
        <Btn onClick={() => run(typeText(' Ravi'))}>Type "Ravi"</Btn>
        <Btn onClick={() => run(typeText('!'))}>Type "!"</Btn>
        <Btn onClick={() => run(uppercase(doc))}>Uppercase</Btn>
        <Btn onClick={() => run(clearAll(doc))} disabled={!doc}>Clear all</Btn>
      </Controls>
      <Controls>
        <Btn primary onClick={undo} disabled={!done.length}>Undo</Btn>
        <Btn primary onClick={redo} disabled={!undone.length}>Redo</Btn>
        <Btn onClick={log.clear}>Clear log</Btn>
      </Controls>
      <Log lines={log.lines} />
    </Stage>
  );
}

const content: PatternContent = {
  aka: ['Action', 'Transaction'],
  intent: 'Wrap a request in an object so you can store it, queue it, log it or undo it.',
  problem: 'A text editor has a toolbar, a menu and keyboard shortcuts that all do the same things. If each one edits the document directly, the logic is copied three times, and there is nowhere to remember what happened, so undo is almost impossible.',
  solution: 'Turn every action into a small object with an execute method and, when needed, an undo method. Buttons just create and run commands. A history keeps the commands in a stack, so undo pops the last one and asks it to reverse itself.',
  analogy: 'Ordering at a restaurant. The waiter writes your order on a slip and pins it in the kitchen. The slip can wait in a queue, be cancelled, or be cooked again, and the waiter never touches the stove.',
  useWhen: [
    'You need undo and redo',
    'You want to queue, schedule or retry actions later',
    'Several triggers like buttons, menus and shortcuts should run the same action',
  ],
  avoidWhen: [
    'The action is a one off call with no undo, queue or history. A plain function is enough.',
    'Reversing an action is impossible or very costly, like sending an email',
  ],
  inTheWild: [
    'VS Code commands registered with registerCommand',
    'Runnable tasks submitted to a Java ExecutorService',
    'Swing Action and UndoableEdit',
    'Job queues like BullMQ and Sidekiq that store work as objects',
  ],
  related: ['memento', 'chain-of-responsibility', 'strategy'],
  scenarios: [
    'A drawing app needs undo and redo for every brush stroke, shape and color change, and each action knows how to reverse itself.',
    'A smart home remote lets you record button presses as a macro, store it, and replay the whole list later at 7 am.',
  ],
  demoHint: 'Type a few words, then press Undo and Redo. Watch commands move between the two stacks.',
  Demo,
  code: {
    ts: `interface Command {
  execute(): void;
  undo(): void;
}

class Doc { text = ""; }

class TypeText implements Command {
  constructor(private doc: Doc, private words: string) {}
  execute() { this.doc.text += this.words; }
  undo() { this.doc.text = this.doc.text.slice(0, -this.words.length); }
}

class History {
  private done: Command[] = [];
  private undone: Command[] = [];

  run(cmd: Command) {
    cmd.execute();
    this.done.push(cmd);
    this.undone = []; // a new action ends the redo trail
  }
  undo() {
    const cmd = this.done.pop();
    if (cmd) { cmd.undo(); this.undone.push(cmd); }
  }
  redo() {
    const cmd = this.undone.pop();
    if (cmd) { cmd.execute(); this.done.push(cmd); }
  }
}

const doc = new Doc();
const history = new History();
history.run(new TypeText(doc, "Namaste"));
history.run(new TypeText(doc, " Ravi"));
history.undo(); // "Namaste"
history.redo(); // "Namaste Ravi"`,
    java: `import java.util.ArrayDeque;
import java.util.Deque;

interface Command {
    void execute();
    void undo();
}

class TypeText implements Command {
    private final StringBuilder doc;
    private final String words;

    TypeText(StringBuilder doc, String words) {
        this.doc = doc;
        this.words = words;
    }

    public void execute() { doc.append(words); }
    public void undo()    { doc.setLength(doc.length() - words.length()); }
}

class History {
    private final Deque<Command> done = new ArrayDeque<>();
    private final Deque<Command> undone = new ArrayDeque<>();

    void run(Command c) { c.execute(); done.push(c); undone.clear(); }

    void undo() {
        if (done.isEmpty()) return;
        Command c = done.pop();
        c.undo();
        undone.push(c);
    }

    void redo() {
        if (undone.isEmpty()) return;
        Command c = undone.pop();
        c.execute();
        done.push(c);
    }
}

public class Main {
    public static void main(String[] args) {
        StringBuilder doc = new StringBuilder();
        History history = new History();
        history.run(new TypeText(doc, "Namaste"));
        history.run(new TypeText(doc, " Ravi"));
        history.undo();
        System.out.println(doc); // Namaste
        history.redo();
        System.out.println(doc); // Namaste Ravi
    }
}`,
  },
};

export default content;
