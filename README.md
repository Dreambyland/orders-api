# Orders Management API

A RESTful API for managing orders with pagination, filtering, and full CRUD operations. Built with Node.js, Express, and SQLite.

## Features

- **CRUD Operations**: Create, Read, Update, Delete orders
- **Pagination**: Configurable page size with navigation info
- **Filtering**: Filter by status, amount range, and date range
- **Sorting**: Sort by multiple fields in ascending/descending order
- **Validation**: Comprehensive input validation with detailed error messages
- **Statistics**: Order analytics and summary endpoint

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: SQLite (better-sqlite3)
- **Validation**: express-validator
- **Testing**: Jest + Supertest

## Installation

```bash
# Clone the repository
git clone <your-repo-url>
cd orders-api

# Install dependencies
npm install

# Seed the database with 50 sample orders
npm run seed

# Start the server
npm start

# Or run in development mode with auto-reload
npm run dev
```

## API Endpoints

### Base URL
```
http://localhost:3000/api/orders
```

### Health Check
```
GET /health
```

### Orders

#### Create Order
```http
POST /api/orders
Content-Type: application/json

{
  "customer_name": "John Doe",
  "customer_email": "john@example.com",
  "total_amount": 149.99,
  "items": [
    { "name": "Product A", "quantity": 2, "price": 49.99 },
    { "name": "Product B", "quantity": 1, "price": 50.01 }
  ],
  "shipping_address": "123 Main St, New York, NY 10001",
  "status": "pending"
}
```

**Response (201 Created):**
```json
{
  "success": true,
  "message": "Order created successfully",
  "data": {
    "id": 1,
    "customer_name": "John Doe",
    "customer_email": "john@example.com",
    "status": "pending",
    "total_amount": 149.99,
    "items": [...],
    "shipping_address": "123 Main St, New York, NY 10001",
    "created_at": "2024-01-15T10:30:00.000Z",
    "updated_at": "2024-01-15T10:30:00.000Z"
  }
}
```

#### Get All Orders (with Pagination & Filtering)
```http
GET /api/orders?page=1&limit=10&status=pending&min_amount=50&max_amount=500&sort_by=created_at&sort_order=DESC
```

**Query Parameters:**
| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `page` | integer | 1 | Page number (1-indexed) |
| `limit` | integer | 10 | Items per page (max: 100) |
| `status` | string | - | Filter by status: `pending`, `processing`, `shipped`, `delivered`, `cancelled` |
| `min_amount` | number | - | Minimum order amount |
| `max_amount` | number | - | Maximum order amount |
| `start_date` | ISO 8601 | - | Filter orders from this date |
| `end_date` | ISO 8601 | - | Filter orders until this date |
| `sort_by` | string | created_at | Sort field: `id`, `customer_name`, `total_amount`, `status`, `created_at` |
| `sort_order` | string | DESC | Sort direction: `ASC` or `DESC` |

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Orders retrieved successfully",
  "data": [...],
  "pagination": {
    "current_page": 1,
    "per_page": 10,
    "total_items": 50,
    "total_pages": 5,
    "has_next": true,
    "has_prev": false
  }
}
```

#### Get Single Order
```http
GET /api/orders/:id
```

#### Update Order
```http
PUT /api/orders/:id
Content-Type: application/json

{
  "status": "shipped",
  "total_amount": 199.99
}
```

#### Delete Order
```http
DELETE /api/orders/:id
```

#### Get Order Statistics
```http
GET /api/orders/stats
```

**Response:**
```json
{
  "success": true,
  "data": {
    "total_orders": 50,
    "total_revenue": 7500.50,
    "average_order_value": 150.01,
    "pending_orders": 12,
    "processing_orders": 8,
    "shipped_orders": 10,
    "delivered_orders": 15,
    "cancelled_orders": 5
  }
}
```

## Order Status Values

| Status | Description |
|--------|-------------|
| `pending` | Order received, awaiting processing |
| `processing` | Order is being prepared |
| `shipped` | Order has been shipped |
| `delivered` | Order delivered to customer |
| `cancelled` | Order was cancelled |

## Testing

```bash
# Run all tests with coverage
npm test

# Run tests in watch mode
npm run test:watch
```

### Test Coverage

The test suite includes 25 test cases covering:
- Order creation (valid/invalid data)
- Pagination (default, custom, edge cases)
- Filtering (status, amount range, combined filters)
- Single order retrieval
- Order updates
- Order deletion
- Edge cases (invalid IDs, SQL injection prevention, input limits)
- Statistics endpoint

## Project Structure

```
orders-api/
├── src/
│   ├── controllers/
│   │   └── ordersController.js    # Request handlers
│   ├── db/
│   │   └── database.js            # SQLite database setup
│   ├── middleware/
│   │   └── validators.js          # Input validation
│   ├── models/
│   │   └── order.js               # Order model & queries
│   ├── routes/
│   │   └── orders.js              # API routes
│   └── index.js                   # Express app entry point
├── seeds/
│   └── seedOrders.js              # Database seeder
├── tests/
│   └── orders.test.js             # Test suite
├── data/                          # SQLite database files
├── package.json
└── README.md
```

## Error Handling

All errors return a consistent format:

```json
{
  "success": false,
  "message": "Error description",
  "errors": [
    {
      "field": "customer_email",
      "message": "Invalid email format"
    }
  ]
}
```

## License

MIT
