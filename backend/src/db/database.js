const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const { config } = require('../config/env');

let dbInstance = null;

function formatOffsetIsoDate(daysOffset) {
  const now = new Date();
  const utcDate = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + daysOffset)
  );
  return utcDate.toISOString().slice(0, 10);
}

function getSeedOrders() {
  const nowIso = new Date().toISOString();
  return [
    {
      order_code: 'ORD-1001',
      product_name: 'CNC Precision Gearbox Housing',
      quantity: 1200,
      status: 'Pending',
      due_date: formatOffsetIsoDate(1),
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      order_code: 'ORD-1002',
      product_name: 'Industrial Servo Motor Rotor',
      quantity: 650,
      status: 'In Progress',
      due_date: formatOffsetIsoDate(2),
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      order_code: 'ORD-1003',
      product_name: 'Anodized Aluminum Enclosure v4',
      quantity: 420,
      status: 'Pending',
      due_date: formatOffsetIsoDate(5),
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      order_code: 'ORD-1004',
      product_name: 'Hydraulic Manifold Valve Block',
      quantity: 180,
      status: 'In Progress',
      due_date: formatOffsetIsoDate(11),
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      order_code: 'ORD-1005',
      product_name: 'High-Temp Silicone Gasket Kit',
      quantity: 2500,
      status: 'Completed',
      due_date: formatOffsetIsoDate(-1),
      created_at: nowIso,
      updated_at: nowIso,
    },
    {
      order_code: 'ORD-1006',
      product_name: 'Carbon Fiber Robotic Arm Link',
      quantity: 60,
      status: 'Pending',
      due_date: formatOffsetIsoDate(23),
      created_at: nowIso,
      updated_at: nowIso,
    },
  ];
}

function createSchemaAndIndexes(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_code TEXT UNIQUE NOT NULL,
      product_name TEXT NOT NULL,
      quantity INTEGER NOT NULL CHECK(quantity > 0),
      status TEXT NOT NULL DEFAULT 'Pending' CHECK(status IN ('Pending', 'In Progress', 'Completed')),
      due_date TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
    CREATE INDEX IF NOT EXISTS idx_orders_due_date ON orders(due_date);
  `);
}

function seedOrdersIfEmpty(db) {
  const { count } = db.prepare('SELECT COUNT(*) AS count FROM orders').get();
  if (count > 0) {
    return;
  }

  const insertStmt = db.prepare(`
    INSERT INTO orders (order_code, product_name, quantity, status, due_date, created_at, updated_at)
    VALUES (@order_code, @product_name, @quantity, @status, @due_date, @created_at, @updated_at)
  `);

  const insertMany = db.transaction((orders) => {
    for (const order of orders) {
      insertStmt.run(order);
    }
  });

  insertMany(getSeedOrders());
}

function initDatabase(customDbPath = config.dbPath) {
  if (dbInstance) {
    return dbInstance;
  }

  if (customDbPath !== ':memory:') {
    const dir = path.dirname(customDbPath);
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new Database(customDbPath);

  if (customDbPath !== ':memory:') {
    db.pragma('journal_mode = WAL');
  }
  db.pragma('foreign_keys = ON');

  createSchemaAndIndexes(db);
  seedOrdersIfEmpty(db);

  dbInstance = db;
  return dbInstance;
}

function getDb() {
  if (!dbInstance) {
    return initDatabase();
  }
  return dbInstance;
}

function resetDatabase() {
  const db = getDb();
  db.exec("DELETE FROM orders; DELETE FROM sqlite_sequence WHERE name = 'orders';");
  seedOrdersIfEmpty(db);
}

function closeDatabase() {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

module.exports = {
  initDatabase,
  getDb,
  resetDatabase,
  closeDatabase,
};
