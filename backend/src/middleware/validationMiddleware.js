const { ORDER_STATUSES } = require('../config/env');

function isValidCalendarDate(dateStr) {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }

  const [year, month, day] = dateStr.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));

  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

function isPositiveInteger(value) {
  if (typeof value === 'number') {
    return Number.isSafeInteger(value) && value > 0;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!/^\d+$/.test(trimmed)) return false;
    const num = Number(trimmed);
    return Number.isSafeInteger(num) && num > 0;
  }
  return false;
}

function sendValidationError(res, details) {
  return res.status(400).json({
    error: 'Validation Error',
    message: details.join('; '),
    details,
  });
}

function validateListOrdersQuery(req, res, next) {
  const details = [];
  const { status, page, limit } = req.query;

  if (status !== undefined && status !== '') {
    if (!ORDER_STATUSES.includes(status)) {
      details.push(`status must be one of: ${ORDER_STATUSES.join(', ')}`);
    }
  }

  if (page !== undefined && (!/^\d+$/.test(String(page)) || Number(page) < 1)) {
    details.push('page must be a positive integer');
  }

  if (
    limit !== undefined &&
    (!/^\d+$/.test(String(limit)) || Number(limit) < 1 || Number(limit) > 100)
  ) {
    details.push('limit must be an integer between 1 and 100');
  }

  if (details.length > 0) {
    return sendValidationError(res, details);
  }

  return next();
}

function validateCreateOrder(req, res, next) {
  const details = [];
  const { productName, quantity, dueDate } = req.body || {};

  if (typeof productName !== 'string' || productName.trim().length === 0) {
    details.push('productName is required and must be a non-empty string');
  } else if (productName.trim().length > 120) {
    details.push('productName must not exceed 120 characters');
  }

  if (!isPositiveInteger(quantity)) {
    details.push('quantity must be a positive integer');
  }

  if (!isValidCalendarDate(dueDate)) {
    details.push('dueDate must be a valid calendar date in YYYY-MM-DD format');
  }

  if (details.length > 0) {
    return sendValidationError(res, details);
  }

  req.body.productName = productName.trim();
  req.body.quantity = Number(quantity);

  return next();
}

function validateUpdateOrder(req, res, next) {
  const details = [];
  const { id } = req.params;
  const { status } = req.body || {};

  if (!/^\d+$/.test(String(id)) || Number(id) < 1) {
    details.push('Order id must be a positive integer');
  }

  if (status !== undefined && !ORDER_STATUSES.includes(status)) {
    details.push(`status must be one of: ${ORDER_STATUSES.join(', ')}`);
  }

  if (details.length > 0) {
    return sendValidationError(res, details);
  }

  return next();
}

module.exports = {
  isValidCalendarDate,
  validateListOrdersQuery,
  validateCreateOrder,
  validateUpdateOrder,
};
