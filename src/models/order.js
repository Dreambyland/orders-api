const { getDb, saveDatabase } = require('../db/database');

class Order {
  // Create a new order
  static create(orderData) {
    const db = getDb();
    const { customer_name, customer_email, total_amount, items, shipping_address, status = 'pending' } = orderData;

    db.run(`
      INSERT INTO orders (customer_name, customer_email, status, total_amount, items, shipping_address)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [customer_name, customer_email, status, total_amount, JSON.stringify(items), shipping_address]);

    // Get the last inserted ID
    const result = db.exec('SELECT last_insert_rowid() as id');
    const id = result[0].values[0][0];

    saveDatabase();
    return this.findById(id);
  }

  // Find order by ID
  static findById(id) {
    const db = getDb();
    const result = db.exec('SELECT * FROM orders WHERE id = ?', [id]);

    if (result.length === 0 || result[0].values.length === 0) {
      return null;
    }

    return this._rowToOrder(result[0].columns, result[0].values[0]);
  }

  // Convert row array to order object
  static _rowToOrder(columns, values) {
    const order = {};
    columns.forEach((col, i) => {
      order[col] = values[i];
    });
    order.items = JSON.parse(order.items);
    return order;
  }

  // Get all orders with pagination and filtering
  static findAll(options = {}) {
    const db = getDb();
    const {
      page = 1,
      limit = 10,
      status,
      min_amount,
      max_amount,
      start_date,
      end_date,
      sort_by = 'created_at',
      sort_order = 'DESC'
    } = options;

    // Validate sort parameters to prevent SQL injection
    const allowedSortFields = ['id', 'customer_name', 'total_amount', 'status', 'created_at'];
    const allowedSortOrders = ['ASC', 'DESC'];

    const safeSortBy = allowedSortFields.includes(sort_by) ? sort_by : 'created_at';
    const safeSortOrder = allowedSortOrders.includes(sort_order.toUpperCase()) ? sort_order.toUpperCase() : 'DESC';

    // Build WHERE clause dynamically
    const conditions = [];
    const params = [];

    if (status) {
      conditions.push('status = ?');
      params.push(status);
    }

    if (min_amount !== undefined) {
      conditions.push('total_amount >= ?');
      params.push(min_amount);
    }

    if (max_amount !== undefined) {
      conditions.push('total_amount <= ?');
      params.push(max_amount);
    }

    if (start_date) {
      conditions.push('created_at >= ?');
      params.push(start_date);
    }

    if (end_date) {
      conditions.push('created_at <= ?');
      params.push(end_date);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    // Get total count for pagination
    const countResult = db.exec(`SELECT COUNT(*) as total FROM orders ${whereClause}`, params);
    const total = countResult[0].values[0][0];

    // Calculate offset
    const offset = (page - 1) * limit;

    // Get paginated results
    const dataResult = db.exec(`
      SELECT * FROM orders
      ${whereClause}
      ORDER BY ${safeSortBy} ${safeSortOrder}
      LIMIT ? OFFSET ?
    `, [...params, limit, offset]);

    let orders = [];
    if (dataResult.length > 0 && dataResult[0].values.length > 0) {
      orders = dataResult[0].values.map(row => this._rowToOrder(dataResult[0].columns, row));
    }

    return {
      data: orders,
      pagination: {
        current_page: page,
        per_page: limit,
        total_items: total,
        total_pages: Math.ceil(total / limit),
        has_next: page * limit < total,
        has_prev: page > 1
      }
    };
  }

  // Update an order
  static update(id, updates) {
    const db = getDb();
    const allowedFields = ['customer_name', 'customer_email', 'status', 'total_amount', 'items', 'shipping_address'];
    const fieldsToUpdate = [];
    const values = [];

    for (const [key, value] of Object.entries(updates)) {
      if (allowedFields.includes(key)) {
        fieldsToUpdate.push(`${key} = ?`);
        values.push(key === 'items' ? JSON.stringify(value) : value);
      }
    }

    if (fieldsToUpdate.length === 0) {
      return this.findById(id);
    }

    fieldsToUpdate.push('updated_at = CURRENT_TIMESTAMP');

    db.run(`
      UPDATE orders
      SET ${fieldsToUpdate.join(', ')}
      WHERE id = ?
    `, [...values, id]);

    saveDatabase();
    return this.findById(id);
  }

  // Delete an order
  static delete(id) {
    const db = getDb();

    // Check if exists first
    const existing = this.findById(id);
    if (!existing) {
      return false;
    }

    db.run('DELETE FROM orders WHERE id = ?', [id]);
    saveDatabase();
    return true;
  }

  // Get order statistics
  static getStats() {
    const db = getDb();
    const result = db.exec(`
      SELECT
        COUNT(*) as total_orders,
        SUM(total_amount) as total_revenue,
        AVG(total_amount) as average_order_value,
        COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_orders,
        COUNT(CASE WHEN status = 'processing' THEN 1 END) as processing_orders,
        COUNT(CASE WHEN status = 'shipped' THEN 1 END) as shipped_orders,
        COUNT(CASE WHEN status = 'delivered' THEN 1 END) as delivered_orders,
        COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled_orders
      FROM orders
    `);

    if (result.length === 0) {
      return {
        total_orders: 0,
        total_revenue: null,
        average_order_value: null,
        pending_orders: 0,
        processing_orders: 0,
        shipped_orders: 0,
        delivered_orders: 0,
        cancelled_orders: 0
      };
    }

    const columns = result[0].columns;
    const values = result[0].values[0];
    const stats = {};
    columns.forEach((col, i) => {
      stats[col] = values[i];
    });

    return stats;
  }

  // Clear all orders (for testing)
  static clearAll() {
    const db = getDb();
    db.run('DELETE FROM orders');
    try {
      db.run('DELETE FROM sqlite_sequence WHERE name = "orders"');
    } catch (e) {
      // Ignore if sqlite_sequence doesn't exist
    }
  }
}

module.exports = Order;
