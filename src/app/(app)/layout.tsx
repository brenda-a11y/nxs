import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import Sidebar from '@/components/layout/Sidebar';
import Topbar from '@/components/layout/Topbar';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const user = getSession();
  if (!user) redirect('/');

  return (
    <div className="min-h-screen flex">
      <Sidebar role={user.role} />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar user={user} />
        <main className="flex-1 p-4 lg:p-6 overflow-y-auto animate-fade-in">{children}</main>
      </div>
    </div>
  );
}
