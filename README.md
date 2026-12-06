# Design Patterns in Java

Simple Java examples of 17 common design patterns. Each pattern has its own folder with a small runnable example and an `Output.png` showing what it prints.

## Patterns

**Creational**

| Pattern | Idea | Example in this repo |
|---|---|---|
| Abstract Factory | Create families of related objects without naming their classes | Normal and color versions of Jungle Book characters |
| Factory | Let one class decide which object to create | A shape factory that returns circles or rectangles |
| Prototype | Make new objects by copying existing ones | A cache of animals that hands out clones |
| Singleton | Allow only one instance of a class | A single shared logger |

**Structural**

| Pattern | Idea | Example in this repo |
|---|---|---|
| Adapter | Make two incompatible interfaces work together | A news channel using a weather service through an adapter |
| Composite | Treat a group of objects like a single object | A company org chart of employees |
| DAO | Keep data access separate from business logic | Saving and loading circles through a DAO |
| Decorator | Add behavior to an object at run time | Adding solid or dotted borders to shapes |
| Facade | Give a simple front to a complex system | A repair shop that fixes Android phones and iPhones |
| Proxy | Put a stand in object in front of the real one | An account proxy that passes deposits and withdrawals to the real account |

**Behavioral**

| Pattern | Idea | Example in this repo |
|---|---|---|
| Front Controller | Send every request through one handler | Routing student and faculty pages |
| Intercepting Filter | Run filters like logging and authentication before a request is handled | An auth filter and a log filter in a chain |
| Iterator | Walk through a collection without exposing how it is stored | Looping over a name repository |
| Observer | Notify listeners when something changes | A shape archiver that watches a canvas |
| Strategy | Swap an algorithm at run time | Sorting in ascending or descending order |

**Architectural**

| Pattern | Idea | Example in this repo |
|---|---|---|
| MVC | Split data, display and control logic | A student model, view and controller |

## How to run it

Each folder is a Java package, so compile and run from the repo root. For example:

```bash
javac Strategy/*.java
java Strategy.Test
```

The main class is `Test` in most folders and `Main` in Composite, Decorator, Prototype and Singleton. In Adapter it is `NewsChannel`.

## Tech used

Java
