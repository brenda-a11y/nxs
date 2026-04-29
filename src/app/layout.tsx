import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'NexusERP PDV',
  description: 'ERP completo para pequenos e médios comércios',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className="dark" suppressHydrationWarning>
      <body>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{const t=localStorage.getItem('nexus-theme')||'dark';document.documentElement.classList.toggle('dark',t==='dark');}catch(e){}`,
          }}
        />
        {children}
      </body>
    </html>
  );
}
