'use client';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function Modal({
  open, onClose, title, children, footer, size = 'md',
}: {
  open: boolean; onClose: () => void; title: string;
  children: React.ReactNode; footer?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
}) {
  if (!open) return null;
  const sizes = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-5xl', '2xl': 'max-w-6xl' };
  return (
    <div className="fixed inset-0 z-30 bg-black/60 grid place-items-center p-4 animate-fade-in" onClick={onClose}>
      <div className={cn('card w-full max-h-[90vh] flex flex-col', sizes[size])} onClick={(e) => e.stopPropagation()}>
        <header className="card-pad border-b border-app flex items-center">
          <h3 className="font-semibold">{title}</h3>
          <button onClick={onClose} className="btn-ghost btn-sm ml-auto"><X size={14} /></button>
        </header>
        <div className="card-pad overflow-y-auto flex-1">{children}</div>
        {footer && <div className="card-pad border-t border-app flex justify-end gap-2">{footer}</div>}
      </div>
    </div>
  );
}
