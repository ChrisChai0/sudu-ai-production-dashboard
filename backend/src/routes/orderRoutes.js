const express = require('express');
const { verifyToken } = require('../middleware/authMiddleware');
const {
  validateListOrdersQuery,
  validateCreateOrder,
  validateUpdateOrder,
} = require('../middleware/validationMiddleware');
const {
  getOrders,
  createOrder,
  updateOrderStatus,
} = require('../controllers/orderController');

const router = express.Router();

router.use(verifyToken);

router.get('/', validateListOrdersQuery, getOrders);
router.post('/', validateCreateOrder, createOrder);
router.patch('/:id', validateUpdateOrder, updateOrderStatus);

module.exports = router;
