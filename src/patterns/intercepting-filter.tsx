import { useState } from 'react';
import { Arrow, Btn, Controls, Log, Node, Row, Stage, Toggle, useLog, type Tone } from '../kit';
import type { PatternContent } from '../types';

type Result = { n: number; ran: string[]; blocked: boolean };

function Demo() {
  const [logOn, setLogOn] = useState(true);
  const [authOn, setAuthOn] = useState(true);
  const [token, setToken] = useState(true);
  const [res, setRes] = useState<Result>({ n: 0, ran: [], blocked: false });
  const log = useLog(10);

  const send = (path: string) => {
    const ran: string[] = [];
    let blocked = false;
    if (logOn) {
      ran.push('log');
      log.push(`LogFilter (before): GET ${path} at ${new Date().toLocaleTimeString()}`, 'idle');
    }
    if (authOn) {
      ran.push('auth');
      if (!token) {
        blocked = true;
        log.push('AuthFilter: no token, chain stops with 401', 'bad');
      } else log.push('AuthFilter: token valid, pass it on', 'ok');
    }
    if (!blocked) {
      ran.push('target');
      log.push(`Target: ${path} page built`, 'ok');
      if (!authOn && !token) log.push('Warning: page served to a stranger because AuthFilter is off', 'warn');
    }
    if (logOn) log.push(`LogFilter (after): responded ${blocked ? 401 : 200}`, 'idle');
    setRes((r) => ({ n: r.n + 1, ran, blocked }));
  };

  const tone = (id: string, on: boolean): Tone => {
    if (!on) return 'idle';
    if (!res.ran.includes(id)) return 'active';
    return id === 'auth' && res.blocked ? 'bad' : 'ok';
  };
  const pulse = (id: string) => (res.ran.includes(id) ? res.n : undefined);

  return (
    <Stage>
      <Row>
        <Node title="Client" pulse={res.n || undefined} small>Sends request</Node>
        <Arrow />
        <Node title="LogFilter" tone={tone('log', logOn)} pulse={pulse('log')} small>{logOn ? 'On: logs before and after' : 'Off: skipped'}</Node>
        <Arrow />
        <Node title="AuthFilter" tone={tone('auth', authOn)} pulse={pulse('auth')} small>{authOn ? 'On: needs a token' : 'Off: skipped'}</Node>
        <Arrow />
        <Node title="Target" tone={res.ran.includes('target') ? 'ok' : 'idle'} pulse={pulse('target')} small>The real page</Node>
      </Row>
      <Controls>
        <Toggle label="LogFilter" on={logOn} onChange={setLogOn} />
        <Toggle label="AuthFilter" on={authOn} onChange={setAuthOn} />
        <Toggle label="Request has a token" on={token} onChange={setToken} />
      </Controls>
      <Controls>
        <Btn primary onClick={() => send('/student')}>GET /student</Btn>
        <Btn onClick={() => send('/faculty')}>GET /faculty</Btn>
        <Btn onClick={log.clear}>Clear log</Btn>
      </Controls>
      <Log lines={log.lines} />
    </Stage>
  );
}

const content: PatternContent = {
  aka: ['Filter chain', 'Middleware', 'Interceptor'],
  intent: 'Run a chain of pluggable filters on every request before it reaches the real handler, and on the response after.',
  problem: 'Every page needs logging, login checks, compression and maybe rate limits. Writing these into each handler mixes plumbing with business code, and turning one off means touching every page.',
  solution: 'Each concern becomes a small filter with one method. A filter chain runs them in order, and any filter can stop the request early, like an auth filter returning 401. You add, remove or reorder filters in configuration without touching the target. The name comes from the classic J2EE patterns catalog. Today it is middleware in Express or Koa and filters or interceptors in Spring.',
  analogy: 'Airport security. Your bag goes through the ID check, then the scanner, then the gate check. Any one of them can stop you, and the airline does not care how the checks work.',
  useWhen: [
    'The same pre and post processing applies to many requests',
    'You want to switch concerns like logging or auth on and off by configuration',
    'Order matters and should be visible in one place',
  ],
  avoidWhen: [
    'The logic belongs to only one handler. Keep it in that handler.',
    'A long chain of filters makes it hard to see why a request was rejected',
  ],
  inTheWild: ['Express and Koa middleware', 'Jakarta Servlet Filter and FilterChain', 'Spring Security filter chain', 'ASP.NET Core middleware pipeline'],
  related: ['front-controller', 'chain-of-responsibility', 'decorator', 'proxy'],
  scenarios: [
    'Every incoming HTTP request must be logged, then checked for a valid token, then gzip compressed on the way out. Each step is a separate pluggable piece configured in order around the real handlers.',
    'You add a CORS check in front of all API routes by registering it once in the server setup, without editing any route handler.',
  ],
  demoHint: 'Toggle the filters and the token, then send a request. Watch which filters run and where the chain stops.',
  Demo,
  code: {
    ts: `type Req = { path: string; token?: string };
type Next = () => void;
type Filter = (req: Req, next: Next) => void;

const logFilter: Filter = (req, next) => {
  console.log("Before", req.path);
  next();
  console.log("After", req.path);
};

const authFilter: Filter = (req, next) => {
  if (!req.token) return console.log("401 Unauthorized");
  next();
};

class FilterChain {
  private filters: Filter[] = [];

  constructor(private target: (req: Req) => void) {}

  use(f: Filter) {
    this.filters.push(f);
    return this;
  }

  handle(req: Req, i = 0): void {
    if (i === this.filters.length) return this.target(req);
    this.filters[i](req, () => this.handle(req, i + 1));
  }
}

const chain = new FilterChain((req) => console.log("Page for", req.path))
  .use(logFilter)
  .use(authFilter);

chain.handle({ path: "/student", token: "abc" });
chain.handle({ path: "/faculty" }); // stopped with 401`,
    java: `import java.util.ArrayList;
import java.util.List;

record Request(String path, String token) {}

interface Filter {
    void doFilter(Request req, FilterChain chain);
}

class FilterChain {
    private final List<Filter> filters = new ArrayList<>();
    private int index = 0;

    FilterChain add(Filter f) { filters.add(f); return this; }

    void doFilter(Request req) {
        if (index < filters.size()) filters.get(index++).doFilter(req, this);
        else System.out.println("Executing request: " + req.path());
    }
}

class LogFilter implements Filter {
    public void doFilter(Request req, FilterChain chain) {
        System.out.println("Logging request: " + req.path());
        chain.doFilter(req);
    }
}

class AuthFilter implements Filter {
    public void doFilter(Request req, FilterChain chain) {
        if (req.token() == null) { System.out.println("401 for " + req.path()); return; }
        chain.doFilter(req);
    }
}

public class Main {
    public static void main(String[] args) {
        new FilterChain().add(new LogFilter()).add(new AuthFilter()).doFilter(new Request("/student", "abc"));
        new FilterChain().add(new LogFilter()).add(new AuthFilter()).doFilter(new Request("/faculty", null));
    }
}`,
  },
};

export default content;
