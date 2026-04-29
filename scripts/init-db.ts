import { getDb } from '../src/lib/db';

const db = getDb();
const n = (db.prepare('SELECT COUNT(*) as n FROM users').get() as any).n;
console.log(`✓ Banco inicializado em ${process.env.DATABASE_PATH || './data/nexus.db'}`);
console.log(`✓ ${n} usuário(s) cadastrado(s)`);
console.log('\nLogin padrão:');
console.log('  admin / admin   (acesso total)');
console.log('  caixa / caixa   (operador)');
db.close();
