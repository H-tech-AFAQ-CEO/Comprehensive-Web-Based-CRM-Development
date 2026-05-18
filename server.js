const express = require('express');
const path = require('path');
const helmet = require('helmet');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('./db/init');
const PDFDocument = require('pdfkit');

// Load env
require('dotenv').config();

const app = express();
const PORT = parseInt(process.env.PORT, 10) || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'nexus_crm_secret_2025_change_in_prod';
const JWT_EXPIRES = process.env.JWT_EXPIRES_IN || '8h';

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const auth = (req, res, next) => {
  const authToken = req.headers.authorization?.split(' ')[1];
  if (!authToken) return res.status(401).json({ error: 'Unauthorized' });
  try {
    const decoded = jwt.verify(authToken, JWT_SECRET);
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
};

const role = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) return res.status(403).json({ error: 'Forbidden' });
  next();
};

// ============ AUTH ============
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user || !bcrypt.compareSync(password, user.password)) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  const token = jwt.sign(
    { id: user.id, name: user.name, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES }
  );
  res.json({
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role }
  });
});

app.get('/api/auth/me', auth, (req, res) => {
  const user = db.prepare('SELECT id, name, email, role FROM users WHERE id = ?').get(req.user.id);
  res.json(user);
});

// ============ USERS ============
app.get('/api/users', auth, role('admin'), (req, res) => {
  const users = db.prepare('SELECT id, name, email, role FROM users').all();
  res.json(users);
});

app.post('/api/users', auth, role('admin'), (req, res) => {
  const { name, email, password, role: r } = req.body;
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) return res.status(400).json({ error: 'Email exists' });
  const hash = bcrypt.hashSync(password, parseInt(process.env.BCRYPT_ROUNDS) || 10);
  const info = db.prepare('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)').run(name, email, hash, r);
  const user = db.prepare('SELECT id, name, email, role FROM users WHERE id = ?').get(info.lastInsertRowid);
  res.json(user);
});

app.put('/api/users/:id', auth, role('admin'), (req, res) => {
  const id = +req.params.id;
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  if (!user) return res.status(404).json({ error: 'Not found' });
  const { name, email, role: r, password } = req.body;
  if (name) db.prepare('UPDATE users SET name = ? WHERE id = ?').run(name, id);
  if (email) db.prepare('UPDATE users SET email = ? WHERE id = ?').run(email, id);
  if (r) db.prepare('UPDATE users SET role = ? WHERE id = ?').run(r, id);
  if (password) db.prepare('UPDATE users SET password = ? WHERE id = ?').run(bcrypt.hashSync(password, parseInt(process.env.BCRYPT_ROUNDS) || 10), id);
  const updated = db.prepare('SELECT id, name, email, role FROM users WHERE id = ?').get(id);
  res.json(updated);
});

app.delete('/api/users/:id', auth, role('admin'), (req, res) => {
  const id = +req.params.id;
  db.prepare('DELETE FROM users WHERE id = ?').run(id);
  res.json({ ok: true });
});

// ============ CUSTOMERS ============
app.get('/api/customers', auth, role('admin', 'sales'), (req, res) => {
  const customers = db.prepare('SELECT * FROM customers ORDER BY name').all();
  res.json(customers);
});

app.post('/api/customers', auth, role('admin', 'sales'), (req, res) => {
  const { name, email, phone, company, address } = req.body;
  const info = db.prepare('INSERT INTO customers (name, email, phone, company, address) VALUES (?, ?, ?, ?, ?)').run(name, email, phone, company, address);
  const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(info.lastInsertRowid);
  res.json(customer);
});

app.put('/api/customers/:id', auth, role('admin', 'sales'), (req, res) => {
  const id = +req.params.id;
  const { name, email, phone, company, address } = req.body;
  db.prepare('UPDATE customers SET name = ?, email = ?, phone = ?, company = ?, address = ? WHERE id = ?').run(name, email, phone, company, address, id);
  const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(id);
  res.json(customer);
});

app.delete('/api/customers/:id', auth, role('admin'), (req, res) => {
  db.prepare('DELETE FROM customers WHERE id = ?').run(+req.params.id);
  res.json({ ok: true });
});

// ============ PRODUCTS ============
app.get('/api/products', auth, (req, res) => {
  const products = db.prepare('SELECT id, name, sku, category, price, stock, min_stock as minStock, unit, created_at FROM products ORDER BY name').all();
  res.json(products);
});

