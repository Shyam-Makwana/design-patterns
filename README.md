# Design Patterns

An interactive guide to 40 software design patterns. Each pattern has a plain explanation, a playground you can click through, and code in TypeScript and Java. There is also a quiz where you read a real situation and pick the pattern that fits.

Live: https://design-patterns.shyammakwana.com

## What is covered

* **Creational:** Simple Factory, Factory Method, Abstract Factory, Builder, Prototype, Singleton
* **Structural:** Adapter, Bridge, Composite, Decorator, Facade, Flyweight, Proxy
* **Behavioral:** Chain of Responsibility, Command, Interpreter, Iterator, Mediator, Memento, Observer, State, Strategy, Template Method, Visitor, Null Object
* **Architecture:** Model View Controller, Front Controller, Intercepting Filter, Data Access Object, Repository, Dependency Injection
* **Distributed systems:** Retry with Backoff, Circuit Breaker, Rate Limiting, Publish Subscribe, Cache Aside, CQRS, Event Sourcing, Saga, Transactional Outbox

## Java examples

I started this repo as a set of Java examples for 17 patterns. They now live in [`java/`](java), one folder per pattern, each with a small runnable program and an `Output.png` of what it prints. Compile and run from inside `java/`:

```bash
cd java
javac Strategy/*.java
java Strategy.Test
```

The main class is `Test` in most folders and `Main` in Composite, Decorator, Prototype and Singleton. In Adapter it is `NewsChannel`.

## Run the site locally

```bash
npm install
npm run dev
```

Then open http://localhost:5190. `npm run build` type checks and builds, and `npm run deploy` publishes it to Cloudflare Workers.

## How it is put together

* `src/catalog.ts` lists every pattern with its family, symbol and one line summary.
* `src/patterns/<pattern>.tsx` holds the explanation, quiz scenarios, code and playground for one pattern.
* `src/kit.tsx` has the small building blocks every playground uses, so they all look and behave the same.

## Tech used

React, TypeScript, Vite, Cloudflare Workers
