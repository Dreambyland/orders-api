const request = require('supertest');
const { app, initializeDatabase } = require('../src/index');
const Order = require('../src/models/order');
const { closeDatabase, resetDatabase } = require('../src/db/database');

// Sample order data for testing
const validOrder = {
  customer_name: 'Test Customer',
  customer_email: 'test@example.com',
  total_amount: 99.99,
  items: [
    { name: 'Test Product', quantity: 2, price: 49.99 }
  ],
  shipping_address: '123 Test Street, Test City, TS 12345'
};

// Setup and teardown
beforeAll(async () => {
  await initializeDatabase();
});

beforeEach(() => {
  resetDatabase();
});

afterAll(() => {
  closeDatabase();
});

// ==================== CREATE ORDER TESTS ====================

describe('POST /api/orders', () => {
  // Test 1: Create order with valid data
  test('should create a new order with valid data', async () => {
    const response = await request(app)
      .post('/api/orders')
      .send(validOrder)
      .expect(201);

    expect(response.body.success).toBe(true);
    expect(response.body.data).toHaveProperty('id');
    expect(response.body.data.customer_name).toBe(validOrder.customer_name);
    expect(response.body.data.customer_email).toBe(validOrder.customer_email);
    expect(response.body.data.status).toBe('pending');
  });

  // Test 2: Create order with custom status
  test('should create order with specified status', async () => {
    const orderWithStatus = { ...validOrder, status: 'processing' };

    const response = await request(app)
      .post('/api/orders')
      .send(orderWithStatus)
      .expect(201);

    expect(response.body.data.status).toBe('processing');
  });

  // Test 3: Fail to create order with missing required fields
  test('should return 400 when required fields are missing', async () => {
    const response = await request(app)
      .post('/api/orders')
      .send({ customer_name: 'Test' })
      .expect(400);

    expect(response.body.success).toBe(false);
    expect(response.body.errors).toBeDefined();
  });

  // Test 4: Fail with invalid email format
  test('should return 400 for invalid email format', async () => {
    const invalidOrder = { ...validOrder, customer_email: 'invalid-email' };

    const response = await request(app)
      .post('/api/orders')
      .send(invalidOrder)
      .expect(400);

    expect(response.body.errors).toContainEqual(
      expect.objectContaining({ field: 'customer_email' })
    );
  });

  // Test 5: Fail with negative total amount
  test('should return 400 for negative total amount', async () => {
    const invalidOrder = { ...validOrder, total_amount: -50 };

    const response = await request(app)
      .post('/api/orders')
      .send(invalidOrder)
      .expect(400);

    expect(response.body.success).toBe(false);
  });
});

// ==================== GET ORDERS (PAGINATION) TESTS ====================

describe('GET /api/orders - Pagination', () => {
  beforeEach(() => {
    // Seed 25 orders for pagination tests
    for (let i = 0; i < 25; i++) {
      Order.create({
        customer_name: `Customer ${i + 1}`,
        customer_email: `customer${i + 1}@test.com`,
        total_amount: (i + 1) * 10,
        items: [{ name: 'Product', quantity: 1, price: (i + 1) * 10 }],
        shipping_address: `${i + 1} Test Street, City, ST 12345`,
        status: i % 2 === 0 ? 'pending' : 'delivered'
      });
    }
  });

  // Test 6: Get orders with default pagination
  test('should return orders with default pagination (page 1, limit 10)', async () => {
    const response = await request(app)
      .get('/api/orders')
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.data).toHaveLength(10);
    expect(response.body.pagination.current_page).toBe(1);
    expect(response.body.pagination.per_page).toBe(10);
    expect(response.body.pagination.total_items).toBe(25);
    expect(response.body.pagination.total_pages).toBe(3);
  });

  // Test 7: Get orders with custom page and limit
  test('should return correct page with custom pagination', async () => {
    const response = await request(app)
      .get('/api/orders?page=2&limit=5')
      .expect(200);

    expect(response.body.data).toHaveLength(5);
    expect(response.body.pagination.current_page).toBe(2);
    expect(response.body.pagination.per_page).toBe(5);
    expect(response.body.pagination.has_next).toBe(true);
    expect(response.body.pagination.has_prev).toBe(true);
  });

  // Test 8: Get last page of orders
  test('should return correct data for last page', async () => {
    const response = await request(app)
      .get('/api/orders?page=3&limit=10')
      .expect(200);

    expect(response.body.data).toHaveLength(5);
    expect(response.body.pagination.has_next).toBe(false);
    expect(response.body.pagination.has_prev).toBe(true);
  });

  // Test 9: Return empty array for page beyond data
  test('should return empty array for page beyond data', async () => {
    const response = await request(app)
      .get('/api/orders?page=100&limit=10')
      .expect(200);

    expect(response.body.data).toHaveLength(0);
    expect(response.body.pagination.total_items).toBe(25);
  });
});

// ==================== GET ORDERS (FILTERING) TESTS ====================

