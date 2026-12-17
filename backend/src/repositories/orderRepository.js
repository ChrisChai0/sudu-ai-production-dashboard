const crypto = require('crypto');
const { getDb } = require('../db/database');

class OrderRepository {
  findAll({ status, page = 1, limit = 20 } = {}) {
    const db = getDb();
    const whereClauses = [];
    const params = [];

    if (status) {
      whereClauses.push('status = ?');
      params.push(status);
    }

    const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';
    const offset = (page - 1) * limit;

    const totalRow = db
      .prepare(`SELECT COUNT(*) AS total FROM orders ${whereSql}`)
      .get(...params);

    const rows = db
      .prepare(
        `SELECT id, order_code, product_name, quantity, status, due_date, created_at, updated_at
         FROM orders
         ${whereSql}
         ORDER BY id DESC
         LIMIT ? OFFSET ?`
      )
      .all(...params, limit, offset);

    return {
      rows,
      total: totalRow.total,
    };
  }

  findById(id) {
    const db = getDb();
    return (
      db
        .prepare(
          `SELECT id, order_code, product_name, quantity, status, due_date, created_at, updated_at
           FROM orders
           WHERE id = ?`
        )
        .get(id) || null
    );
  }

  create({ productName, quantity, dueDate, status = 'Pending' }) {
    const db = getDb();
    const nowIso = new Date().toISOString();
    const tempCode = `TMP-${crypto.randomUUID()}`;

    const insertAndAssignCode = db.transaction(() => {
      const insertResult = db
        .prepare(
          `INSERT INTO orders (order_code, product_name, quantity, status, due_date, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .run(tempCode, productName, quantity, status, dueDate, nowIso, nowIso);

      const newId = Number(insertResult.lastInsertRowid);
      const orderCode = `ORD-${1000 + newId}`;

      db.prepare('UPDATE orders SET order_code = ? WHERE id = ?').run(orderCode, newId);

      return this.findById(newId);
    });

    return insertAndAssignCode();
  }

  updateStatus(id, status) {
    const db = getDb();
    const nowIso = new Date().toISOString();

    const result = db
      .prepare('UPDATE orders SET status = ?, updated_at = ? WHERE id = ?')
      .run(status, nowIso, id);

    if (result.changes === 0) {
      return null;
    }

    return this.findById(id);
  }
}

module.exports = new OrderRepository();