app.post('/api/products', auth, role('admin', 'warehouse'), (req, res) => {
  const { name, sku, category, price, stock, minStock, unit } = req.body;
  const info = db.prepare('INSERT INTO products (name, sku, category, price, stock, min_stock, unit) VALUES (?, ?, ?, ?, ?, ?, ?)').run(name, sku, category, price, stock || 0, minStock || 0, unit || 'unit');
  const product = db.prepare('SELECT id, name, sku, category, price, stock, min_stock as minStock, unit, created_at FROM products WHERE id = ?').get(info.lastInsertRowid);
  res.json(product);
});

app.put('/api/products/:id', auth, role('admin', 'warehouse'), (req, res) => {
  const id = +req.params.id;
  const { name, sku, category, price, stock, minStock, unit } = req.body;
  db.prepare('UPDATE products SET name = ?, sku = ?, category = ?, price = ?, stock = ?, min_stock = ?, unit = ? WHERE id = ?').run(name, sku, category, price, stock, minStock, unit, id);
  const product = db.prepare('SELECT id, name, sku, category, price, stock, min_stock as minStock, unit, created_at FROM products WHERE id = ?').get(id);
  res.json(product);
});

app.post('/api/products/:id/adjust', auth, role('admin', 'warehouse'), (req, res) => {
  const id = +req.params.id;
  const { delta } = req.body;
  db.prepare('UPDATE products SET stock = MAX(0, stock + ?) WHERE id = ?').run(delta, id);
  const product = db.prepare('SELECT id, name, sku, category, price, stock, min_stock as minStock, unit, created_at FROM products WHERE id = ?').get(id);
  res.json(product);
});

// ============ LEADS ============
app.get('/api/leads', auth, role('admin', 'sales'), (req, res) => {
  let query = 'SELECT id, customer_id as customerId, title, value, stage, rep_id as repId, product, created_at as createdAt FROM leads';
  const params = [];
  const conditions = [];

  if (req.user.role === 'sales') {
    conditions.push('rep_id = ?');
    params.push(req.user.id);
  }
  if (req.query.stage) {
    conditions.push('stage = ?');
    params.push(req.query.stage);
  }
  if (req.query.product) {
    conditions.push('product = ?');
    params.push(req.query.product);
  }
  if (req.query.from) {
    conditions.push('created_at >= ?');
    params.push(req.query.from);
  }
  if (req.query.to) {
    conditions.push('created_at <= ?');
    params.push(req.query.to);
  }

  if (conditions.length) query += ' WHERE ' + conditions.join(' AND ');
  query += ' ORDER BY created_at DESC';

  const leads = db.prepare(query).all(...params);
  res.json(leads);
});

app.post('/api/leads', auth, role('admin', 'sales'), (req, res) => {
  const { customerId, title, value, stage, product } = req.body;
  const repId = req.user.role === 'sales' ? req.user.id : (req.body.repId || req.user.id);
  const createdAt = new Date().toISOString().split('T')[0];
  const info = db.prepare('INSERT INTO leads (customer_id, title, value, stage, rep_id, product, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)').run(customerId, title, value, stage || 'new', repId, product, createdAt);
  const lead = db.prepare('SELECT id, customer_id as customerId, title, value, stage, rep_id as repId, product, created_at as createdAt FROM leads WHERE id = ?').get(info.lastInsertRowid);
  res.json(lead);
});

app.put('/api/leads/:id', auth, role('admin', 'sales'), (req, res) => {
  const id = +req.params.id;
  const lead = db.prepare('SELECT * FROM leads WHERE id = ?').get(id);
  if (!lead) return res.status(404).json({ error: 'Not found' });
  if (req.user.role === 'sales' && lead.rep_id !== req.user.id) return res.status(403).json({ error: 'Forbidden' });
  const { customerId, title, value, stage, product } = req.body;
  db.prepare('UPDATE leads SET customer_id = ?, title = ?, value = ?, stage = ?, product = ? WHERE id = ?').run(customerId, title, value, stage, product, id);
  const updated = db.prepare('SELECT id, customer_id as customerId, title, value, stage, rep_id as repId, product, created_at as createdAt FROM leads WHERE id = ?').get(id);
  res.json(updated);
});

app.delete('/api/leads/:id', auth, role('admin'), (req, res) => {
  db.prepare('DELETE FROM leads WHERE id = ?').run(+req.params.id);
  res.json({ ok: true });
});

