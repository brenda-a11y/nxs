import { dashboardSummary } from '@/lib/queries';
import KpiGrid from './KpiGrid';
import SalesChart from './SalesChart';
import InsightsPanel from './InsightsPanel';
import LowStockList from './LowStockList';
import TopSellingList from './TopSellingList';
import PaymentMixChart from './PaymentMixChart';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const data = dashboardSummary();
  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-sm text-muted">Visão geral do seu comércio em tempo real.</p>
        </div>
      </header>

      <KpiGrid data={data} />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 card card-pad">
          <h3 className="font-semibold mb-3">Vendas — últimos 14 dias</h3>
          <SalesChart data={data.last14} />
        </div>
        <div className="card card-pad">
          <h3 className="font-semibold mb-3">Mix de pagamentos (mês)</h3>
          <PaymentMixChart data={data.paymentMix} />
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="card card-pad xl:col-span-2">
          <h3 className="font-semibold mb-3">Mais vendidos do mês</h3>
          <TopSellingList items={data.topSelling} />
        </div>
        <div className="card card-pad">
          <h3 className="font-semibold mb-3">Estoque crítico</h3>
          <LowStockList items={data.lowStock} />
        </div>
      </div>

      <InsightsPanel />
    </div>
  );
}
