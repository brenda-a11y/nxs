import { NextRequest, NextResponse } from 'next/server';
import { login } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const { username, password } = await req.json();
    if (!username || !password) {
      return NextResponse.json({ error: 'Informe usuário e senha' }, { status: 400 });
    }
    const user = await login(String(username), String(password));
    if (!user) return NextResponse.json({ error: 'Credenciais inválidas' }, { status: 401 });
    return NextResponse.json({ user });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Erro interno' }, { status: 500 });
  }
}
