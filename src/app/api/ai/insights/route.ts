import { NextResponse } from 'next/server';
import { getProvider, generateInsights } from '@/lib/ai';
import { dashboardSummary } from '@/lib/queries';
import { requireSession } from '@/lib/auth';

export async function POST() {
  try {
    requireSession();
    const data = dashboardSummary();
    const ctx = {
      todaySales: data.todaySales.total,
      yesterdaySales: data.yesterdayTotal,
      monthSales: data.monthSales.total,
      ticket: data.ticket,
      profit: data.estimatedProfit,
      payable: data.payable,
      receivable: data.receivable,
      overdueCount: data.overdueCount,
      topSelling: data.topSelling.slice(0, 5),
      lowStock: data.lowStock.slice(0, 8),
    };
    const insights = await generateInsights(ctx);
    return NextResponse.json({ provider: getProvider(), insights });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