describe('GET /api/orders - Filtering', () => {
  beforeEach(() => {
    // Create orders with varied data for filtering tests
    const orders = [
      { ...validOrder, customer_name: 'Alice', status: 'pending', total_amount: 50 },
      { ...validOrder, customer_name: 'Bob', status: 'shipped', total_amount: 150 },
      { ...validOrder, customer_name: 'Charlie', status: 'delivered', total_amount: 250 },
      { ...validOrder, customer_name: 'Diana', status: 'pending', total_amount: 350 },
      { ...validOrder, customer_name: 'Eve', status: 'cancelled', total_amount: 450 }
    ];

    orders.forEach(order => Order.create(order));
  });

  // Test 10: Filter by status
  test('should filter orders by status', async () => {
    const response = await request(app)
      .get('/api/orders?status=pending')
      .expect(200);

    expect(response.body.data).toHaveLength(2);
    response.body.data.forEach(order => {
      expect(order.status).toBe('pending');
    });
  });

  // Test 11: Filter by amount range
  test('should filter orders by amount range', async () => {
    const response = await request(app)
      .get('/api/orders?min_amount=100&max_amount=300')
      .expect(200);

    expect(response.body.data).toHaveLength(2);
    response.body.data.forEach(order => {
      expect(order.total_amount).toBeGreaterThanOrEqual(100);
      expect(order.total_amount).toBeLessThanOrEqual(300);
    });
  });

  // Test 12: Combine multiple filters
  test('should combine status and amount filters', async () => {
    const response = await request(app)
      .get('/api/orders?status=pending&min_amount=100')
      .expect(200);

    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].status).toBe('pending');
    expect(response.body.data[0].total_amount).toBeGreaterThanOrEqual(100);
  });
});

// ==================== GET SINGLE ORDER TESTS ====================

describe('GET /api/orders/:id', () => {
  // Test 13: Get existing order by ID
  test('should return order by ID', async () => {
    const created = Order.create(validOrder);

    const response = await request(app)
      .get(`/api/orders/${created.id}`)
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.data.id).toBe(created.id);
  });

  // Test 14: Return 404 for non-existent order
  test('should return 404 for non-existent order', async () => {
    const response = await request(app)
      .get('/api/orders/99999')
      .expect(404);

    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe('Order not found');
  });
});

// ==================== UPDATE ORDER TESTS ====================

describe('PUT /api/orders/:id', () => {
  // Test 15: Update order status
  test('should update order status', async () => {
    const created = Order.create(validOrder);

    const response = await request(app)
      .put(`/api/orders/${created.id}`)
      .send({ status: 'shipped' })
      .expect(200);

    expect(response.body.data.status).toBe('shipped');
  });

  // Test 16: Update multiple fields
  test('should update multiple order fields', async () => {
    const created = Order.create(validOrder);

    const response = await request(app)
      .put(`/api/orders/${created.id}`)
      .send({
        customer_name: 'Updated Name',
        total_amount: 199.99
      })
      .expect(200);

    expect(response.body.data.customer_name).toBe('Updated Name');
    expect(response.body.data.total_amount).toBe(199.99);
  });
});

// ==================== DELETE ORDER TESTS ====================

describe('DELETE /api/orders/:id', () => {
  // Test 17: Delete existing order
  test('should delete an existing order', async () => {
    const created = Order.create(validOrder);

    const response = await request(app)
      .delete(`/api/orders/${created.id}`)
      .expect(200);

    expect(response.body.success).toBe(true);

    // Verify deletion
    await request(app)
      .get(`/api/orders/${created.id}`)
      .expect(404);
  });

  // Test 18: Return 404 when deleting non-existent order
  test('should return 404 when deleting non-existent order', async () => {
    const response = await request(app)
      .delete('/api/orders/99999')
      .expect(404);

    expect(response.body.success).toBe(false);
  });
});

// ==================== EDGE CASES & SECURITY TESTS ====================

describe('Edge Cases and Security', () => {
  // Test 19: Handle invalid order ID format
  test('should return 400 for invalid order ID format', async () => {
    const response = await request(app)
      .get('/api/orders/invalid')
      .expect(400);

    expect(response.body.success).toBe(false);
  });

  // Test 20: Validate limit parameter bounds
  test('should reject limit exceeding maximum', async () => {
    const response = await request(app)
      .get('/api/orders?limit=500')
      .expect(400);

    expect(response.body.errors).toContainEqual(
      expect.objectContaining({ field: 'limit' })
    );
  });

  // Test 21: Handle empty items array
  test('should reject order with empty items array', async () => {
    const emptyItemsOrder = { ...validOrder, items: [] };

    const response = await request(app)
      .post('/api/orders')
      .send(emptyItemsOrder)
      .expect(400);

    expect(response.body.success).toBe(false);
  });

  // Test 22: SQL injection prevention in sort_by
  test('should safely handle SQL injection attempt in sort_by', async () => {
    Order.create(validOrder);

    const response = await request(app)
      .get('/api/orders?sort_by=id;DROP TABLE orders;--')
      .expect(400);

    // Verify orders table still exists
    const checkResponse = await request(app)
      .get('/api/orders')
      .expect(200);

    expect(checkResponse.body.success).toBe(true);
  });

  // Test 23: Handle very long customer name
  test('should reject customer name exceeding max length', async () => {
    const longNameOrder = {
      ...validOrder,
      customer_name: 'A'.repeat(150)
    };

    const response = await request(app)
      .post('/api/orders')
      .send(longNameOrder)
      .expect(400);

    expect(response.body.success).toBe(false);
  });
});

// ==================== STATISTICS TESTS ====================

describe('GET /api/orders/stats', () => {
  // Test 24: Get order statistics
  test('should return order statistics', async () => {
    Order.create({ ...validOrder, status: 'pending', total_amount: 100 });
    Order.create({ ...validOrder, status: 'delivered', total_amount: 200 });

    const response = await request(app)
      .get('/api/orders/stats')
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.data.total_orders).toBe(2);
    expect(response.body.data.total_revenue).toBe(300);
    expect(response.body.data.pending_orders).toBe(1);
    expect(response.body.data.delivered_orders).toBe(1);
  });

  // Test 25: Statistics with no orders
  test('should return zero statistics when no orders exist', async () => {
    const response = await request(app)
      .get('/api/orders/stats')
      .expect(200);

    expect(response.body.data.total_orders).toBe(0);
    expect(response.body.data.total_revenue).toBeNull();
  });
});