// ============ DASHBOARD ============
app.get('/api/dashboard/sales', auth, role('admin', 'sales'), (req, res) => {
  let leads = db.prepare('SELECT * FROM leads').all();
  if (req.user.role === 'sales') {
    leads = leads.filter(l => l.rep_id === req.user.id);
  }
  const totalPipeline = leads.reduce((s, l) => s + l.value, 0);
  const won = leads.filter(l => l.stage === 'closed_won');
  const wonValue = won.reduce((s, l) => s + l.value, 0);
  const stages = ['new', 'qualified', 'proposal', 'negotiation', 'closed_won', 'closed_lost'];
  const byStage = stages.map(stage => ({
    stage,
    count: leads.filter(l => l.stage === stage).length,
    value: leads.filter(l => l.stage === stage).reduce((s, l) => s + l.value, 0)
  }));
  const products = [...new Set(leads.map(l => l.product).filter(Boolean))];
  const byProduct = products.map(p => ({
    product: p,
    count: leads.filter(l => l.product === p).length,
    value: leads.filter(l => l.product === p).reduce((s, l) => s + l.value, 0)
  }));
  res.json({ totalPipeline, wonValue, totalLeads: leads.length, wonCount: won.length, byStage, byProduct });
});

// ============ INVENTORY ALERTS ============
app.get('/api/inventory/alerts', auth, (req, res) => {
  const alerts = db.prepare("SELECT id, name, sku, category, price, stock, min_stock as minStock, unit, created_at FROM products WHERE stock <= min_stock AND unit != 'license'").all();
  res.json(alerts);
});

// ============ INVOICES ============
app.get('/api/invoices', auth, role('admin', 'sales'), (req, res) => {
  let invoices = db.prepare('SELECT id, number, customer_id as customerId, items, subtotal, tax, total, status, created_at as createdAt, due_at as dueAt, rep_id as repId FROM invoices ORDER BY created_at DESC').all();
  if (req.user.role === 'sales') {
    invoices = invoices.filter(i => i.repId === req.user.id);
  }
  res.json(invoices);
});

app.post('/api/invoices', auth, role('admin', 'sales'), (req, res) => {
  const { customerId, items } = req.body;
  const subtotal = items.reduce((s, i) => s + i.qty * i.unitPrice, 0);
  const taxRate = parseFloat(db.prepare("SELECT value FROM settings WHERE key = 'tax_rate'").get()?.value) || 15;
  const tax = Math.round(subtotal * taxRate / 100);
  const last = db.prepare("SELECT MAX(CAST(SUBSTR(number, 5) AS INTEGER)) as n FROM invoices").get();
  const num = `INV-${String((last.n || 0) + 1).padStart(4, '0')}`;
  const today = new Date().toISOString().split('T')[0];
  const due = new Date();
  due.setDate(due.getDate() + 30);
  const dueStr = due.toISOString().split('T')[0];
  const info = db.prepare(`
    INSERT INTO invoices (number, customer_id, items, subtotal, tax, total, status, created_at, due_at, rep_id)
    VALUES (?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?)
  `).run(num, customerId, JSON.stringify(items), subtotal, tax, subtotal + tax, today, dueStr, req.user.id);
  const invoice = db.prepare('SELECT id, number, customer_id as customerId, items, subtotal, tax, total, status, created_at as createdAt, due_at as dueAt, rep_id as repId FROM invoices WHERE id = ?').get(info.lastInsertRowid);
  res.json(invoice);
});

app.put('/api/invoices/:id', auth, role('admin', 'sales'), (req, res) => {
  const id = +req.params.id;
  const inv = db.prepare('SELECT * FROM invoices WHERE id = ?').get(id);
  if (!inv) return res.status(404).json({ error: 'Not found' });
  if (req.user.role === 'sales' && inv.rep_id !== req.user.id) return res.status(403).json({ error: 'Forbidden' });
  const { status, items } = req.body;
  if (status) db.prepare("UPDATE invoices SET status = ? WHERE id = ?").run(status, id);
  if (items) {
    const subtotal = items.reduce((s, i) => s + i.qty * i.unitPrice, 0);
    const taxRate = parseFloat(db.prepare("SELECT value FROM settings WHERE key = 'tax_rate'").get()?.value) || 15;
    const tax = Math.round(subtotal * taxRate / 100);
    db.prepare('UPDATE invoices SET items = ?, subtotal = ?, tax = ?, total = ? WHERE id = ?').run(JSON.stringify(items), subtotal, tax, subtotal + tax, id);
  }
  const updated = db.prepare('SELECT id, number, customer_id as customerId, items, subtotal, tax, total, status, created_at as createdAt, due_at as dueAt, rep_id as repId FROM invoices WHERE id = ?').get(id);
  res.json(updated);
});

