import { useRef, useState, type ReactNode } from 'react';
import { Btn, Controls, Log, Node, Stage, useLog } from '../kit';
import type { PatternContent } from '../types';

interface Emp { id: number; name: string; role: string; salary: number; reports: Emp[] }

const leaf = (id: number, name: string, role: string, salary: number): Emp => ({ id, name, role, salary, reports: [] });

const START: Emp = {
  ...leaf(1, 'Shyam', 'CEO', 50000),
  reports: [
    { ...leaf(2, 'Dhruvil', 'Head of Frontend', 45000), reports: [leaf(4, 'Jenish', 'Frontend Dev', 40000), leaf(5, 'Harsh', 'Frontend Dev', 40000)] },
    { ...leaf(3, 'Mahesh', 'Head of Backend', 30000), reports: [leaf(6, 'Mihir', 'Backend Dev', 20000), leaf(7, 'Kiran', 'Backend Dev', 20000)] },
  ],
};

const HIRES: [string, string, number][] = [['Priya', 'Developer', 25000], ['Arjun', 'Designer', 22000], ['Neha', 'Tester', 20000], ['Rohan', 'Intern', 10000]];
const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`;

const find = (e: Emp, id: number): Emp | undefined => (e.id === id ? e : e.reports.map((c) => find(c, id)).find(Boolean));
const update = (e: Emp, id: number, fn: (e: Emp) => Emp): Emp => (e.id === id ? fn(e) : { ...e, reports: e.reports.map((c) => update(c, id, fn)) });
const without = (e: Emp, id: number): Emp => ({ ...e, reports: e.reports.filter((c) => c.id !== id).map((c) => without(c, id)) });

function Demo() {
  const [root, setRoot] = useState(START);
  const [selected, setSelected] = useState(1);
  const [visited, setVisited] = useState<number[]>([]);
  const [tick, setTick] = useState(0);
  const nextId = useRef(8);
  const log = useLog();

  const hire = () => {
    const [name, role, salary] = HIRES[(nextId.current - 8) % HIRES.length];
    const id = nextId.current++;
    setRoot(update(root, selected, (e) => ({ ...e, reports: [...e.reports, leaf(id, name, role, salary)] })));
    setVisited([]);
    log.push(`Added ${name} under ${find(root, selected)?.name}. Same add() call for any node.`, 'idle');
  };

  const remove = () => {
    const e = find(root, selected);
    if (!e || selected === 1) return;
    setRoot(without(root, selected));
    setSelected(1);
    setVisited([]);
    log.push(`Removed ${e.name} and everyone under them`, 'warn');
  };

  const total = () => {
    const order: number[] = [];
    const cost = (e: Emp): number => {
      order.push(e.id);
      const sum = e.salary + e.reports.reduce((s, c) => s + cost(c), 0);
      if (e.reports.length > 0) log.push(`${e.name} adds up ${e.reports.length} reports: ${rupees(sum)}`, 'active');
      return sum;
    };
    const e = find(root, selected)!;
    const sum = cost(e);
    setVisited(order);
    setTick((t) => t + 1);
    log.push(`getCost() on ${e.name} returns ${rupees(sum)}`, 'ok');
  };

  const render = (e: Emp, depth: number): ReactNode => (
    <div key={e.id} style={{ marginLeft: depth * 24 }}>
      <button type="button" className="node-btn" aria-pressed={selected === e.id} onClick={() => setSelected(e.id)}>
        <Node title={`${e.name}, ${e.role}`} tone={selected === e.id ? 'active' : visited.includes(e.id) ? 'ok' : 'idle'} pulse={visited.includes(e.id) ? tick : undefined} small>
          {rupees(e.salary)}, {e.reports.length === 0 ? 'leaf' : `team of ${e.reports.length}`}
        </Node>
      </button>
      {e.reports.map((c) => render(c, depth + 1))}
    </div>
  );

  return (
    <Stage>
      <div>{render(root, 0)}</div>
      <Controls>
        <Btn primary onClick={total}>Total cost of selected</Btn>
        <Btn onClick={hire}>Add report under selected</Btn>
        <Btn onClick={remove} disabled={selected === 1}>Remove selected</Btn>
        <Btn onClick={log.clear}>Clear log</Btn>
      </Controls>
      <Log lines={log.lines} />
    </Stage>
  );
}

const content: PatternContent = {
  aka: ['Part and whole', 'Object tree'],
  intent: 'Arrange objects in a tree and let callers treat a single item and a whole group the same way.',
  problem: 'You need the salary cost of a team. A team has people, and some of those people lead their own teams. Without a shared interface, your code is full of "is this a person or a team?" checks and nested loops that break when the tree gets one level deeper.',
  solution: 'Give single items and groups the same interface, like getCost(). A single employee returns their own salary. A manager returns their salary plus getCost() of each report. The caller just asks the top node and recursion does the rest.',
  analogy: 'A company org chart. Ask the CEO for the total salary bill and each head asks their own team, all the way down. You ask one question at the top and get one answer.',
  useWhen: [
    'Your data is naturally a tree, like folders, menus, org charts or UI layouts',
    'Callers should not care whether they hold one item or a group',
    'You want to run the same operation over a whole branch with one call',
  ],
  avoidWhen: [
    'The structure is flat and will never nest',
    'Leaves and groups need very different operations, so a shared interface would be forced',
  ],
  inTheWild: ['The browser DOM, where an element and its children share the Node interface', 'React components, where a component renders other components', 'java.awt Container, which is itself a Component', 'File systems, where a folder holds files and other folders'],
  related: ['decorator', 'iterator', 'visitor'],
  scenarios: [
    'A file manager must show the size of any item. A file knows its own size and a folder must add up everything inside it, including sub folders, through the same size() call.',
    'A restaurant menu has dishes and sub menus like Starters and Desserts. Printing or pricing should work the same on one dish or on a whole section.',
  ],
  demoHint: 'Select any person, add reports under them, then ask for the total cost. It works the same on a leaf or a whole team.',
  Demo,
  code: {
    ts: `interface OrgUnit {
  getCost(): number;
}

