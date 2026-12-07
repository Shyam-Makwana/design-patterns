import { Fragment, useState } from 'react';
import { Arrow, Btn, Controls, Log, Node, Row, Stage, useLog, type Tone } from '../kit';
import type { PatternContent } from '../types';

type StateId = 'placed' | 'packed' | 'shipped' | 'delivered' | 'cancelled';
interface Result { to?: StateId; msg: string; tone: Tone }
interface OrderState { name: string; next: () => Result; cancel: () => Result }

// Each state object decides what the same two buttons mean, and which state comes next.
const STATES: Record<StateId, OrderState> = {
  placed: {
    name: 'PlacedState',
    next: () => ({ to: 'packed', msg: 'Packed the order.', tone: 'ok' }),
    cancel: () => ({ to: 'cancelled', msg: 'Cancelled. Full refund on the way.', tone: 'ok' }),
  },
  packed: {
    name: 'PackedState',
    next: () => ({ to: 'shipped', msg: 'Handed to the courier.', tone: 'ok' }),
    cancel: () => ({ to: 'cancelled', msg: 'Cancelled. Unpacking and refunding.', tone: 'ok' }),
  },
  shipped: {
    name: 'ShippedState',
    next: () => ({ to: 'delivered', msg: 'Delivered to Meera.', tone: 'ok' }),
    cancel: () => ({ msg: 'Too late to cancel, it is on the road. Refuse the delivery to return it.', tone: 'warn' }),
  },
  delivered: {
    name: 'DeliveredState',
    next: () => ({ msg: 'Already delivered. Nothing more to do.', tone: 'warn' }),
    cancel: () => ({ msg: 'Delivered orders cannot be cancelled. Start a return instead.', tone: 'warn' }),
  },
  cancelled: {
    name: 'CancelledState',
    next: () => ({ msg: 'A cancelled order cannot move forward.', tone: 'bad' }),
    cancel: () => ({ msg: 'Already cancelled.', tone: 'warn' }),
  },
};
const FLOW: StateId[] = ['placed', 'packed', 'shipped', 'delivered'];
const LABEL: Record<StateId, string> = { placed: 'Placed', packed: 'Packed', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled' };

function Demo() {
  const [state, setState] = useState<StateId>('placed');
  const [tick, setTick] = useState(0);
  const log = useLog();

  const press = (action: 'next' | 'cancel') => {
    const r = STATES[state][action]();
    log.push(`${STATES[state].name}.${action}(): ${r.msg}`, r.tone);
    if (r.to) setState(r.to);
    setTick((t) => t + 1);
  };

  const reached = FLOW.indexOf(state);
  const tone = (s: StateId, i: number): Tone => (s === state ? 'active' : reached > i ? 'ok' : 'idle');

  return (
    <Stage>
      <Row>
        <Node title="Order (context)" tone={state === 'cancelled' ? 'bad' : 'active'} pulse={tick}>
          Delegates to {STATES[state].name}
        </Node>
      </Row>
      <Row wrap>
        {FLOW.map((s, i) => (
          <Fragment key={s}>
            {i > 0 && <Arrow />}
            <Node title={LABEL[s]} tone={tone(s, i)} pulse={s === state ? tick : undefined} small />
          </Fragment>
        ))}
        <Node title="Cancelled" tone={state === 'cancelled' ? 'bad' : 'idle'} small />
      </Row>
      <Controls>
        <Btn primary onClick={() => press('next')}>Next step</Btn>
        <Btn onClick={() => press('cancel')}>Cancel order</Btn>
        <Btn onClick={() => { setState('placed'); log.push('New order placed.', 'idle'); }}>New order</Btn>
        <Btn onClick={log.clear}>Clear log</Btn>
      </Controls>
      <Log lines={log.lines} empty="Press the same two buttons at different stages and compare what happens." />
    </Stage>
  );
}

const content: PatternContent = {
  aka: ['Objects for states', 'State machine'],
  intent: 'Let an object change its behavior when its internal state changes, as if it switched to a different class.',
  problem: 'An online order has a Cancel button. Before shipping it refunds, after shipping it must refuse, after delivery it should suggest a return. Writing this as if and switch blocks on a status field in every method spreads the rules everywhere, and adding one new status means editing all of them.',
  solution: 'Create one class per state, each with the same methods. The order keeps a reference to its current state object and simply forwards every call to it. Each state handles the call its own way and decides which state comes next.',
  analogy: 'The same power button on your phone. When the screen is off it wakes the phone, when it is on it locks it, and when you hold it during a call it ends the call. The button never changes, the phone\'s state does.',
  useWhen: [
    'An object behaves very differently depending on its current status',
    'You have large switch or if blocks on a status field repeated across methods',
    'The rules for moving between states should live next to the states themselves',
  ],
  avoidWhen: [
    'There are only two or three states with tiny differences. A simple enum and if is fine.',
    'The states rarely change and the logic is already easy to read',
  ],
  inTheWild: [
    'TCP connection states, the classic example in the Gang of Four book',
    'XState state machines for JavaScript',
    'Spring Statemachine',
  ],
  related: ['strategy', 'singleton', 'circuit-breaker'],
  scenarios: [
    'A vending machine has one button. It asks for coins, dispenses a snack, or says sold out depending on what is happening inside, and each situation decides what the machine moves to next.',
    'A document moves from Draft to In Review to Published. The Publish button does something different at each stage, and each stage itself knows which stage follows.',
  ],
  demoHint: 'Press Cancel order at Placed, then start a new order and try it again after Shipped. Same button, different behavior.',
  Demo,
  code: {
    ts: `interface OrderState {
  next(order: Order): void;
  cancel(order: Order): void;
}

class Order {
  state: OrderState = new Placed();
  next()   { this.state.next(this); }
  cancel() { this.state.cancel(this); }
}

class Placed implements OrderState {
  next(o: Order)   { o.state = new Shipped(); console.log("Shipped"); }
  cancel(o: Order) { o.state = new Cancelled(); console.log("Cancelled, refund on the way"); }
}

class Shipped implements OrderState {
  next(o: Order) { o.state = new Delivered(); console.log("Delivered"); }
  cancel()       { console.log("Too late, it is on the road"); }
}

class Delivered implements OrderState {
  next()   { console.log("Already delivered"); }
  cancel() { console.log("Start a return instead"); }
}

class Cancelled implements OrderState {
  next()   { console.log("Order was cancelled"); }
  cancel() { console.log("Already cancelled"); }
}

const order = new Order();
order.next();   // Shipped
order.cancel(); // Too late, it is on the road
order.next();   // Delivered`,
    java: `enum OrderState {
    PLACED {
        OrderState next()   { System.out.println("Shipped"); return SHIPPED; }
        OrderState cancel() { System.out.println("Cancelled, refund on the way"); return CANCELLED; }
    },
    SHIPPED {
        OrderState next()   { System.out.println("Delivered"); return DELIVERED; }
        OrderState cancel() { System.out.println("Too late, it is on the road"); return this; }
    },
    DELIVERED {
        OrderState next()   { System.out.println("Already delivered"); return this; }
        OrderState cancel() { System.out.println("Start a return instead"); return this; }
    },
    CANCELLED {
        OrderState next()   { System.out.println("Order was cancelled"); return this; }
        OrderState cancel() { System.out.println("Already cancelled"); return this; }
    };

    abstract OrderState next();
    abstract OrderState cancel();
}

class Order {
    private OrderState state = OrderState.PLACED;

    void next()   { state = state.next(); }
    void cancel() { state = state.cancel(); }
}

public class Main {
    public static void main(String[] args) {
        Order order = new Order();
        order.next();   // Shipped
        order.cancel(); // Too late, it is on the road
        order.next();   // Delivered
    }
}`,
  },
};

export default content;
