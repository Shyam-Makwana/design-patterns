import { useState } from 'react';
import { Arrow, Btn, Controls, Log, Node, Row, Stage, Toggle, useLog } from '../kit';
import type { PatternContent } from '../types';

const ROUTES: Record<string, string> = { '/student': 'StudentView', '/faculty': 'FacultyView', '/timetable': 'TimetableView' };
const PATHS = ['/student', '/faculty', '/timetable', '/doctor'];
const HANDLERS = [...Object.values(ROUTES), 'NotFoundView'];

function Demo() {
  const [loggedIn, setLoggedIn] = useState(true);
  const [last, setLast] = useState<{ path: string; handler: string; n: number } | null>(null);
  const log = useLog();

  const send = (path: string) => {
    const n = (last?.n ?? 0) + 1;
    log.push(`FrontController: GET ${path} logged`, 'idle');
    if (!loggedIn) {
      log.push('FrontController: not signed in, redirect to /login. No page code ran.', 'bad');
      setLast({ path, handler: '', n });
      return;
    }
    const handler = ROUTES[path] ?? 'NotFoundView';
    log.push(`Dispatcher: ${path} mapped to ${handler}`, handler === 'NotFoundView' ? 'warn' : 'idle');
    log.push(`${handler}.show() rendered the page`, handler === 'NotFoundView' ? 'warn' : 'ok');
    setLast({ path, handler, n });
  };

  return (
    <Stage>
      <Row>
        <Node title="Request" pulse={last?.n} small>{last ? `GET ${last.path}` : 'Pick a URL'}</Node>
        <Arrow />
        <Node title="Front Controller" tone={last && !last.handler ? 'bad' : 'active'} pulse={last?.n}>
          Log, check login, then dispatch
        </Node>
        <Arrow label="dispatch" />
        <Node title="Dispatcher" pulse={last?.handler ? last.n : undefined} small>Looks up the route table</Node>
      </Row>
      <Row wrap>
        {HANDLERS.map((h) => {
          const hit = last?.handler === h;
          return (
            <Node key={h} title={h} tone={hit ? (h === 'NotFoundView' ? 'warn' : 'ok') : 'idle'} pulse={hit ? last?.n : undefined} small>
              {Object.keys(ROUTES).find((p) => ROUTES[p] === h) ?? 'Anything else'}
            </Node>
          );
        })}
      </Row>
      <Controls>
        {PATHS.map((p) => (
          <Btn key={p} primary={p === '/student'} onClick={() => send(p)}>GET {p}</Btn>
        ))}
      </Controls>
      <Controls>
        <Toggle label="User is signed in" on={loggedIn} onChange={setLoggedIn} />
        <Btn onClick={log.clear}>Clear log</Btn>
      </Controls>
      <Log lines={log.lines} />
    </Stage>
  );
}

const content: PatternContent = {
  intent: 'Send every web request through one handler that does the shared work and then dispatches to the right page or action.',
  problem: 'Each page checks login, logs the request and handles errors on its own. The same code is copied into dozens of pages, and the one page that forgets the login check becomes a security hole.',
  solution: 'One front controller receives all requests. It runs the common steps once, such as logging and authentication, then asks a dispatcher which handler owns the URL and hands the request over. Pages only contain page logic. The name comes from the classic J2EE patterns catalog, and today you mostly meet it as the router in your web framework.',
  analogy: 'The reception desk of a hospital. Everyone checks in at one counter, shows their card, and is then sent to the right department.',
  useWhen: [
    'Many pages or endpoints need the same checks before they run',
    'You want one central place to map URLs to handlers',
    'You need consistent error pages for unknown routes',
  ],
  avoidWhen: [
    'A tiny site with two static pages',
    'Your framework already gives you a router. Use it instead of writing your own.',
  ],
  inTheWild: ['Spring DispatcherServlet', 'The single index.php entry point in Laravel and Symfony', 'An Express app with one router in front of all handlers', 'ASP.NET Core routing'],
  related: ['intercepting-filter', 'mvc', 'command', 'facade'],
  scenarios: [
    'A college website must check the login and log every request in one place, then show the student page, the faculty page or a "page not found" view based on the URL.',
    'All HTTP requests to a Java web app arrive at one servlet, which looks up a URL table and calls the matching handler class.',
  ],
  demoHint: 'Send requests to different URLs. All of them pass through the front controller first. Sign out to see it stop them before any page runs.',
  Demo,
  code: {
    ts: `type View = () => void;

class Dispatcher {
  private routes = new Map<string, View>();

  add(path: string, view: View) {
    this.routes.set(path, view);
  }

  dispatch(path: string) {
    const view = this.routes.get(path) ?? (() => console.log("404: no such page"));
    view();
  }
}

class FrontController {
  constructor(private dispatcher: Dispatcher, private isSignedIn: () => boolean) {}

  handle(path: string) {
    console.log(new Date().toISOString(), "GET", path);
    if (!this.isSignedIn()) return console.log("Redirect to /login");
    this.dispatcher.dispatch(path);
  }
}

const dispatcher = new Dispatcher();
dispatcher.add("/student", () => console.log("Student page"));
dispatcher.add("/faculty", () => console.log("Faculty page"));

const app = new FrontController(dispatcher, () => true);
app.handle("/student");
app.handle("/doctor"); // 404`,
    java: `import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

interface View { void show(); }

class Dispatcher {
    private final Map<String, View> routes = new HashMap<>();
    private final View notFound = () -> System.out.println("No such page exists");

    void addRoute(String path, View view) { routes.put(path, view); }

    void dispatch(String path) { routes.getOrDefault(path, notFound).show(); }
}

class FrontController {
    private final Dispatcher dispatcher;

    FrontController(Dispatcher dispatcher) { this.dispatcher = dispatcher; }

    private boolean isAuthenticated() { return true; }

    void handle(String path) {
        System.out.println(Instant.now() + " # Page requested: " + path);
        if (isAuthenticated()) dispatcher.dispatch(path);
    }
}

public class Main {
    public static void main(String[] args) {
        Dispatcher dispatcher = new Dispatcher();
        dispatcher.addRoute("/student", () -> System.out.println("Displaying Student Page"));
        dispatcher.addRoute("/faculty", () -> System.out.println("Displaying Faculty Page"));

        FrontController app = new FrontController(dispatcher);
        app.handle("/student");
        app.handle("/doctor");
    }
}`,
  },
};

export default content;
