const { OrderService } = require('../services/orderService');

function getOrders(req, res, next) {
  try {
    const status = req.query.status || undefined;
    const page = req.query.page ? Number(req.query.page) : 1;
    const limit = req.query.limit ? Number(req.query.limit) : 20;

    const result = OrderService.listOrders({ status, page, limit });
    return res.status(200).json(result);
  } catch (err) {
    return next(err);
  }
}

function createOrder(req, res, next) {
  try {
    const { productName, quantity, dueDate } = req.body;
    const createdOrder = OrderService.createOrder({ productName, quantity, dueDate });
    return res.status(201).json({ data: createdOrder });
  } catch (err) {
    return next(err);
  }
}

function updateOrderStatus(req, res, next) {
  try {
    const id = Number(req.params.id);
    const { status } = req.body || {};
    const updatedOrder = OrderService.updateOrderStatus(id, status);
    return res.status(200).json({ data: updatedOrder });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getOrders,
  createOrder,
  updateOrderStatus,
};
