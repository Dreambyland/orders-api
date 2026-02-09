const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

let db = null;
let SQL = null;

// Database file path
const dbPath = path.join(__dirname, '../../data/orders.db');

// Initialize database
async function initializeDatabase() {
  if (db) return db;

  SQL = await initSqlJs();

  // Create data directory if it doesn't exist
  const dataDir = path.join(__dirname, '../../data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  // Load existing database or create new one
  if (process.env.NODE_ENV !== 'test' && fs.existsSync(dbPath)) {
    const buffer = fs.readFileSync(dbPath);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  // Create table
  db.run(`
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'processing', 'shipped', 'delivered', 'cancelled')),
      total_amount REAL NOT NULL CHECK(total_amount >= 0),
      items TEXT NOT NULL,
      shipping_address TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Create indexes
  db.run(`CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_orders_total_amount ON orders(total_amount)`);

  return db;
}

// Save database to file
function saveDatabase() {
  if (db && process.env.NODE_ENV !== 'test') {
    const data = db.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(dbPath, buffer);
  }
}

// Get database instance
function getDb() {
  if (!db) {
    throw new Error('Database not initialized. Call initializeDatabase() first.');
  }
  return db;
}

// Close database
function closeDatabase() {
  if (db) {
    saveDatabase();
    db.close();
    db = null;
  }
}

// Reset database (for testing)
function resetDatabase() {
  if (db) {
    db.run('DELETE FROM orders');
    try {
      db.run('DELETE FROM sqlite_sequence WHERE name = "orders"');
    } catch (e) {
      // sqlite_sequence may not exist if no inserts happened
    }
  }
}

module.exports = {
  initializeDatabase,
  getDb,
  saveDatabase,
  closeDatabase,
  resetDatabase
};
