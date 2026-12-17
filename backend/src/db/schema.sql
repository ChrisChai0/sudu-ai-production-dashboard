-- SuDu AI Production Order Dashboard - SQLite Schema & Seed Data
-- Target engine: SQLite 3 (better-sqlite3)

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

-- Scalability indexes for high-volume status filtering and due-date sorting
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_due_date ON orders(due_date);

-- Initial realistic manufacturing seed data (6 production orders)
INSERT OR IGNORE INTO orders (id, order_code, product_name, quantity, status, due_date, created_at, updated_at)
VALUES
  (1, 'ORD-1001', 'CNC Precision Gearbox Housing', 1200, 'Pending', '2026-12-17', '2026-12-15T08:00:00.000Z', '2026-12-15T08:00:00.000Z'),
  (2, 'ORD-1002', 'Industrial Servo Motor Rotor', 650, 'In Progress', '2026-12-18', '2026-12-14T09:30:00.000Z', '2026-12-15T14:15:00.000Z'),
  (3, 'ORD-1003', 'Anodized Aluminum Enclosure v4', 420, 'Pending', '2026-12-21', '2026-12-14T11:00:00.000Z', '2026-12-14T11:00:00.000Z'),
  (4, 'ORD-1004', 'Hydraulic Manifold Valve Block', 180, 'In Progress', '2026-12-27', '2026-12-13T07:45:00.000Z', '2026-12-15T10:20:00.000Z'),
  (5, 'ORD-1005', 'High-Temp Silicone Gasket Kit', 2500, 'Completed', '2026-12-15', '2026-12-10T06:00:00.000Z', '2026-12-15T17:00:00.000Z'),
  (6, 'ORD-1006', 'Carbon Fiber Robotic Arm Link', 60, 'Pending', '2027-01-08', '2026-12-16T08:10:00.000Z', '2026-12-16T08:10:00.000Z');
