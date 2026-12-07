import { useState } from 'react';
import { Arrow, Btn, Controls, Log, Node, Row, Stage, useLog } from '../kit';
import type { PatternContent } from '../types';

interface Circle { id: number; x: number; y: number; r: number }

const rand = (max: number) => 1 + Math.floor(Math.random() * max);

function Demo() {
  const [rows, setRows] = useState<Circle[]>([{ id: 1, x: 10, y: 10, r: 20 }]);
  const [nextId, setNextId] = useState(2);
  const [hit, setHit] = useState<{ id: number | null; n: number }>({ id: null, n: 0 });
  const log = useLog(10);

  const touch = (id: number | null) => setHit((h) => ({ id, n: h.n + 1 }));

  const insert = () => {
    const c = { id: nextId, x: rand(50), y: rand(50), r: rand(30) };
    log.push(`circleDao.insert(new Circle(${c.x}, ${c.y}, ${c.r}))`, 'idle');
    log.push(`SQL: INSERT INTO circles (x, y, radius) VALUES (${c.x}, ${c.y}, ${c.r})`, 'ok');
    setRows([...rows, c]);
    setNextId(nextId + 1);
    touch(c.id);
  };

  const find = () => {
    const id = rand(nextId - 1);
    const c = rows.find((r) => r.id === id);
    log.push(`circleDao.findById(${id})`, 'idle');
    log.push(`SQL: SELECT id, x, y, radius FROM circles WHERE id = ${id}`, 'ok');
    log.push(c ? `Mapped row to Circle(${c.x}, ${c.y}, ${c.r})` : 'No row, returned Optional.empty()', c ? 'ok' : 'warn');
    touch(c ? id : null);
  };

  const remove = () => {
    const c = rows[rows.length - 1];
    if (!c) return log.push('Table is already empty', 'warn');
    log.push(`circleDao.delete(${c.id})`, 'idle');
    log.push(`SQL: DELETE FROM circles WHERE id = ${c.id}`, 'bad');
    setRows(rows.slice(0, -1));
    touch(null);
  };

  return (
    <Stage>
      <Row>
        <Node title="App code" pulse={hit.n || undefined} small>Works with Circle objects</Node>
        <Arrow label="method call" />
        <Node title="CircleDao" tone="active" pulse={hit.n || undefined} small>insert, findById, delete</Node>
        <Arrow label="SQL" />
        <Node title="Table: circles" tone="warn" small>{rows.length} rows</Node>
      </Row>
      <Row wrap>
        {rows.length === 0 && <Node title="(empty table)" small />}
        {rows.map((c) => (
          <Node key={c.id} title={`id ${c.id}`} tone={hit.id === c.id ? 'ok' : 'idle'} pulse={hit.id === c.id ? hit.n : undefined} small>
            x {c.x}, y {c.y}, radius {c.r}
          </Node>
        ))}
      </Row>
      <Controls>
        <Btn primary onClick={insert}>insert()</Btn>
        <Btn onClick={find}>findById()</Btn>
        <Btn onClick={remove}>delete()</Btn>
        <Btn onClick={log.clear}>Clear log</Btn>
      </Controls>
      <Log lines={log.lines} empty="Call a DAO method. The SQL it hides shows up here." />
    </Stage>
  );
}

