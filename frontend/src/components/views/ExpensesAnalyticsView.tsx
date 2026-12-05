import React, { useState } from 'react';
import { Download, CheckCircle2 } from 'lucide-react';
import { useAppState } from '../../context/AppStateContext';

const MONTHS = [
  { key: 'all', label: 'All Months (2026)' },
  { key: '2026-11', label: 'November 2026' },
  { key: '2026-10', label: 'October 2026' },
  { key: '2026-09', label: 'September 2026' },
  { key: '2026-08', label: 'August 2026' },
];

export const ExpensesAnalyticsView: React.FC = () => {
  const { requests, categories, familySpace, markRequestPaid } = useAppState();
  const [selectedMonth, setSelectedMonth] = useState('all');

  const billableRequests = requests.filter((r) => r.status !== 'Cancelled');

  const filteredRequests = billableRequests.filter((r) =>
    selectedMonth === 'all' ? true : r.createdAt.startsWith(selectedMonth)
  );

  const totalSpend = filteredRequests.reduce(
    (sum, r) => sum + (r.finalCost ?? r.quotedCost ?? 0),
    0
  );
  const settledSpend = filteredRequests
    .filter((r) => r.paid)
    .reduce((sum, r) => sum + (r.finalCost ?? r.quotedCost ?? 0), 0);
  const pendingSpend = totalSpend - settledSpend;

  // Monthly series (Aug - Nov)
  const monthlySeries = [
    { key: '2026-08', label: 'Aug' },
    { key: '2026-09', label: 'Sep' },
    { key: '2026-10', label: 'Oct' },
    { key: '2026-11', label: 'Nov' },
  ].map((m) => {
    const amount = billableRequests
      .filter((r) => r.createdAt.startsWith(m.key))
      .reduce((sum, r) => sum + (r.finalCost ?? r.quotedCost ?? 0), 0);
    return { ...m, amount };
  });

  const maxMonthly = Math.max(familySpace.monthlyBudget, ...monthlySeries.map((m) => m.amount), 1);

  // Category Breakdown
  const categoryBreakdown = categories
    .map((cat) => {
      const amount = filteredRequests
        .filter((r) => r.categoryId === cat.id)
        .reduce((sum, r) => sum + (r.finalCost ?? r.quotedCost ?? 0), 0);
      return { id: cat.id, name: cat.name, amount };
    })
    .filter((c) => c.amount > 0)
    .sort((a, b) => b.amount - a.amount);

  const maxCategoryAmount = Math.max(...categoryBreakdown.map((c) => c.amount), 1);

  const handleExportCsv = () => {
    const headers = ['Code', 'Date', 'Service', 'Category', 'Provider', 'Status', 'Paid', 'Amount'];
    const rows = filteredRequests.map((r) => [
      r.code,
      r.preferredDate,
      `"${r.title.replace(/"/g, '""')}"`,
      categories.find((c) => c.id === r.categoryId)?.name || r.categoryId,
      `"${(r.providerName || 'Unassigned').replace(/"/g, '""')}"`,
      r.status,
      r.paid ? 'Paid' : 'Pending',
      String(r.finalCost ?? r.quotedCost ?? 0),
    ]);
    const csv = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sfsms-expenses-${selectedMonth}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#0F172A] tracking-tight">
            Household Expense Tracking
          </h2>
          <p className="text-sm text-[#475569] mt-1">
            Monitor service costs per job, monthly category totals, and settlement status.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            aria-label="Filter expenses by month"
            className="px-3.5 py-2 text-xs font-medium bg-white border border-[#CBD5E1] rounded-lg"
          >
            {MONTHS.map((m) => (
              <option key={m.key} value={m.key}>
                {m.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0F172A] bg-white border border-[#CBD5E1] rounded-lg hover:bg-[#F8FAFC] cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <p className="text-xs font-medium text-[#64748B]">Total Committed & Billed</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#0F172A] mt-2">
            ${totalSpend.toLocaleString()}
          </p>
          <p className="text-xs text-[#475569] mt-1">
            Across {filteredRequests.length} household jobs
          </p>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <p className="text-xs font-medium text-[#64748B]">Settled Payments</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#15803D] mt-2">
            ${settledSpend.toLocaleString()}
          </p>
          <p className="text-xs text-[#475569] mt-1">Verified paid receipts</p>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <p className="text-xs font-medium text-[#64748B]">Open Estimates / Unpaid</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#B45309] mt-2">
            ${pendingSpend.toLocaleString()}
          </p>
          <p className="text-xs text-[#475569] mt-1">
            Monthly target: ${familySpace.monthlyBudget}
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Spend Bar Chart */}
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-display text-base font-semibold text-[#0F172A]">
                Monthly Spend Trend
              </h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                Compared against ${familySpace.monthlyBudget}/mo household budget cap
              </p>
            </div>
          </div>

          <div className="h-52 flex items-end gap-6 pt-6 border-b border-[#E2E8F0] relative">
            {/* Budget Reference Line */}
            <div
              className="absolute left-0 right-0 border-t border-dashed border-[#94A3B8] pointer-events-none"
              style={{ bottom: `${Math.round((familySpace.monthlyBudget / maxMonthly) * 160)}px` }}
            >
              <span className="text-[10px] font-mono text-[#64748B] bg-white pr-1 -top-2.5 relative">
                Budget ${familySpace.monthlyBudget}
              </span>
            </div>

            {monthlySeries.map((bar) => {
              const heightPx = Math.max(8, Math.round((bar.amount / maxMonthly) * 160));
              const isOverBudget = bar.amount > familySpace.monthlyBudget;
              return (
                <div key={bar.key} className="flex-1 flex flex-col items-center justify-end gap-2">
                  <span className="font-mono text-xs font-semibold tabular-nums text-[#0F172A]">
                    ${bar.amount}
                  </span>
                  <div
                    className={`w-full max-w-[56px] rounded-t-md transition-all ${
                      isOverBudget ? 'bg-[#B45309]' : 'bg-[#0F766E]'
                    }`}
                    style={{ height: `${heightPx}px` }}
                  />
                  <span className="text-xs font-medium text-[#64748B] pb-2">{bar.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Category Spend Breakdown */}
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-6">
          <div className="mb-6">
            <h3 className="font-display text-base font-semibold text-[#0F172A]">
              Spend by Service Category
            </h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              Cumulative allocation across household trades
            </p>
          </div>

          {categoryBreakdown.length === 0 ? (
            <p className="text-xs text-[#64748B] py-12 text-center">
              No category spend recorded for the selected month.
            </p>
          ) : (
            <div className="space-y-4">
              {categoryBreakdown.map((item) => {
                const widthPct = Math.max(6, Math.round((item.amount / maxCategoryAmount) * 100));
                return (
                  <div key={item.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#0F172A]">{item.name}</span>
                      <span className="font-mono font-semibold tabular-nums text-[#0F172A]">
                        ${item.amount.toLocaleString()}
                      </span>
                    </div>
                    <div className="h-2.5 bg-[#F1F5F9] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#0F766E] rounded-full"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Itemized Household Ledger Table */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2E8F0]">
          <h3 className="font-display text-base font-semibold text-[#0F172A]">
            Itemized Service Cost Ledger
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#64748B]">
                <th className="py-3 px-6">Code</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Service</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Provider</th>
                <th className="py-3 px-4">Settlement</th>
                <th className="py-3 px-6 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-sm">
              {filteredRequests.map((req) => {
                const amount = req.finalCost ?? req.quotedCost ?? 0;
                return (
                  <tr key={req.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-3.5 px-6 font-mono text-xs text-[#64748B]">{req.code}</td>
                    <td className="py-3.5 px-4 font-mono text-xs text-[#475569] tabular-nums">
                      {req.preferredDate}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-[#0F172A]">{req.title}</td>
                    <td className="py-3.5 px-4 text-xs text-[#475569]">
                      {categories.find((c) => c.id === req.categoryId)?.name || req.categoryId}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#475569]">
                      {req.providerName || 'Unassigned'}
                    </td>
                    <td className="py-3.5 px-4 text-xs">
                      {req.paid ? (
                        <span className="inline-flex items-center gap-1 font-medium text-[#15803D]">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Paid
                        </span>
                      ) : req.status === 'Completed' ? (
                        <button
                          type="button"
                          onClick={() => markRequestPaid(req.id)}
                          className="text-xs font-semibold text-[#0F766E] hover:underline cursor-pointer"
                        >
                          Mark Paid
                        </button>
                      ) : (
                        <span className="text-[#64748B]">Estimated</span>
                      )}
                    </td>
                    <td className="py-3.5 px-6 text-right font-mono text-xs font-semibold tabular-nums text-[#0F172A]">
                      ${amount.toLocaleString()}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
