import React from 'react';
import { ArrowRight, Check, X, Calendar, DollarSign, Star } from 'lucide-react';
import { useAppState } from '../../context/AppStateContext';
import { StatusLabel, UrgencyText } from '../ui/StatusDisplay';

export const DashboardOverview: React.FC = () => {
  const {
    currentUser,
    familySpace,
    requests,
    categories,
    providers,
    reviews,
    setActiveView,
    openNewRequestModal,
    approveMemberRequest,
  } = useAppState();

  const isAdmin = currentUser.role === 'family_admin';

  const activeJobs = requests.filter(
    (r) => r.status !== 'Completed' && r.status !== 'Cancelled'
  );
  const pendingApproval = requests.filter((r) => r.familyApproval === 'pending_approval');

  const currentMonthSpend = requests
    .filter((r) => r.createdAt.startsWith('2026-11') && r.status !== 'Cancelled')
    .reduce((sum, r) => sum + (r.finalCost ?? r.quotedCost ?? 0), 0);

  const completedCount = requests.filter((r) => r.status === 'Completed').length;
  const budgetPct = Math.min(100, Math.round((currentMonthSpend / familySpace.monthlyBudget) * 100));

  const upcomingAppointments = requests
    .filter((r) => r.status === 'Scheduled' || r.status === 'In Progress')
    .slice(0, 4);

  const getCategoryName = (id: string) =>
    categories.find((c) => c.id === id)?.name || id;

  return (
    <div className="space-y-8">
      {/* Top Context Summary & Primary KPI Strip */}
      <section>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#0F172A] tracking-tight">
              {familySpace.name} Operations
            </h2>
            <p className="text-sm text-[#475569] mt-1">
              {familySpace.address} · {familySpace.members.length} household members
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setActiveView('catalog')}
              className="px-4 py-2 text-xs font-medium text-[#0F172A] bg-white border border-[#CBD5E1] rounded-lg hover:bg-[#F8FAFC] transition-colors cursor-pointer whitespace-nowrap"
            >
              Browse Providers
            </button>
          </div>
        </div>

        {/* 4-Column Metric Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
            <p className="text-xs font-medium text-[#64748B]">Active Service Jobs</p>
            <p className="font-mono text-2xl font-semibold tabular-nums text-[#0F172A] mt-2">
              {activeJobs.length}
            </p>
            <p className="text-xs text-[#475569] mt-1">
              {requests.filter((r) => r.status === 'In Progress').length} currently on site
            </p>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
            <p className="text-xs font-medium text-[#64748B]">Pending Admin Approval</p>
            <p className="font-mono text-2xl font-semibold tabular-nums text-[#0F172A] mt-2">
              {pendingApproval.length}
            </p>
            <p className="text-xs text-[#475569] mt-1">
              {isAdmin ? 'Requires your sign-off' : 'Waiting for Family Admin'}
            </p>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
            <p className="text-xs font-medium text-[#64748B]">November Committed Spend</p>
            <p className="font-mono text-2xl font-semibold tabular-nums text-[#0F172A] mt-2">
              ${currentMonthSpend.toLocaleString()}
            </p>
            <p className="text-xs text-[#475569] mt-1 tabular-nums">
              {budgetPct}% of ${familySpace.monthlyBudget} monthly budget
            </p>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
            <p className="text-xs font-medium text-[#64748B]">Completed Records (YTD)</p>
            <p className="font-mono text-2xl font-semibold tabular-nums text-[#0F172A] mt-2">
              {completedCount}
            </p>
            <p className="text-xs text-[#475569] mt-1">
              {reviews.filter((r) => r.familyId === familySpace.id).length} provider reviews logged
            </p>
          </div>
        </div>
      </section>

      {/* Main Two-Column Operational Split */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left 2 Columns: Approvals + Active Jobs Table */}
        <div className="lg:col-span-2 space-y-6">
          {/* Family Admin Approval Queue */}
          {pendingApproval.length > 0 && (
            <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
                <div>
                  <h3 className="font-display text-base font-semibold text-[#0F172A]">
                    Member Requests Awaiting Approval
                  </h3>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Submitted by household members for budget authorization
                  </p>
                </div>
                <span className="font-mono text-xs font-semibold tabular-nums text-[#B45309]">
                  {pendingApproval.length} pending
                </span>
              </div>

              <div className="divide-y divide-[#E2E8F0]">
                {pendingApproval.map((req) => (
                  <div
                    key={req.id}
                    className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0F172A]">{req.title}</p>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B] mt-1">
                        <span className="font-mono">{req.code}</span>
                        <span aria-hidden="true">·</span>
                        <span>{getCategoryName(req.categoryId)}</span>
                        <span aria-hidden="true">·</span>
                        <span>By {req.requestedByName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums text-[#0F172A]">
                          Est. ${req.quotedCost ?? 95}
                        </span>
                      </div>
                    </div>

                    {isAdmin ? (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => approveMemberRequest(req.id, false)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#B91C1C] bg-white border border-[#FECACA] rounded-lg hover:bg-[#FEF2F2] cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Decline</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => approveMemberRequest(req.id, true)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Approve</span>
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs font-medium text-[#B45309] whitespace-nowrap shrink-0">
                        Pending Admin Review
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Active Household Requests Table */}
          <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-[#0F172A]">
                Ongoing Household Services
              </h3>
              <button
                type="button"
                onClick={() => setActiveView('requests')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] hover:text-[#115E59] cursor-pointer whitespace-nowrap"
              >
                <span>View all requests</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {activeJobs.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-sm text-[#475569]">No active service requests right now.</p>
                <button
                  type="button"
                  onClick={() => openNewRequestModal(null)}
                  className="mt-3 px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] rounded-lg cursor-pointer"
                >
                  Create First Request
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#64748B]">
                      <th className="py-3 px-6">Service</th>
                      <th className="py-3 px-4">Provider</th>
                      <th className="py-3 px-4">Urgency</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-6 text-right">Estimate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] text-sm">
                    {activeJobs.map((req) => (
                      <tr
                        key={req.id}
                        onClick={() => setActiveView('requests')}
                        className="hover:bg-[#F8FAFC] transition-colors cursor-pointer"
                      >
                        <td className="py-3.5 px-6">
                          <p className="font-medium text-[#0F172A]">{req.title}</p>
                          <p className="text-xs text-[#64748B] mt-0.5">
                            <span className="font-mono">{req.code}</span> · {getCategoryName(req.categoryId)}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-[#334155]">
                          {req.providerName || 'Unassigned'}
                        </td>
                        <td className="py-3.5 px-4">
                          <UrgencyText urgency={req.urgency} />
                        </td>
                        <td className="py-3.5 px-4">
                          <StatusLabel status={req.status} />
                        </td>
                        <td className="py-3.5 px-6 text-right font-mono text-xs font-medium tabular-nums text-[#0F172A]">
                          {req.quotedCost ? `$${req.quotedCost}` : 'TBD'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Upcoming Appointments & Quick Category Entry */}
        <div className="space-y-6">
          <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-[#0F172A]">
                Upcoming Visits
              </h3>
              <button
                type="button"
                onClick={() => setActiveView('schedule')}
                className="text-xs font-semibold text-[#0F766E] hover:text-[#115E59] cursor-pointer"
              >
                Full schedule
              </button>
            </div>
            <div className="divide-y divide-[#E2E8F0]">
              {upcomingAppointments.length === 0 ? (
                <p className="p-6 text-xs text-[#64748B]">No scheduled visits on the calendar.</p>
              ) : (
                upcomingAppointments.map((apt) => (
                  <div key={apt.id} className="p-5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-mono font-medium text-[#0369A1]">
                        <Calendar className="w-3.5 h-3.5" />
                        {apt.scheduledSlot}
                      </span>
                      <StatusLabel status={apt.status} />
                    </div>
                    <p className="text-sm font-semibold text-[#0F172A]">{apt.title}</p>
                    <p className="text-xs text-[#64748B]">
                      {apt.providerName} · {getCategoryName(apt.categoryId)}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-[#0F172A]">
                Verified Top Providers
              </h3>
              <button
                type="button"
                onClick={() => setActiveView('catalog')}
                className="text-xs font-semibold text-[#0F766E] hover:text-[#115E59] cursor-pointer"
              >
                All {providers.filter((p) => p.verificationStatus === 'verified').length}
              </button>
            </div>
            <div className="divide-y divide-[#E2E8F0]">
              {providers
                .filter((p) => p.verificationStatus === 'verified')
                .slice(0, 3)
                .map((prov) => (
                  <div key={prov.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#0F172A] truncate">
                        {prov.businessName}
                      </p>
                      <p className="text-xs text-[#64748B] flex items-center gap-1.5 mt-0.5">
                        <span>{getCategoryName(prov.categoryId)}</span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-0.5 font-mono tabular-nums text-[#0F172A]">
                          <Star className="w-3 h-3 fill-[#D97706] text-[#D97706]" />
                          {prov.rating}
                        </span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openNewRequestModal(prov.id)}
                      className="px-3 py-1.5 text-xs font-medium text-[#0F766E] bg-[#0F766E]/10 hover:bg-[#0F766E]/15 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Book
                    </button>
                  </div>
                ))}
            </div>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#64748B]">Expense Ledger</p>
              <p className="text-sm font-semibold text-[#0F172A] mt-0.5">
                Track category spend & export
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveView('expenses')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#0F172A] bg-[#F8FAFC] border border-[#CBD5E1] rounded-lg hover:bg-[#F1F5F9] cursor-pointer shrink-0"
            >
              <DollarSign className="w-3.5 h-3.5 text-[#0F766E]" />
              <span>Open Ledger</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
