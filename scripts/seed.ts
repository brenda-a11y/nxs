/**
 * Popula o banco com vendas de exemplo para visualização do dashboard.
 * Uso: npm run db:seed
 */
import { getDb } from '../src/lib/db';

const db = getDb();
const products = db.prepare('SELECT id, sale_price, cost_price FROM products WHERE active=1').all() as any[];
if (!products.length) { console.log('Cadastre produtos primeiro.'); process.exit(0); }
const user = db.prepare("SELECT id FROM users WHERE username='admin'").get() as any;
const customer = db.prepare('SELECT id FROM customers LIMIT 1').get() as any;

const methods = ['dinheiro', 'pix', 'debito', 'credito'];
const N_DAYS = 14;

const insSale = db.prepare(`
  INSERT INTO sales (number, user_id, customer_id, subtotal, total, status, created_at)
  VALUES (?, ?, ?, ?, ?, 'finalizada', ?)
`);
const insItem = db.prepare(`
  INSERT INTO sale_items (sale_id, product_id, description, quantity, unit_price, total)
  VALUES (?, ?, ?, ?, ?, ?)
`);
const insPay = db.prepare(`INSERT INTO sale_payments (sale_id, method, amount) VALUES (?, ?, ?)`);
const updStock = db.prepare(`UPDATE products SET stock = stock - ? WHERE id = ?`);

const tx = db.transaction(() => {
  for (let d = N_DAYS; d >= 0; d--) {
    const date = new Date(); date.setDate(date.getDate() - d);
    const sales = 8 + Math.floor(Math.random() * 12);
    for (let s = 0; s < sales; s++) {
      const time = new Date(date); time.setHours(8 + Math.floor(Math.random() * 12), Math.floor(Math.random() * 60), 0, 0);
      const items = 1 + Math.floor(Math.random() * 4);
      let total = 0;
      const cart: any[] = [];
      for (let i = 0; i < items; i++) {
        const p = products[Math.floor(Math.random() * products.length)];
        const qty = 1 + Math.floor(Math.random() * 3);
        cart.push({ p, qty, t: p.sale_price * qty });
        total += p.sale_price * qty;
      }
      const r = insSale.run('SEED' + Math.floor(Math.random() * 99999), user.id, customer?.id ?? null, total, total, time.toISOString());
      const sid = Number(r.lastInsertRowid);
      for (const c of cart) {
        insItem.run(sid, c.p.id, null, c.qty, c.p.sale_price, c.t);
        updStock.run(c.qty, c.p.id);
      }
      const m = methods[Math.floor(Math.random() * methods.length)];
      insPay.run(sid, m, total);
    }
  }
});
tx();

console.log('✓ Vendas de exemplo geradas. Acesse o Dashboard para visualizar.');
db.close();
