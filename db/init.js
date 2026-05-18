const Database = require('better-sqlite3');
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = process.env.DATABASE_PATH || path.join(__dirname, '..', 'data', 'nexus_crm.db');
const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('admin','sales','warehouse')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS customers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    company TEXT,
    address TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    sku TEXT UNIQUE NOT NULL,
    category TEXT NOT NULL,
    price REAL NOT NULL,
    stock INTEGER DEFAULT 0,
    min_stock INTEGER DEFAULT 0,
    unit TEXT NOT NULL DEFAULT 'unit',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS leads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    value REAL NOT NULL,
    stage TEXT NOT NULL DEFAULT 'new',
    rep_id INTEGER NOT NULL,
    product TEXT,
    created_at DATE DEFAULT (date('now')),
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
    FOREIGN KEY (rep_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS invoices (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    number TEXT UNIQUE NOT NULL,
    customer_id INTEGER NOT NULL,
    items TEXT NOT NULL,
    subtotal REAL NOT NULL,
    tax REAL NOT NULL,
    total REAL NOT NULL,
    status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','sent','paid','overdue')),
    created_at DATE DEFAULT (date('now')),
    due_at DATE,
    rep_id INTEGER NOT NULL,
    FOREIGN KEY (customer_id) REFERENCES customers(id),
    FOREIGN KEY (rep_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE INDEX IF NOT EXISTS idx_leads_rep ON leads(rep_id);
  CREATE INDEX IF NOT EXISTS idx_leads_stage ON leads(stage);
  CREATE INDEX IF NOT EXISTS idx_invoices_rep ON invoices(rep_id);
  CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);
`);

const seed = () => {
  const userCount = db.prepare('SELECT COUNT(*) as c FROM users').get();
  if (userCount.c > 0) return;

  const hash = (pw) => bcrypt.hashSync(pw, parseInt(process.env.BCRYPT_ROUNDS) || 10);

  db.prepare(`
    INSERT INTO users (id, name, email, password, role) VALUES
    (1, ?, ?, ?, 'admin'),
    (2, ?, ?, ?, 'sales'),
    (3, ?, ?, ?, 'warehouse')
  `).run(
    'Admin User', 'admin@nexus.com', hash('admin123'),
    'Sarah Chen', 'sarah@nexus.com', hash('sales123'),
    'Mike Torres', 'mike@nexus.com', hash('ware123')
  );

  db.prepare(`
    INSERT INTO customers (id, name, email, phone, company, address) VALUES
    (1, 'Apex Dynamics', 'contact@apex.com', '+1-555-0101', 'Apex Dynamics LLC', '123 Tech Blvd, Austin TX'),
    (2, 'Vortex Labs', 'hello@vortex.io', '+1-555-0202', 'Vortex Labs Inc', '456 Innovation Ave, SF CA'),
    (3, 'Stellar Corp', 'biz@stellar.co', '+1-555-0303', 'Stellar Corporation', '789 Enterprise Dr, NY NY')
  `).run();

  db.prepare(`
    INSERT INTO products (id, name, sku, category, price, stock, min_stock, unit) VALUES
    (1, 'Enterprise Suite', 'ENT-001', 'Software', 4800, 0, 0, 'license'),
    (2, 'Starter Pack', 'STR-002', 'Software', 1200, 0, 0, 'license'),
    (3, 'Pro Plan', 'PRO-003', 'Software', 2400, 0, 0, 'license'),
    (4, 'Server Hardware A', 'HW-004', 'Hardware', 3200, 14, 5, 'unit'),
    (5, 'Network Switch 24P', 'HW-005', 'Hardware', 890, 3, 5, 'unit'),
    (6, 'USB-C Dock Pro', 'ACC-006', 'Accessories', 120, 47, 10, 'unit'),
    (7, 'Cable Kit Bundle', 'ACC-007', 'Accessories', 45, 2, 15, 'unit')
  `).run();

  db.prepare(`
    INSERT INTO leads (id, customer_id, title, value, stage, rep_id, product, created_at) VALUES
    (1, 1, 'Enterprise License Deal', 48000, 'proposal', 2, 'Enterprise Suite', '2025-03-01'),
    (2, 2, 'Starter Pack Upsell', 12000, 'qualified', 2, 'Starter Pack', '2025-03-10'),
    (3, 3, 'Pro Annual Renewal', 24000, 'closed_won', 2, 'Pro Plan', '2025-02-20'),
    (4, 1, 'Add-on Module', 6500, 'new', 2, 'Add-on Module', '2025-03-15')
  `).run();

  db.prepare(`
    INSERT INTO invoices (id, number, customer_id, items, subtotal, tax, total, status, created_at, due_at, rep_id) VALUES
    (1, 'INV-0001', 3, ?, 24000, 3600, 27600, 'paid', '2025-02-25', '2025-03-25', 2),
    (2, 'INV-0002', 1, ?, 48000, 7200, 55200, 'sent', '2025-03-05', '2025-04-05', 2),
    (3, 'INV-0003', 2, ?, 3000, 450, 3450, 'draft', '2025-03-12', '2025-04-12', 2)
  `).run(
    JSON.stringify([{ productId: 3, qty: 10, unitPrice: 2400 }]),
    JSON.stringify([{ productId: 1, qty: 1, unitPrice: 48000 }]),
    JSON.stringify([
      { productId: 2, qty: 2, unitPrice: 1200 },
      { productId: 6, qty: 5, unitPrice: 120 }
    ])
  );

  const companyName = process.env.COMPANY_NAME || 'Nexus Technologies Ltd';
  const taxRate = process.env.TAX_RATE || 15;
  const currency = process.env.DEFAULT_CURRENCY || 'USD';

  db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)").run('company_name', companyName);
  db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)").run('tax_rate', taxRate);
  db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)").run('currency', currency);

  console.log('Database seeded successfully');
};

seed();
module.exports = db;
