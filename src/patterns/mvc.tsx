import { useState } from 'react';
import { Arrow, Btn, Controls, Log, Node, Row, Stage, Toggle, useLog } from '../kit';
import type { PatternContent } from '../types';

const NAMES = ['Shyam', 'Priya', 'Arjun', 'Neha'];

interface Student { name: string; rollNo: number }

function Demo() {
  const [model, setModel] = useState<Student>({ name: 'Shyam', rollNo: 2 });
  const [tick, setTick] = useState(0);
  const [second, setSecond] = useState(false);
  const log = useLog();

  const handle = (action: string, change: (s: Student) => Student) => {
    const next = change(model);
    log.push(`Controller: ${action}`, 'idle');
    log.push(`Model: name = ${next.name}, rollNo = ${next.rollNo}`, 'warn');
    log.push(second ? 'Both views redrawn from the model' : 'View redrawn from the model', 'ok');
    setModel(next);
    setTick((t) => t + 1);
  };

  const rename = () => handle('setStudentName()', (s) => ({ ...s, name: NAMES[(NAMES.indexOf(s.name) + 1) % NAMES.length] }));
  const bump = () => handle('setStudentRollNo(+1)', (s) => ({ ...s, rollNo: s.rollNo + 1 }));
  const reset = () => handle('setStudentRollNo(1)', (s) => ({ ...s, rollNo: 1 }));

  return (
    <Stage>
      <Row>
        <Node title="Controller" tone="active" pulse={tick || undefined} small>Turns clicks into model updates</Node>
        <Arrow label="update" />
        <Node title="Model: Student" tone="warn" pulse={tick || undefined} small>
          {`{ name: "${model.name}", rollNo: ${model.rollNo} }`}
        </Node>
        <Arrow label="render" />
        <Node title="View: Card" tone="ok" pulse={tick || undefined} small>
          Student: {model.name}
          <br />
          Roll no: {model.rollNo}
        </Node>
      </Row>
      {second && (
        <Row>
          <Node title="View: Console line" tone="ok" pulse={tick || undefined} small>
            Student # Name: {model.name}, Roll No: {model.rollNo}
          </Node>
        </Row>
      )}
      <Controls>
        <Btn primary onClick={rename}>Change name</Btn>
        <Btn onClick={bump}>Roll no +1</Btn>
        <Btn onClick={reset}>Set roll no to 1</Btn>
      </Controls>
      <Controls>
        <Toggle label="Add a second view" on={second} onChange={setSecond} />
        <Btn onClick={log.clear}>Clear log</Btn>
      </Controls>
      <Log lines={log.lines} />
    </Stage>
  );
}

const content: PatternContent = {
  aka: ['MVC'],
  intent: 'Split an app into the data (Model), what the user sees (View) and the code that handles input (Controller).',
  problem: 'When one class holds the data, prints the screen and reacts to clicks, every change is risky. A new screen layout can break saving, and you cannot show the same data in two ways without copying logic.',
  solution: 'The Model holds data and rules and knows nothing about screens. The View only displays what the Model holds. The Controller takes user input, updates the Model and asks the View to refresh. Each part can change or be tested on its own.',
  analogy: 'A restaurant. The waiter (controller) takes your order to the kitchen (model), and the plated dish (view) is what you finally see. You can change the plating without retraining the cooks.',
  useWhen: [
    'The app has a user interface over data with real rules',
    'You want several views of the same data, like a table and a chart',
    'Different people work on screens and on business logic',
  ],
  avoidWhen: [
    'A tiny script or one screen tool where three layers add only ceremony',
    'Your framework already gives you a clear structure, like components with a store. Follow that instead of forcing classic MVC.',
  ],
  inTheWild: ['Spring MVC with @Controller classes and templates', 'Ruby on Rails models, views and controllers', 'ASP.NET Core MVC', 'Apple UIKit view controllers'],
  related: ['observer', 'front-controller', 'strategy', 'repository'],
  scenarios: [
    'A student portal keeps student data in one class, renders it with an HTML template, and has a separate class that handles the form submit and updates the data.',
    'You need the same sales numbers shown as a table and as a chart, and a button press should update the data once while both displays refresh.',
  ],
  demoHint: 'Press the controller buttons. Only the model changes, and the views redraw from it. Add a second view to see both update.',
  Demo,
  code: {
    ts: `class Student {
  constructor(public name: string, public rollNo: number) {}
}

class StudentView {
  show(s: Student) {
    console.log("Student # Name: " + s.name + ", Roll No: " + s.rollNo);
  }
}

class StudentController {
  constructor(private model: Student, private view: StudentView) {}

  setName(name: string) {
    this.model.name = name;
    this.render();
  }

  setRollNo(rollNo: number) {
    this.model.rollNo = rollNo;
    this.render();
  }

  render() {
    this.view.show(this.model);
  }
}

const controller = new StudentController(new Student("Shyam", 2), new StudentView());
controller.render();    // Name: Shyam, Roll No: 2
controller.setRollNo(1); // Name: Shyam, Roll No: 1`,
    java: `class Student {
    private String name;
    private int rollNo;

    Student(String name, int rollNo) { this.name = name; this.rollNo = rollNo; }

    String getName() { return name; }
    int getRollNo() { return rollNo; }
    void setName(String name) { this.name = name; }
    void setRollNo(int rollNo) { this.rollNo = rollNo; }
}

class StudentView {
    void displayDetails(String name, int rollNo) {
        System.out.println("Student # Name: " + name + ", Roll No: " + rollNo);
    }
}

class StudentController {
    private final Student model;
    private final StudentView view;

    StudentController(Student model, StudentView view) { this.model = model; this.view = view; }

    void setStudentName(String name) { model.setName(name); updateView(); }
    void setStudentRollNo(int rollNo) { model.setRollNo(rollNo); updateView(); }
    void updateView() { view.displayDetails(model.getName(), model.getRollNo()); }
}

public class Main {
    public static void main(String[] args) {
        StudentController controller = new StudentController(new Student("Shyam", 2), new StudentView());
        controller.updateView();
        controller.setStudentRollNo(1);
    }
}`,
  },
};

export default content;
