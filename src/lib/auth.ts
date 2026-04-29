import 'server-only';
import { cookies } from 'next/headers';
import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { getDb } from './db';

export type Role = 'admin' | 'gerente' | 'caixa' | 'estoque' | 'financeiro' | 'garcom' | 'cozinha';

export const ROLE_LABELS: Record<Role, string> = {
  admin: 'Administrador',
  gerente: 'Gerente',
  caixa: 'Operador de Caixa',
  estoque: 'Estoquista',
  financeiro: 'Financeiro',
  garcom: 'Garçom',
  cozinha: 'Cozinha / Bar',
};

export const ROLE_HOMES: Record<Role, string> = {
  admin: '/dashboard',
  gerente: '/dashboard',
  caixa: '/pdv',
  estoque: '/produtos',
  financeiro: '/financeiro',
  garcom: '/garcom',
  cozinha: '/cozinha',
};

export interface SessionUser {
  id: number;
  name: string;
  username: string;
  role: Role;
  permissions: string[];
}

const COOKIE = process.env.SESSION_COOKIE_NAME || 'nexus_session';
const TTL_DAYS = 7;

export const PERMISSIONS: Record<Role, string[]> = {
  admin: ['*'],
  gerente: [
    'dashboard.view', 'pdv.use', 'pdv.cancel', 'pdv.discount',
    'products.*', 'stock.*', 'customers.*', 'suppliers.*',
    'purchases.*', 'finance.*', 'reports.*', 'tables.*', 'cash.*',
    'kitchen.*', 'settings.edit',
  ],
  caixa: [
    'dashboard.view', 'pdv.use', 'customers.view', 'customers.create',
    'cash.use', 'tables.use', 'tables.view',
  ],
  estoque: [
    'dashboard.view', 'products.*', 'stock.*', 'suppliers.*', 'purchases.*',
  ],
  financeiro: [
    'dashboard.view', 'finance.*', 'reports.*', 'customers.view', 'suppliers.view',
  ],
  garcom: [
    'tables.use', 'tables.view', 'customers.view', 'customers.create',
  ],
  cozinha: [
    'kitchen.*', 'tables.view',
  ],
};

export function can(user: SessionUser | null, permission: string): boolean {
  if (!user) return false;
  if (user.role === 'admin') return true;
  const list = (PERMISSIONS as any)[user.role] as string[] | undefined;
  if (!list) return false;
  for (const p of [...list, ...(user.permissions || [])]) {
    if (p === '*') return true;
    if (p === permission) return true;
    if (p.endsWith('.*') && permission.startsWith(p.slice(0, -2) + '.')) return true;
  }
  return false;
}

export async function login(username: string, password: string): Promise<SessionUser | null> {
  const db = getDb();
  const u = db.prepare(
    'SELECT id, name, username, password_hash, role, active, permissions FROM users WHERE username = ?'
  ).get(username) as any;
  if (!u || !u.active) return null;
  const ok = bcrypt.compareSync(password, u.password_hash);
  if (!ok) return null;
  const token = randomBytes(32).toString('hex');
  const expires = new Date(Date.now() + TTL_DAYS * 86400_000);
  db.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?,?,?)').run(
    token, u.id, expires.toISOString(),
  );
  cookies().set(COOKIE, token, {
    httpOnly: true, sameSite: 'lax', expires, path: '/',
  });
  db.prepare('INSERT INTO audit_logs (user_id, action, entity, details) VALUES (?,?,?,?)').run(
    u.id, 'login', 'users', JSON.stringify({ username }),
  );
  return {
    id: u.id, name: u.name, username: u.username, role: u.role,
    permissions: u.permissions ? JSON.parse(u.permissions) : [],
  };
}

export async function logout() {
  const c = cookies().get(COOKIE)?.value;
  if (c) {
    getDb().prepare('DELETE FROM sessions WHERE token = ?').run(c);
  }
  cookies().delete(COOKIE);
}

export function getSession(): SessionUser | null {
  const c = cookies().get(COOKIE)?.value;
  if (!c) return null;
  const db = getDb();
  const row = db.prepare(`
    SELECT u.id, u.name, u.username, u.role, u.permissions, s.expires_at
    FROM sessions s JOIN users u ON s.user_id = u.id
    WHERE s.token = ?
  `).get(c) as any;
  if (!row) return null;
  if (new Date(row.expires_at) < new Date()) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(c);
    return null;
  }
  return {
    id: row.id, name: row.name, username: row.username, role: row.role,
    permissions: row.permissions ? JSON.parse(row.permissions) : [],
  };
}

export function requireSession(): SessionUser {
  const u = getSession();
  if (!u) throw new Error('Não autenticado');
  return u;
}

export function requirePermission(perm: string): SessionUser {
  const u = requireSession();
  if (!can(u, perm)) throw new Error('Permissão negada: ' + perm);
  return u;
}
