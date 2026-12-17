const orderRepository = require('../repositories/orderRepository');
const { calculatePriority } = require('./priorityService');
const { STATUS_TRANSITIONS } = require('../config/env');

class NotFoundError extends Error {
  constructor(message = 'Order not found') {
    super(message);
    this.name = 'NotFoundError';
    this.statusCode = 404;
  }
}

function enrichOrderWithPriority(row) {
  const priority = calculatePriority(row.quantity, row.due_date);
  return {
    id: row.id,
    order_code: row.order_code,
    product_name: row.product_name,
    quantity: row.quantity,
    status: row.status,
    due_date: row.due_date,
    created_at: row.created_at,
    updated_at: row.updated_at,
    ...priority,
  };
}

class OrderService {
  listOrders({ status, page = 1, limit = 20 } = {}) {
    const { rows, total } = orderRepository.findAll({ status, page, limit });
    return {
      data: rows.map(enrichOrderWithPriority),
      meta: {
        total,
        page,
        limit,
      },
    };
  }

  createOrder({ productName, quantity, dueDate }) {
    const created = orderRepository.create({
      productName: productName.trim(),
      quantity: Number(quantity),
      dueDate,
      status: 'Pending',
    });

    return enrichOrderWithPriority(created);
  }

  updateOrderStatus(id, requestedStatus) {
    const existing = orderRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Order not found');
    }

    const nextStatus = requestedStatus || STATUS_TRANSITIONS[existing.status] || 'Pending';
    const updated = orderRepository.updateStatus(id, nextStatus);
    if (!updated) {
      throw new NotFoundError('Order not found');
    }

    return enrichOrderWithPriority(updated);
  }
}

module.exports = {
  OrderService: new OrderService(),
  NotFoundError,
};
