import { LucideIcon } from 'lucide-react';

export default function EmptyState({
  icon: Icon, title, description, action,
}: { icon: LucideIcon; title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="text-center py-16 px-6">
      <div className="w-14 h-14 rounded-full bg-brand-500/10 grid place-items-center mx-auto mb-3">
        <Icon className="text-brand-500" />
      </div>
      <h3 className="font-semibold">{title}</h3>
      {description && <p className="text-sm text-muted mt-1 max-w-md mx-auto">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
