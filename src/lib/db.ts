import Database from 'better-sqlite3';
import path from 'node:path';
import fs from 'node:fs';

const DB_PATH = process.env.DATABASE_PATH || path.join(process.cwd(), 'data', 'nexus.db');

let _db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (_db) return _db;

  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  _db = new Database(DB_PATH);
  _db.pragma('journal_mode = WAL');
  _db.pragma('foreign_keys = ON');
  _db.pragma('synchronous = NORMAL');

  ensureSchema(_db);
  return _db;
}

function ensureSchema(db: Database.Database) {
  db.exec(SCHEMA_SQL);
  runMigrations(db);

  const userCount = db.prepare('SELECT COUNT(*) as n FROM users').get() as { n: number };
  if (userCount.n === 0) {
    seedDefaults(db);
  }
}

function runMigrations(db: Database.Database) {
  const cols = db.prepare("PRAGMA table_info(tables)").all() as Array<{ name: string }>;
  const has = (n: string) => cols.some((c) => c.name === n);
  if (!has('token')) try { db.exec('ALTER TABLE tables ADD COLUMN token TEXT'); } catch {}
  if (!has('call_waiter')) try { db.exec('ALTER TABLE tables ADD COLUMN call_waiter INTEGER NOT NULL DEFAULT 0'); } catch {}
  if (!has('call_at')) try { db.exec('ALTER TABLE tables ADD COLUMN call_at TEXT'); } catch {}
  const tablesNoToken = db.prepare("SELECT id FROM tables WHERE token IS NULL OR token = ''").all() as Array<{ id: number }>;
  if (tablesNoToken.length) {
    const upd = db.prepare('UPDATE tables SET token = ? WHERE id = ?');
    for (const t of tablesNoToken) {
      upd.run(Math.random().toString(36).slice(2, 10) + t.id.toString(36), t.id);
    }
  }
}

function seedDefaults(db: Database.Database) {
  const bcrypt = require('bcryptjs');
  const adminHash = bcrypt.hashSync('admin', 10);
  const opHash = bcrypt.hashSync('caixa', 10);

  db.prepare(
    `INSERT INTO users (name, username, password_hash, role, active) VALUES (?,?,?,?,1)`,
  ).run('Administrador', 'admin', adminHash, 'admin');
  db.prepare(
    `INSERT INTO users (name, username, password_hash, role, active) VALUES (?,?,?,?,1)`,
  ).run('Operador de Caixa', 'caixa', opHash, 'caixa');

  db.prepare(
    `INSERT INTO settings (key, value) VALUES (?, ?)`,
  ).run('company', JSON.stringify({
    name: 'NexusERP PDV - Demo',
    cnpj: '',
    ie: '',
    address: '',
    phone: '',
    logo: '',
  }));

  const cats = ['Mercearia', 'Bebidas', 'Padaria', 'Açougue', 'Hortifruti', 'Limpeza', 'Higiene', 'Frios', 'Diversos'];
  const insCat = db.prepare('INSERT INTO categories (name) VALUES (?)');
  cats.forEach((c) => insCat.run(c));

  const insProd = db.prepare(`
    INSERT INTO products (name, sku, barcode, category_id, unit, cost_price, sale_price, stock, min_stock, ncm, active)
    VALUES (?,?,?,?,?,?,?,?,?,?,1)
  `);
  const sample: Array<[string, string, string, number, string, number, number, number, number, string]> = [
    ['Coca-Cola 2L', 'COC2L', '7894900011517', 2, 'UN', 7.5, 12.9, 48, 12, '22021000'],
    ['Pão Francês kg', 'PAO-FR', '2000000000017', 3, 'KG', 8.0, 18.9, 25, 5, '19059090'],
    ['Arroz 5kg Tio João', 'ARZ5', '7896006711018', 1, 'UN', 18.5, 27.9, 36, 10, '10063021'],
    ['Feijão Carioca 1kg', 'FEIJ1', '7896006782018', 1, 'UN', 6.9, 9.9, 60, 15, '07133390'],
    ['Leite Integral 1L', 'LEI1L', '7891000100103', 8, 'UN', 4.2, 6.5, 80, 20, '04012010'],
    ['Cerveja Heineken 350ml', 'HEI350', '7896045504084', 2, 'UN', 4.0, 7.5, 120, 24, '22030000'],
    ['Detergente Ypê 500ml', 'YPE5', '7896098900116', 6, 'UN', 2.1, 3.5, 70, 12, '34022000'],
    ['Sabonete Dove', 'DOV-S', '7891150022355', 7, 'UN', 2.5, 4.9, 50, 10, '34011110'],
    ['Filé de Frango kg', 'FILE-F', '2000000000024', 4, 'KG', 13.0, 21.9, 18, 5, '02071400'],
    ['Banana Prata kg', 'BAN-P', '2000000000031', 5, 'KG', 2.5, 5.9, 35, 8, '08039000'],
    ['Presunto Sadia 100g', 'PRES1', '7893000027916', 8, 'UN', 4.5, 7.9, 24, 6, '16024100'],
    ['Açúcar Refinado 1kg', 'ACU1', '7891910000197', 1, 'UN', 3.2, 4.9, 90, 20, '17019900'],
    ['Café Pilão 500g', 'CAF5', '7891150034570', 1, 'UN', 12.0, 18.9, 45, 10, '09011100'],
    ['Refrigerante Guaraná 2L', 'GUA2L', '7891991010917', 2, 'UN', 5.5, 9.9, 60, 12, '22021000'],
    ['Bolo de Chocolate fatia', 'BOL-CH', '2000000000048', 3, 'UN', 3.0, 7.0, 12, 4, '19059090'],
  ];
  sample.forEach((s) => insProd.run(...s));

  db.prepare(`INSERT INTO customers (name, document, phone, email, credit_limit) VALUES (?,?,?,?,?)`)
    .run('Cliente Padrão', '', '', '', 0);
}

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('admin','gerente','caixa','estoque','financeiro','garcom','cozinha')),
  active INTEGER NOT NULL DEFAULT 1,
  permissions TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  expires_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT
);

CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  parent_id INTEGER,
  FOREIGN KEY (parent_id) REFERENCES categories(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS suppliers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  document TEXT,
  ie TEXT,
  email TEXT,
  phone TEXT,
  address TEXT,
  notes TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  description TEXT,
  sku TEXT UNIQUE,
  barcode TEXT,
  category_id INTEGER,
  supplier_id INTEGER,
  unit TEXT DEFAULT 'UN',
  cost_price REAL DEFAULT 0,
  sale_price REAL DEFAULT 0,
  stock REAL DEFAULT 0,
  min_stock REAL DEFAULT 0,
  location TEXT,
  ncm TEXT,
  cest TEXT,
  cfop TEXT,
  cst TEXT,
  expires_at TEXT,
  batch TEXT,
  image TEXT,
  composite INTEGER DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
  FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_products_barcode ON products(barcode);
CREATE INDEX IF NOT EXISTS idx_products_name ON products(name);

CREATE TABLE IF NOT EXISTS product_recipe (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  parent_id INTEGER NOT NULL,
  child_id INTEGER NOT NULL,
  quantity REAL NOT NULL,
  FOREIGN KEY (parent_id) REFERENCES products(id) ON DELETE CASCADE,
  FOREIGN KEY (child_id) REFERENCES products(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS customers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  document TEXT,
  email TEXT,
  phone TEXT,
  birthday TEXT,
  address TEXT,
  credit_limit REAL DEFAULT 0,
  credit_balance REAL DEFAULT 0,
  loyalty_points INTEGER DEFAULT 0,
  cashback REAL DEFAULT 0,
  notes TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS cash_registers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  opened_by INTEGER,
  closed_by INTEGER,
  open_amount REAL DEFAULT 0,
  close_amount REAL,
  expected_amount REAL,
  status TEXT NOT NULL DEFAULT 'closed' CHECK(status IN ('open','closed')),
  opened_at TEXT,
  closed_at TEXT,
  notes TEXT,
  FOREIGN KEY (opened_by) REFERENCES users(id),
  FOREIGN KEY (closed_by) REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS cash_movements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  register_id INTEGER NOT NULL,
  type TEXT NOT NULL CHECK(type IN ('sangria','suprimento','venda','estorno')),
  amount REAL NOT NULL,
  description TEXT,
  user_id INTEGER,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (register_id) REFERENCES cash_registers(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS sales (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT,
  register_id INTEGER,
  user_id INTEGER NOT NULL,
  customer_id INTEGER,
  subtotal REAL NOT NULL DEFAULT 0,
  discount REAL NOT NULL DEFAULT 0,
  surcharge REAL NOT NULL DEFAULT 0,
  total REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'finalizada' CHECK(status IN ('rascunho','finalizada','cancelada')),
  fiscal_doc TEXT,
  fiscal_status TEXT,
  notes TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  cancelled_at TEXT,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (customer_id) REFERENCES customers(id),
  FOREIGN KEY (register_id) REFERENCES cash_registers(id)
);
CREATE INDEX IF NOT EXISTS idx_sales_created_at ON sales(created_at);
CREATE INDEX IF NOT EXISTS idx_sales_status ON sales(status);

CREATE TABLE IF NOT EXISTS sale_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sale_id INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  description TEXT,
  quantity REAL NOT NULL,
  unit_price REAL NOT NULL,
  discount REAL DEFAULT 0,
  total REAL NOT NULL,
  FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id)
);

CREATE TABLE IF NOT EXISTS sale_payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sale_id INTEGER NOT NULL,
  method TEXT NOT NULL CHECK(method IN ('dinheiro','pix','debito','credito','voucher','fiado')),
  amount REAL NOT NULL,
  installments INTEGER DEFAULT 1,
  authorization TEXT,
  FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS stock_movements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL,
  type TEXT NOT NULL CHECK(type IN ('entrada','saida','ajuste','perda','transferencia','venda','devolucao')),
  quantity REAL NOT NULL,
  cost REAL,
  reason TEXT,
  reference TEXT,
  user_id INTEGER,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id)
);
CREATE INDEX IF NOT EXISTS idx_stock_movements_product ON stock_movements(product_id);

