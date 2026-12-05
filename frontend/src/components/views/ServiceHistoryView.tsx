import React, { useState } from 'react';
import { Search, FileText, Star, X } from 'lucide-react';
import { useAppState } from '../../context/AppStateContext';
import { ServiceRequest } from '../../types';
import { StatusLabel } from '../ui/StatusDisplay';

export const ServiceHistoryView: React.FC = () => {
  const { requests, categories, reviews, familySpace } = useAppState();
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [receiptItem, setReceiptItem] = useState<ServiceRequest | null>(null);

  const historyRecords = requests
    .filter((r) => r.status === 'Completed' || r.status === 'Cancelled')
    .filter((r) => {
      if (categoryFilter !== 'all' && r.categoryId !== categoryFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          r.title.toLowerCase().includes(q) ||
          r.code.toLowerCase().includes(q) ||
          (r.providerName && r.providerName.toLowerCase().includes(q)) ||
          (r.workSummary && r.workSummary.toLowerCase().includes(q))
        );
      }
      return true;
    });

  const getCategoryName = (id: string) =>
    categories.find((c) => c.id === id)?.name || id;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#0F172A] tracking-tight">
            Household Service History
          </h2>
          <p className="text-sm text-[#475569] mt-1">
            Permanent searchable log of repairs, maintenance notes, invoices, and provider ratings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search work done, parts..."
              className="w-full pl-9 pr-3.5 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter history by category"
            className="px-3.5 py-2 text-xs font-medium bg-white border border-[#CBD5E1] rounded-lg"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        {historyRecords.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-[#0F172A]">No matching service history records</p>
            <p className="text-xs text-[#64748B] mt-1">
              Completed jobs will appear here automatically with full work summaries and receipts.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#64748B]">
                  <th className="py-3 px-6">Date</th>
                  <th className="py-3 px-4">Service & Work Notes</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Provider</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Cost</th>
                  <th className="py-3 px-6 text-right">Record</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-sm">
                {historyRecords.map((rec) => {
                  const review = reviews.find((rev) => rev.requestId === rec.id);
                  return (
                    <tr key={rec.id} className="hover:bg-[#F8FAFC]">
                      <td className="py-4 px-6 font-mono text-xs text-[#475569] tabular-nums whitespace-nowrap">
                        {rec.preferredDate}
                      </td>
                      <td className="py-4 px-4 max-w-md">
                        <p className="font-medium text-[#0F172A]">{rec.title}</p>
                        <p className="text-xs text-[#64748B] mt-0.5 line-clamp-1">
                          {rec.workSummary || rec.description}
                        </p>
                      </td>
                      <td className="py-4 px-4 text-xs text-[#475569] whitespace-nowrap">
                        {getCategoryName(rec.categoryId)}
                      </td>
                      <td className="py-4 px-4 text-xs text-[#334155] whitespace-nowrap">
                        <div>{rec.providerName || 'Unassigned'}</div>
                        {review && (
                          <div className="inline-flex items-center gap-1 text-[11px] font-mono text-[#0F172A] mt-0.5">
                            <Star className="w-3 h-3 fill-[#D97706] text-[#D97706]" />
                            {review.rating}.0
                          </div>
                        )}
                      </td>
                      <td className="py-4 px-4">
                        <StatusLabel status={rec.status} />
                      </td>
                      <td className="py-4 px-4 text-right font-mono text-xs font-semibold tabular-nums text-[#0F172A]">
                        ${rec.finalCost ?? rec.quotedCost ?? 0}
                      </td>
                      <td className="py-4 px-6 text-right">
                        <button
                          type="button"
                          onClick={() => setReceiptItem(rec)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] hover:underline cursor-pointer whitespace-nowrap"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>Receipt</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Service Receipt Modal */}
      {receiptItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F172A]/45"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-white border border-[#E2E8F0] rounded-xl shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <div>
                <p className="font-mono text-xs text-[#64748B]">{receiptItem.code}</p>
                <h3 className="font-display text-base font-semibold text-[#0F172A]">
                  Household Service Record
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReceiptItem(null)}
                aria-label="Close receipt"
                className="p-1 text-[#64748B] hover:text-[#0F172A] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="flex justify-between">
                <span className="text-[#64748B]">Household</span>
                <span className="font-medium text-[#0F172A]">{familySpace.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Service Date</span>
                <span className="font-mono text-[#0F172A]">{receiptItem.preferredDate}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Provider</span>
                <span className="font-medium text-[#0F172A]">{receiptItem.providerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Requested By</span>
                <span className="text-[#0F172A]">{receiptItem.requestedByName}</span>
              </div>

              <div className="pt-3 border-t border-[#E2E8F0]">
                <span className="text-[#64748B] block mb-1">Work Completed Summary</span>
                <p className="text-sm text-[#0F172A] leading-relaxed">
                  {receiptItem.workSummary || receiptItem.description}
                </p>
              </div>

              <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between">
                <span className="font-semibold text-[#0F172A]">Total Settled</span>
                <span className="font-mono text-lg font-semibold tabular-nums text-[#0F172A]">
                  ${receiptItem.finalCost ?? receiptItem.quotedCost ?? 0}
                </span>
              </div>
            </div>

            <div className="px-6 py-3.5 bg-[#F8FAFC] border-t border-[#E2E8F0] flex justify-end">
              <button
                type="button"
                onClick={() => setReceiptItem(null)}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] rounded-lg cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