class Employee implements OrgUnit {
  constructor(public name: string, private salary: number) {}
  getCost() {
    return this.salary;
  }
}

class Manager implements OrgUnit {
  private reports: OrgUnit[] = [];
  constructor(public name: string, private salary: number) {}

  add(unit: OrgUnit) {
    this.reports.push(unit);
    return this;
  }

  getCost(): number {
    return this.salary + this.reports.reduce((sum, r) => sum + r.getCost(), 0);
  }
}

const frontend = new Manager("Dhruvil", 45000)
  .add(new Employee("Jenish", 40000))
  .add(new Employee("Harsh", 40000));

const ceo = new Manager("Shyam", 50000)
  .add(frontend)
  .add(new Employee("Mahesh", 30000));

console.log(ceo.getCost());      // 205000
console.log(frontend.getCost()); // 125000`,
    java: `import java.util.ArrayList;
import java.util.List;

class Employee {
    private final String name;
    private final String role;
    private final int salary;
    private final List<Employee> reports = new ArrayList<>();

    Employee(String name, String role, int salary) {
        this.name = name;
        this.role = role;
        this.salary = salary;
    }

    Employee add(Employee e) { reports.add(e); return this; }

    int totalCost() {
        return salary + reports.stream().mapToInt(Employee::totalCost).sum();
    }

    void print(String indent) {
        System.out.println(indent + name + " (" + role + ")");
        reports.forEach(r -> r.print(indent + "  "));
    }
}

public class Main {
    public static void main(String[] args) {
        Employee frontend = new Employee("Dhruvil", "Head of Frontend", 45000)
            .add(new Employee("Jenish", "Frontend Dev", 40000))
            .add(new Employee("Harsh", "Frontend Dev", 40000));
        Employee backend = new Employee("Mahesh", "Head of Backend", 30000)
            .add(new Employee("Mihir", "Backend Dev", 20000));
        Employee ceo = new Employee("Shyam", "CEO", 50000).add(frontend).add(backend);

        ceo.print("");
        System.out.println("Total cost: " + ceo.totalCost());
    }
}`,
  },
};

export default content;
