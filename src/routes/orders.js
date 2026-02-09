const express = require('express');
const router = express.Router();
const ordersController = require('../controllers/ordersController');
const {
  validateCreateOrder,
  validateUpdateOrder,
  validateGetOrders,
  validateOrderId
} = require('../middleware/validators');

/**
 * @route   GET /api/orders
 * @desc    Get all orders with pagination and filtering
 * @query   page (default: 1), limit (default: 10), status, min_amount, max_amount, start_date, end_date, sort_by, sort_order
 * @access  Public
 */
router.get('/', validateGetOrders, ordersController.getOrders);

/**
 * @route   GET /api/orders/stats
 * @desc    Get order statistics
 * @access  Public
 */
router.get('/stats', ordersController.getOrderStats);

/**
 * @route   GET /api/orders/:id
 * @desc    Get a single order by ID
 * @access  Public
 */
router.get('/:id', validateOrderId, ordersController.getOrderById);

/**
 * @route   POST /api/orders
 * @desc    Create a new order
 * @access  Public
 */
router.post('/', validateCreateOrder, ordersController.createOrder);

/**
 * @route   PUT /api/orders/:id
 * @desc    Update an existing order
 * @access  Public
 */
router.put('/:id', validateUpdateOrder, ordersController.updateOrder);

/**
 * @route   DELETE /api/orders/:id
 * @desc    Delete an order
 * @access  Public
 */
router.delete('/:id', validateOrderId, ordersController.deleteOrder);

module.exports = router;
