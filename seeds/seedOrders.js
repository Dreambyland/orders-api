const { initializeDatabase, getDb, saveDatabase, resetDatabase } = require('../src/db/database');

// Sample data arrays for generating random orders
const customerNames = [
  'John Smith', 'Emma Johnson', 'Michael Brown', 'Sarah Davis', 'James Wilson',
  'Emily Taylor', 'Robert Anderson', 'Olivia Thomas', 'William Jackson', 'Sophia White',
  'David Harris', 'Isabella Martin', 'Joseph Thompson', 'Mia Garcia', 'Charles Martinez',
  'Ava Robinson', 'Daniel Clark', 'Charlotte Lewis', 'Matthew Lee', 'Amelia Walker'
];

const domains = ['gmail.com', 'yahoo.com', 'outlook.com', 'email.com', 'mail.com'];

const productNames = [
  'Wireless Mouse', 'Mechanical Keyboard', 'USB-C Hub', 'Monitor Stand', 'Webcam HD',
  'Laptop Sleeve', 'Desk Lamp', 'Mouse Pad XL', 'Cable Organizer', 'Phone Stand',
  'Bluetooth Speaker', 'External SSD', 'Headphone Stand', 'Screen Protector', 'Laptop Stand',
  'Wireless Charger', 'Smart Watch', 'Earbuds Pro', 'Power Bank', 'HDMI Cable'
];

const streetNames = [
  'Main Street', 'Oak Avenue', 'Maple Drive', 'Cedar Lane', 'Pine Road',
  'Elm Street', 'Washington Boulevard', 'Park Avenue', 'Lake View Drive', 'Sunset Boulevard'
];

const cities = [
  'New York', 'Los Angeles', 'Chicago', 'Houston', 'Phoenix',
  'Philadelphia', 'San Antonio', 'San Diego', 'Dallas', 'San Jose'
];

const states = ['NY', 'CA', 'IL', 'TX', 'AZ', 'PA', 'TX', 'CA', 'TX', 'CA'];

const statuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];

// Helper function to get random element from array
const randomElement = (arr) => arr[Math.floor(Math.random() * arr.length)];

// Helper function to generate random number in range
const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

// Helper function to generate random float with 2 decimals
const randomFloat = (min, max) => parseFloat((Math.random() * (max - min) + min).toFixed(2));

// Helper function to generate random date within last 90 days
const randomDate = () => {
  const now = new Date();
  const daysAgo = randomInt(0, 90);
  const date = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
  return date.toISOString();
};

// Generate random email from name
const generateEmail = (name) => {
  const cleanName = name.toLowerCase().replace(' ', '.');
  const domain = randomElement(domains);
  return `${cleanName}${randomInt(1, 99)}@${domain}`;
};

// Generate random address
const generateAddress = () => {
  const number = randomInt(100, 9999);
  const street = randomElement(streetNames);
  const cityIndex = randomInt(0, cities.length - 1);
  const city = cities[cityIndex];
  const state = states[cityIndex];
  const zip = randomInt(10000, 99999);
  return `${number} ${street}, ${city}, ${state} ${zip}`;
};

// Generate random order items (1-5 items per order)
const generateItems = () => {
  const itemCount = randomInt(1, 5);
  const items = [];
  const usedProducts = new Set();

  for (let i = 0; i < itemCount; i++) {
    let product;
    do {
      product = randomElement(productNames);
    } while (usedProducts.has(product));

    usedProducts.add(product);
    items.push({
      name: product,
      quantity: randomInt(1, 3),
      price: randomFloat(9.99, 199.99)
    });
  }

  return items;
};

// Calculate total from items
const calculateTotal = (items) => {
  return parseFloat(
    items.reduce((sum, item) => sum + item.price * item.quantity, 0).toFixed(2)
  );
};

// Generate a single order
const generateOrder = () => {
  const customerName = randomElement(customerNames);
  const items = generateItems();

  return {
    customer_name: customerName,
    customer_email: generateEmail(customerName),
    status: randomElement(statuses),
    total_amount: calculateTotal(items),
    items: JSON.stringify(items),
    shipping_address: generateAddress(),
    created_at: randomDate()
  };
};

// Seed the database with 50 orders
async function seedDatabase() {
  console.log('Initializing database...');
  await initializeDatabase();

  const db = getDb();

  console.log('Clearing existing orders...');
  resetDatabase();

  console.log('Seeding 50 sample orders...');

  for (let i = 0; i < 50; i++) {
    const order = generateOrder();
    db.run(`
      INSERT INTO orders (customer_name, customer_email, status, total_amount, items, shipping_address, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [
      order.customer_name,
      order.customer_email,
      order.status,
      order.total_amount,
      order.items,
      order.shipping_address,
      order.created_at
    ]);
  }

  saveDatabase();

  // Display summary
  const stats = db.exec(`
    SELECT
      COUNT(*) as total,
      COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending,
      COUNT(CASE WHEN status = 'processing' THEN 1 END) as processing,
      COUNT(CASE WHEN status = 'shipped' THEN 1 END) as shipped,
      COUNT(CASE WHEN status = 'delivered' THEN 1 END) as delivered,
      COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled,
      ROUND(SUM(total_amount), 2) as total_revenue,
      ROUND(AVG(total_amount), 2) as avg_order_value
    FROM orders
  `);

  const columns = stats[0].columns;
  const values = stats[0].values[0];
  const result = {};
  columns.forEach((col, i) => {
    result[col] = values[i];
  });

  console.log('\n=== Seeding Complete ===');
  console.log(`Total orders: ${result.total}`);
  console.log(`\nBy status:`);
  console.log(`  - Pending: ${result.pending}`);
  console.log(`  - Processing: ${result.processing}`);
  console.log(`  - Shipped: ${result.shipped}`);
  console.log(`  - Delivered: ${result.delivered}`);
  console.log(`  - Cancelled: ${result.cancelled}`);
  console.log(`\nFinancials:`);
  console.log(`  - Total Revenue: $${result.total_revenue}`);
  console.log(`  - Average Order Value: $${result.avg_order_value}`);
  console.log('\nDatabase seeded successfully!');
}

// Run seed
seedDatabase().catch(console.error);
