import PDVClient from './PDVClient';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default function PDVPage() {
  const user = getSession();
  return <PDVClient userName={user?.name || ''} />;
}
