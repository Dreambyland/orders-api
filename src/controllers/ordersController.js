const Order = require('../models/order');

// Create a new order
const createOrder = (req, res) => {
  try {
    const orderData = {
      customer_name: req.body.customer_name,
      customer_email: req.body.customer_email,
      total_amount: req.body.total_amount,
      items: req.body.items,
      shipping_address: req.body.shipping_address,
      status: req.body.status || 'pending'
    };

    const order = Order.create(orderData);

    res.status(201).json({
      success: true,
      message: 'Order created successfully',
      data: order
    });
  } catch (error) {
    console.error('Error creating order:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create order',
      error: error.message
    });
  }
};

// Get all orders with pagination and filtering
const getOrders = (req, res) => {
  try {
    const options = {
      page: parseInt(req.query.page) || 1,
      limit: parseInt(req.query.limit) || 10,
      status: req.query.status,
      min_amount: req.query.min_amount ? parseFloat(req.query.min_amount) : undefined,
      max_amount: req.query.max_amount ? parseFloat(req.query.max_amount) : undefined,
      start_date: req.query.start_date,
      end_date: req.query.end_date,
      sort_by: req.query.sort_by || 'created_at',
      sort_order: req.query.sort_order || 'DESC'
    };

    const result = Order.findAll(options);

    res.status(200).json({
      success: true,
      message: 'Orders retrieved successfully',
      ...result
    });
  } catch (error) {
    console.error('Error fetching orders:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch orders',
      error: error.message
    });
  }
};

// Get a single order by ID
const getOrderById = (req, res) => {
  try {
    const { id } = req.params;
    const order = Order.findById(parseInt(id));

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Order retrieved successfully',
      data: order
    });
  } catch (error) {
    console.error('Error fetching order:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch order',
      error: error.message
    });
  }
};

// Update an order
const updateOrder = (req, res) => {
  try {
    const { id } = req.params;

    // Check if order exists
    const existingOrder = Order.findById(parseInt(id));
    if (!existingOrder) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    const updates = {};
    const allowedUpdates = ['customer_name', 'customer_email', 'status', 'total_amount', 'items', 'shipping_address'];

    allowedUpdates.forEach(field => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    const updatedOrder = Order.update(parseInt(id), updates);

    res.status(200).json({
      success: true,
      message: 'Order updated successfully',
      data: updatedOrder
    });
  } catch (error) {
    console.error('Error updating order:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update order',
      error: error.message
    });
  }
};

// Delete an order
const deleteOrder = (req, res) => {
  try {
    const { id } = req.params;

    const deleted = Order.delete(parseInt(id));

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Order deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting order:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete order',
      error: error.message
    });
  }
};

// Get order statistics
const getOrderStats = (req, res) => {
  try {
    const stats = Order.getStats();

    res.status(200).json({
      success: true,
      message: 'Order statistics retrieved successfully',
      data: stats
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch order statistics',
      error: error.message
    });
  }
};

module.exports = {
  createOrder,
  getOrders,
  getOrderById,
  updateOrder,
  deleteOrder,
  getOrderStats
};
