import WaiterClient from './WaiterClient';
import { getSession } from '@/lib/auth';
export const dynamic = 'force-dynamic';
export default function Page() {
  const u = getSession();
  return <WaiterClient userName={u?.name || 'Garçom'} />;
}