CREATE TABLE IF NOT EXISTS purchases (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  supplier_id INTEGER,
  number TEXT,
  invoice_key TEXT,
  total REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'recebida' CHECK(status IN ('pendente','recebida','cancelada')),
  notes TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (supplier_id) REFERENCES suppliers(id)
);

CREATE TABLE IF NOT EXISTS purchase_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  purchase_id INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  quantity REAL NOT NULL,
  unit_cost REAL NOT NULL,
  total REAL NOT NULL,
  FOREIGN KEY (purchase_id) REFERENCES purchases(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id)
);

CREATE TABLE IF NOT EXISTS finance_accounts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK(type IN ('caixa','banco','cartao')),
  balance REAL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS finance_entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  description TEXT NOT NULL,
  type TEXT NOT NULL CHECK(type IN ('pagar','receber')),
  category TEXT,
  amount REAL NOT NULL,
  due_date TEXT NOT NULL,
  paid_date TEXT,
  status TEXT NOT NULL DEFAULT 'pendente' CHECK(status IN ('pendente','pago','atrasado','cancelado')),
  account_id INTEGER,
  supplier_id INTEGER,
  customer_id INTEGER,
  reference TEXT,
  notes TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (account_id) REFERENCES finance_accounts(id),
  FOREIGN KEY (supplier_id) REFERENCES suppliers(id),
  FOREIGN KEY (customer_id) REFERENCES customers(id)
);
CREATE INDEX IF NOT EXISTS idx_finance_entries_due ON finance_entries(due_date);

CREATE TABLE IF NOT EXISTS tables (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT UNIQUE NOT NULL,
  area TEXT,
  status TEXT NOT NULL DEFAULT 'livre' CHECK(status IN ('livre','ocupada','reservada','fechando')),
  current_order_id INTEGER,
  token TEXT UNIQUE,
  call_waiter INTEGER NOT NULL DEFAULT 0,
  call_at TEXT
);

CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  table_id INTEGER,
  type TEXT NOT NULL DEFAULT 'mesa' CHECK(type IN ('mesa','balcao','delivery')),
  status TEXT NOT NULL DEFAULT 'aberto' CHECK(status IN ('aberto','enviado','fechado','cancelado')),
  customer_id INTEGER,
  total REAL DEFAULT 0,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  closed_at TEXT,
  FOREIGN KEY (table_id) REFERENCES tables(id),
  FOREIGN KEY (customer_id) REFERENCES customers(id)
);

CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  quantity REAL NOT NULL,
  unit_price REAL NOT NULL,
  total REAL NOT NULL,
  destination TEXT,
  status TEXT DEFAULT 'pendente',
  notes TEXT,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id)
);

CREATE TABLE IF NOT EXISTS pix_charges (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  txid TEXT UNIQUE NOT NULL,
  amount REAL NOT NULL,
  status TEXT NOT NULL DEFAULT 'pendente' CHECK(status IN ('pendente','pago','expirado','cancelado')),
  brcode TEXT NOT NULL,
  reference TEXT,
  sale_id INTEGER,
  order_id INTEGER,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  paid_at TEXT,
  expires_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_pix_status ON pix_charges(status);

CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  action TEXT NOT NULL,
  entity TEXT,
  entity_id INTEGER,
  details TEXT,
  ip TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
`;