const content: PatternContent = {
  intent: 'Hide all the code that talks to a data source behind an object with simple methods like insert, findById and delete.',
  problem: 'SQL strings, connections and row mapping are scattered across your business code. Changing a column name means hunting through many files, and you cannot test the business logic without a real database.',
  solution: 'Create one DAO interface per table or data source, with plain methods. One class implements it with JDBC or another driver and maps rows to objects. Business code only sees the interface, so you can swap the database or use a fake in tests. It comes from the classic J2EE catalog. A DAO overlaps a lot with a Repository. The difference is focus: a DAO mirrors tables and rows, while a Repository speaks in whole domain objects.',
  analogy: 'A bank teller. You ask to deposit or withdraw, and the teller deals with the vault, ledgers and forms that you never see.',
  useWhen: [
    'You want SQL and connection handling in one place, away from business logic',
    'You may switch storage, such as MySQL to PostgreSQL, or use a fake in tests',
    'Your code thinks in tables and rows, like reports and admin tools',
  ],
  avoidWhen: [
    'An ORM or Spring Data already generates this layer for you',
    'You have a rich domain model with aggregates. A Repository fits that better.',
  ],
  inTheWild: ['Jdbi SQL Object interfaces', 'MyBatis mapper interfaces', 'Android Room @Dao interfaces', 'Spring JdbcTemplate based DAO classes'],
  related: ['repository', 'facade', 'abstract-factory', 'adapter'],
  scenarios: [
    'All SQL for the circles table lives in one CircleDao class with insert, findById and delete methods, so the rest of the drawing app never builds a SQL string.',
    'In an Android app you declare an interface with @Query methods for the users table, and the library generates the code that runs the SQL and maps each row.',
  ],
  demoHint: 'Call insert, findById and delete. The app sees simple methods while the log shows the SQL the DAO hides.',
  Demo,
  code: {
    ts: `interface Circle { id?: number; x: number; y: number; radius: number }

interface Db {
  query<T>(sql: string, params: unknown[]): Promise<T[]>;
}

interface CircleDao {
  insert(c: Circle): Promise<void>;
  findById(id: number): Promise<Circle | undefined>;
  delete(id: number): Promise<void>;
}

class SqlCircleDao implements CircleDao {
  constructor(private db: Db) {}

  async insert(c: Circle) {
    await this.db.query("INSERT INTO circles (x, y, radius) VALUES ($1, $2, $3)", [c.x, c.y, c.radius]);
  }

  async findById(id: number) {
    const rows = await this.db.query<Circle>("SELECT id, x, y, radius FROM circles WHERE id = $1", [id]);
    return rows[0];
  }

  async delete(id: number) {
    await this.db.query("DELETE FROM circles WHERE id = $1", [id]);
  }
}

// Business code only knows the interface
async function addCircle(dao: CircleDao) {
  await dao.insert({ x: 10, y: 10, radius: 20 });
}`,
    java: `import java.sql.*;
import java.util.Optional;

record Circle(int id, int x, int y, int radius) {}

interface CircleDao {
    void insert(Circle c) throws SQLException;
    Optional<Circle> findById(int id) throws SQLException;
    void delete(int id) throws SQLException;
}

class JdbcCircleDao implements CircleDao {
    private final Connection conn;

    JdbcCircleDao(Connection conn) { this.conn = conn; }

    public void insert(Circle c) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement("INSERT INTO circles (x, y, radius) VALUES (?, ?, ?)")) {
            ps.setInt(1, c.x()); ps.setInt(2, c.y()); ps.setInt(3, c.radius());
            ps.executeUpdate();
        }
    }

    public Optional<Circle> findById(int id) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement("SELECT id, x, y, radius FROM circles WHERE id = ?")) {
            ps.setInt(1, id);
            ResultSet rs = ps.executeQuery();
            if (!rs.next()) return Optional.empty();
            return Optional.of(new Circle(rs.getInt("id"), rs.getInt("x"), rs.getInt("y"), rs.getInt("radius")));
        }
    }

    public void delete(int id) throws SQLException {
        try (PreparedStatement ps = conn.prepareStatement("DELETE FROM circles WHERE id = ?")) {
            ps.setInt(1, id);
            ps.executeUpdate();
        }
    }
}

public class Main {
    public static void main(String[] args) throws SQLException {
        try (Connection conn = DriverManager.getConnection("jdbc:h2:mem:shapes")) {
            CircleDao dao = new JdbcCircleDao(conn);
            dao.insert(new Circle(0, 10, 10, 20));
            System.out.println(dao.findById(1));
        }
    }
}`,
  },
};

export default content;
