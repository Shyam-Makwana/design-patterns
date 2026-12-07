import { useState } from 'react';
import { Arrow, Btn, Controls, Log, Node, Row, Stage, Toggle, useLog } from '../kit';
import type { PatternContent } from '../types';

const MIN = 500;

function Demo() {
  const [signedIn, setSignedIn] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [balance, setBalance] = useState(5000);
  const [proxyTick, setProxyTick] = useState(0);
  const [realTick, setRealTick] = useState(0);
  const [blocked, setBlocked] = useState(false);
  const log = useLog();

  const call = (method: string, real: () => void) => {
    setProxyTick((t) => t + 1);
    log.push(`Proxy logs: Kisan called ${method}`, 'idle');
    if (!signedIn) {
      setBlocked(true);
      log.push('Proxy blocks it: not signed in. The real account is never touched.', 'bad');
      return;
    }
    setBlocked(false);
    if (!loaded) {
      setLoaded(true);
      log.push('Proxy loads the real account from the core bank on first use', 'warn');
    }
    setRealTick((t) => t + 1);
    real();
  };

  const withdraw = (amt: number) =>
    call(`withdraw(${amt})`, () => {
      if (balance - amt < MIN) log.push(`Account says: insufficient balance, keep at least ₹${MIN}`, 'bad');
      else {
        setBalance(balance - amt);
        log.push(`Account says: withdrew ₹${amt}, balance ₹${balance - amt}`, 'ok');
      }
    });

  const deposit = (amt: number) =>
    call(`deposit(${amt})`, () => {
      setBalance(balance + amt);
      log.push(`Account says: deposited ₹${amt}, balance ₹${balance + amt}`, 'ok');
    });

  return (
    <Stage>
      <Row>
        <Node title="Client: Kisan" small>Holds an Account</Node>
        <Arrow label="same interface" />
        <Node title="AccountProxy" tone={blocked ? 'bad' : 'active'} pulse={proxyTick}>
          Checks sign in, logs, loads lazily
        </Node>
        <Arrow />
        <Node title="Real account" tone={loaded ? 'ok' : 'idle'} pulse={loaded ? realTick : undefined}>
          {loaded ? `Balance ₹${balance.toLocaleString('en-IN')}` : 'Not loaded yet'}
        </Node>
      </Row>
      <Controls>
        <Btn primary onClick={() => withdraw(1000)}>Withdraw ₹1,000</Btn>
        <Btn onClick={() => deposit(2000)}>Deposit ₹2,000</Btn>
        <Toggle label="Kisan is signed in" on={signedIn} onChange={setSignedIn} />
        <Btn onClick={log.clear}>Clear log</Btn>
      </Controls>
      <Log lines={log.lines} />
    </Stage>
  );
}

const content: PatternContent = {
  aka: ['Surrogate', 'Stand in'],
  intent: 'Put a stand in object in front of a real one, with the same interface, to control access to it.',
  problem: 'Your bank account object must only be used by a signed in customer, every call must be logged, and loading it from the core bank is slow. Adding those checks inside the account class mixes security, logging and loading into business logic.',
  solution: 'Create a proxy that implements the same Account interface. Callers use the proxy as if it were the account. The proxy checks access, logs the call, creates the real account only when first needed, and then forwards the call.',
  analogy: 'A cheque or a debit card. It stands in for the cash in your account, and the bank checks your signature or PIN before any money actually moves.',
  useWhen: [
    'You need access control in front of an object (protection proxy)',
    'Creating the real object is expensive and should wait until it is used (virtual proxy)',
    'The real object lives elsewhere, like on a server, and calls must go over the network (remote proxy)',
  ],
  avoidWhen: [
    'There is nothing to control. Calling the object directly is simpler.',
    'You want to stack several new features on an object. That is what Decorator is for.',
  ],
  inTheWild: ['JavaScript Proxy objects used by Vue 3 for reactivity', 'Hibernate lazy loading proxies for entities', 'Spring AOP proxies that add @Transactional behavior', 'gRPC and Java RMI client stubs'],
  related: ['decorator', 'adapter', 'facade', 'circuit-breaker'],
  scenarios: [
    'A product page shows a 50 MB 3D model. You want a lightweight object that looks like the model but only downloads the real file when the user opens the viewer.',
    'An admin service has deleteUser(). Before any call reaches it, something with the exact same interface must check that the current user has the admin role.',
  ],
  demoHint: 'Make a few withdrawals, then sign Kisan out and try again. The proxy stops the call before it reaches the account.',
  Demo,
  code: {
    ts: `interface Account {
  withdraw(amount: number): string;
  deposit(amount: number): string;
}

class BankAccount implements Account {
  constructor(private owner: string, private balance: number) {}
  withdraw(amount: number) {
    if (this.balance - amount < 500) return "Insufficient balance";
    this.balance -= amount;
    return "Balance " + this.balance;
  }
  deposit(amount: number) {
    this.balance += amount;
    return "Balance " + this.balance;
  }
}

class AccountProxy implements Account {
  private real?: BankAccount;
  constructor(private owner: string, private isSignedIn: () => boolean) {}

  private account() {
    if (!this.isSignedIn()) throw new Error("Not signed in");
    return (this.real ??= new BankAccount(this.owner, 5000)); // lazy load
  }

  withdraw(amount: number) {
    console.log("audit: withdraw", amount);
    return this.account().withdraw(amount);
  }
  deposit(amount: number) {
    console.log("audit: deposit", amount);
    return this.account().deposit(amount);
  }
}

const acc: Account = new AccountProxy("Kisan", () => true);
console.log(acc.deposit(10000));
console.log(acc.withdraw(14600)); // Insufficient balance`,
    java: `import java.util.function.BooleanSupplier;

interface Account {
    String withdraw(double amount);
    String deposit(double amount);
}

class BankAccount implements Account {
    private double balance;
    BankAccount(double balance) { this.balance = balance; }

    public String withdraw(double amount) {
        if (balance - amount < 500) return "Error: keep at least Rs. 500";
        balance -= amount;
        return "Withdrawn, balance " + balance;
    }

    public String deposit(double amount) {
        balance += amount;
        return "Deposited, balance " + balance;
    }
}

class AccountProxy implements Account {
    private final BooleanSupplier signedIn;
    private BankAccount real;

    AccountProxy(BooleanSupplier signedIn) { this.signedIn = signedIn; }

    private Account target() {
        if (!signedIn.getAsBoolean()) throw new SecurityException("Not signed in");
        if (real == null) real = new BankAccount(500); // loaded on first use
        return real;
    }

    public String withdraw(double amount) {
        System.out.println("Audit: withdraw " + amount);
        return target().withdraw(amount);
    }

    public String deposit(double amount) {
        System.out.println("Audit: deposit " + amount);
        return target().deposit(amount);
    }
}

public class Main {
    public static void main(String[] args) {
        Account kisan = new AccountProxy(() -> true);
        System.out.println(kisan.deposit(10000));
        System.out.println(kisan.withdraw(10001));
    }
}`,
  },
};

export default content;