app.get('/api/invoices/:id/pdf', auth, role('admin', 'sales'), (req, res) => {
  const inv = db.prepare('SELECT * FROM invoices WHERE id = ?').get(+req.params.id);
  if (!inv) return res.status(404).json({ error: 'Not found' });
  const customer = db.prepare('SELECT * FROM customers WHERE id = ?').get(inv.customer_id);
  const companyName = db.prepare("SELECT value FROM settings WHERE key = 'company_name'").get()?.value || 'Nexus Technologies Ltd';
  const taxRate = db.prepare("SELECT value FROM settings WHERE key = 'tax_rate'").get()?.value || 15;
  const currency = db.prepare("SELECT value FROM settings WHERE key = 'currency'").get()?.value || 'USD';

  const doc = new PDFDocument({ margin: 50 });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="Invoice-${inv.number}.pdf"`);
  doc.pipe(res);

  doc.fontSize(20).text(companyName, { align: 'right' });
  doc.fontSize(24).text(`INVOICE ${inv.number}`, { align: 'left' });
  doc.moveDown();
  doc.fontSize(11).text(`Bill To: ${customer?.name || 'N/A'}`);
  doc.text(`Email: ${customer?.email || 'N/A'}`);
  doc.text(`Date: ${inv.created_at}  |  Due: ${inv.due_at}`);
  doc.moveDown();
  doc.fontSize(14).text('Items', { underline: true });
  doc.moveDown();

  const items = JSON.parse(inv.items);
  tableTop = doc.y;
  doc.text('Product', 50, tableTop, { width: 200, align: 'left' });
  doc.text('Qty', 270, tableTop, { width: 50, align: 'right' });
  doc.text('Unit Price', 320, tableTop, { width: 80, align: 'right' });
  doc.text('Total', 400, tableTop, { width: 80, align: 'right' });
  doc.moveDown(2);

  items.forEach(item => {
    const product = db.prepare('SELECT name FROM products WHERE id = ?').get(item.productId);
    doc.text(product?.name || `Product #${item.productId}`, 50, null, { width: 200, align: 'left' });
    doc.text(String(item.qty), 270, null, { width: 50, align: 'right' });
    doc.text(`${currency} ${item.unitPrice.toLocaleString()}`, 320, null, { width: 80, align: 'right' });
    doc.text(`${currency} ${(item.qty * item.unitPrice).toLocaleString()}`, 400, null, { width: 80, align: 'right' });
    doc.moveDown(1);
  });

  doc.moveDown(2);
  doc.text(`Subtotal: ${currency} ${inv.subtotal.toLocaleString()}`, { align: 'right' });
  doc.text(`Tax (${taxRate}%): ${currency} ${inv.tax.toLocaleString()}`, { align: 'right' });
  doc.font('Helvetica-Bold').text(`TOTAL: ${currency} ${inv.total.toLocaleString()}`, { align: 'right' });
  doc.text(`\nStatus: ${inv.status.toUpperCase()}`, { align: 'right' });

  doc.end();
});

// ============ SETTINGS ============
app.get('/api/settings', auth, (req, res) => {
  const settings = db.prepare('SELECT key, value FROM settings').all();
  const obj = {};
  settings.forEach(s => obj[s.key] = s.value);
  res.json(obj);
});

app.put('/api/settings', auth, role('admin'), (req, res) => {
  const { company_name, tax_rate, currency, company_address, company_email } = req.body;
  if (company_name !== undefined) db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('company_name', ?)").run(company_name);
  if (tax_rate !== undefined) db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('tax_rate', ?)").run(tax_rate);
  if (currency !== undefined) db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('currency', ?)").run(currency);
  if (company_address !== undefined) db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('company_address', ?)").run(company_address);
  if (company_email !== undefined) db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('company_email', ?)").run(company_email);
  const settings = db.prepare('SELECT key, value FROM settings').all();
  const obj = {};
  settings.forEach(s => obj[s.key] = s.value);
  res.json(obj);
});

// ============ STATIC FILES ============
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`\n╔══════════════════════════════════════╗`);
  console.log(`║     NEXUS CRM 2.0 — SQLite Edition   ║`);
  console.log(`╠══════════════════════════════════════╣`);
  console.log(`║  Port:          ${PORT.toString().padEnd(24)}║`);
  console.log(`║  Database:      data/nexus_crm.db     ║`);
  console.log(`║  Env:           ${(process.env.NODE_ENV || 'development').padEnd(24)}║`);
  console.log(`╚══════════════════════════════════════╝\n`);
});
