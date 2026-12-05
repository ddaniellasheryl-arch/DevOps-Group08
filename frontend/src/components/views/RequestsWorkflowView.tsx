import React, { useState } from 'react';
import {
  Search,
  Check,
  X,
  CalendarClock,
  CreditCard,
  Star,
  ArrowRight,
  Image as ImageIcon,
} from 'lucide-react';
import { useAppState } from '../../context/AppStateContext';
import { RequestStatus, ServiceRequest } from '../../types';
import { StatusLabel, UrgencyText } from '../ui/StatusDisplay';
import { SafeImage } from '../ui/SafeImage';

const WORKFLOW_STEPS: RequestStatus[] = [
  'Pending',
  'Accepted',
  'Scheduled',
  'In Progress',
  'Completed',
];

export const RequestsWorkflowView: React.FC = () => {
  const {
    currentUser,
    requests,
    categories,
    reviews,
    openNewRequestModal,
    approveMemberRequest,
    updateRequestStatus,
    rescheduleRequest,
    markRequestPaid,
    submitReview,
  } = useAppState();

  const [statusFilter, setStatusFilter] = useState<'All' | RequestStatus>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(requests[0]?.id ?? null);

  // Action states inside detail panel
  const [quoteInput, setQuoteInput] = useState('125');
  const [workSummaryInput, setWorkSummaryInput] = useState('');
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [rescheduleDate, setRescheduleDate] = useState('2026-11-25');
  const [rescheduleSlot, setRescheduleSlot] = useState('10:00 - 12:00');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  const isProvider = currentUser.role === 'service_provider';
  const isFamilyAdmin = currentUser.role === 'family_admin';

  const scopedRequests = isProvider
    ? requests.filter(
        (r) =>
          (r.providerId === currentUser.providerId || r.providerId === null) &&
          r.familyApproval === 'approved'
      )
    : requests;

  const filteredRequests = scopedRequests.filter((r) => {
    if (statusFilter !== 'All' && r.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        r.title.toLowerCase().includes(q) ||
        r.code.toLowerCase().includes(q) ||
        (r.providerName && r.providerName.toLowerCase().includes(q)) ||
        r.requestedByName.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const selectedRequest: ServiceRequest | null =
    filteredRequests.find((r) => r.id === selectedId) || filteredRequests[0] || null;

  const existingReview = selectedRequest
    ? reviews.find((rev) => rev.requestId === selectedRequest.id)
    : undefined;

  const getCategoryName = (id: string) =>
    categories.find((c) => c.id === id)?.name || id;

  const handleSelectRequest = (req: ServiceRequest) => {
    setSelectedId(req.id);
    setQuoteInput(String(req.quotedCost ?? 115));
    setRescheduleOpen(false);
    setRescheduleDate(req.preferredDate);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#0F172A] tracking-tight">
            {isProvider ? 'Incoming & Active Jobs' : 'Service Requests & Tracking'}
          </h2>
          <p className="text-sm text-[#475569] mt-1">
            Follow every request from initial submission through scheduling, completion, and payment.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by code, title, provider..."
            className="w-full pl-9 pr-3.5 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg"
          />
        </div>
      </div>

      {/* Status Segmented Tabs */}
      <div className="flex items-center gap-1.5 p-1 bg-[#E2E8F0]/60 rounded-lg overflow-x-auto">
        {(['All', ...WORKFLOW_STEPS, 'Cancelled'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setStatusFilter(tab)}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              statusFilter === tab
                ? 'bg-white text-[#0F172A] shadow-sm'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Master-Detail Workspace */}
      {filteredRequests.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-12 text-center">
          <p className="text-sm font-medium text-[#0F172A]">No service requests match this filter</p>
          <p className="text-xs text-[#64748B] mt-1">
            Adjust the status filter or submit a new household service request.
          </p>
          {!isProvider && (
            <button
              type="button"
              onClick={() => openNewRequestModal(null)}
              className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] rounded-lg cursor-pointer"
            >
              Submit New Request
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Request List (Left 5 cols) */}
          <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-xl divide-y divide-[#E2E8F0] overflow-hidden">
            {filteredRequests.map((req) => {
              const active = selectedRequest?.id === req.id;
              return (
                <button
                  key={req.id}
                  type="button"
                  onClick={() => handleSelectRequest(req)}
                  className={`w-full text-left px-5 py-4 transition-colors cursor-pointer ${
                    active ? 'bg-[#0F766E]/[0.06]' : 'hover:bg-[#F8FAFC]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-[#64748B]">{req.code}</span>
                    <StatusLabel status={req.status} />
                  </div>
                  <p className="text-sm font-semibold text-[#0F172A] mt-1.5">{req.title}</p>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B] mt-1.5">
                    <span>{getCategoryName(req.categoryId)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{req.providerName || 'Unassigned'}</span>
                    <span aria-hidden="true">·</span>
                    <UrgencyText urgency={req.urgency} />
                  </div>
                  {req.familyApproval === 'pending_approval' && (
                    <p className="text-xs font-medium text-[#B45309] mt-2">
                      Awaiting Family Admin approval
                    </p>
                  )}
                </button>
              );
            })}
          </div>

          {/* Detail & Progress Workflow Panel (Right 7 cols) */}
          {selectedRequest && (
            <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-6">
              {/* Title & Cost Header */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-[#E2E8F0]">
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#64748B]">
                    <span className="font-mono font-medium text-[#0F172A]">
                      {selectedRequest.code}
                    </span>
                    <span>·</span>
                    <span>{getCategoryName(selectedRequest.categoryId)}</span>
                    <span>·</span>
                    <span>Requested by {selectedRequest.requestedByName}</span>
                  </div>
                  <h3 className="font-display text-xl font-semibold text-[#0F172A] mt-1">
                    {selectedRequest.title}
                  </h3>
                </div>

                <div className="sm:text-right shrink-0">
                  <p className="text-xs text-[#64748B]">
                    {selectedRequest.finalCost !== null ? 'Final Cost' : 'Estimated Quote'}
                  </p>
                  <p className="font-mono text-xl font-semibold tabular-nums text-[#0F172A]">
                    ${selectedRequest.finalCost ?? selectedRequest.quotedCost ?? 0}
                  </p>
                </div>
              </div>

              {/* 5-Stage Progress Bar */}
              {selectedRequest.status !== 'Cancelled' ? (
                <div>
                  <div className="flex items-center justify-between text-xs font-medium text-[#64748B] mb-2">
                    <span>Workflow Progress</span>
                    <StatusLabel status={selectedRequest.status} />
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {WORKFLOW_STEPS.map((step, idx) => {
                      const currentIdx = WORKFLOW_STEPS.indexOf(selectedRequest.status);
                      const reached = idx <= currentIdx;
                      return (
                        <div key={step} className="space-y-1.5">
                          <div
                            className={`h-2 rounded-full transition-colors ${
                              reached ? 'bg-[#0F766E]' : 'bg-[#E2E8F0]'
                            }`}
                          />
                          <p
                            className={`text-[11px] truncate ${
                              reached ? 'font-semibold text-[#0F172A]' : 'text-[#94A3B8]'
                            }`}
                          >
                            {step}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="p-3 bg-[#FEF2F2] border border-[#FECACA] rounded-lg flex items-center justify-between">
                  <StatusLabel status="Cancelled" />
                  <span className="text-xs text-[#B91C1C]">
                    This request has been cancelled and will not be billed.
                  </span>
                </div>
              )}

              {/* Description & Metadata */}
              <div className="space-y-3">
                <p className="text-sm text-[#334155] leading-relaxed">
                  {selectedRequest.description}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 text-xs">
                  <div>
                    <span className="text-[#64748B] block">Assigned Provider</span>
                    <span className="font-medium text-[#0F172A] mt-0.5 block">
                      {selectedRequest.providerName || 'Pending assignment'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#64748B] block">Scheduled Window</span>
                    <span className="font-mono font-medium text-[#0F172A] mt-0.5 block tabular-nums">
                      {selectedRequest.scheduledSlot}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#64748B] block">Urgency & Payment</span>
                    <div className="flex items-center gap-2 mt-0.5">
                      <UrgencyText urgency={selectedRequest.urgency} />
                      <span className="text-[#CBD5E1]">·</span>
                      <span className="font-medium text-[#0F172A]">
                        {selectedRequest.paid ? 'Paid' : 'Unpaid'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Attached Photos */}
              {selectedRequest.photos.length > 0 && (
                <div>
                  <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B] mb-2">
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>Attached Reference Photos</span>
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {selectedRequest.photos.map((photo, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg overflow-hidden border border-[#E2E8F0] aspect-[4/3]"
                      >
                        <SafeImage
                          src={photo}
                          alt={`Reference ${idx + 1} for ${selectedRequest.title}`}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Role-Specific Actions Bar */}
              <div className="p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg space-y-4">
                <p className="text-xs font-semibold text-[#0F172A]">Available Actions</p>

                {/* Family Admin Approval Gate */}
                {isFamilyAdmin && selectedRequest.familyApproval === 'pending_approval' && (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-[#475569]">
                      Submitted by {selectedRequest.requestedByName}. Approve to send to provider.
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => approveMemberRequest(selectedRequest.id, false)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#B91C1C] bg-white border border-[#FECACA] rounded-lg cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Decline</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => approveMemberRequest(selectedRequest.id, true)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#0F766E] rounded-lg cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Approve Request</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Provider Actions */}
                {isProvider && selectedRequest.status === 'Pending' && (
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-2">
                      <label className="text-xs text-[#475569]">Quote ($)</label>
                      <input
                        type="number"
                        value={quoteInput}
                        onChange={(e) => setQuoteInput(e.target.value)}
                        className="w-24 px-2.5 py-1.5 text-xs font-mono bg-white border border-[#CBD5E1] rounded-lg"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateRequestStatus(selectedRequest.id, 'Accepted', {
                          quotedCost: Number(quoteInput) || 95,
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0F766E] rounded-lg cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Accept & Send Quote</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateRequestStatus(selectedRequest.id, 'Cancelled', {
                          note: 'Declined by provider due to schedule conflict.',
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#B91C1C] bg-white border border-[#FECACA] rounded-lg cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Decline</span>
                    </button>
                  </div>
                )}

                {isProvider && selectedRequest.status === 'Accepted' && (
                  <button
                    type="button"
                    onClick={() => updateRequestStatus(selectedRequest.id, 'Scheduled')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F766E] rounded-lg cursor-pointer"
                  >
                    <span>Confirm Appointment Slot</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}

                {isProvider && selectedRequest.status === 'Scheduled' && (
                  <button
                    type="button"
                    onClick={() => updateRequestStatus(selectedRequest.id, 'In Progress')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F766E] rounded-lg cursor-pointer"
                  >
                    <span>Mark On-Site / In Progress</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}

                {isProvider && selectedRequest.status === 'In Progress' && (
                  <div className="space-y-3">
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={workSummaryInput}
                        onChange={(e) => setWorkSummaryInput(e.target.value)}
                        placeholder="Work completed summary (parts replaced, checks done)..."
                        className="flex-1 px-3 py-1.5 text-xs bg-white border border-[#CBD5E1] rounded-lg"
                      />
                      <input
                        type="number"
                        value={quoteInput}
                        onChange={(e) => setQuoteInput(e.target.value)}
                        placeholder="Final $"
                        className="w-28 px-3 py-1.5 text-xs font-mono bg-white border border-[#CBD5E1] rounded-lg"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        updateRequestStatus(selectedRequest.id, 'Completed', {
                          finalCost: Number(quoteInput) || selectedRequest.quotedCost || 115,
                          workSummary:
                            workSummaryInput.trim() ||
                            'Service completed and tested on site.',
                        });
                        setWorkSummaryInput('');
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-lg cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Complete Job & Submit Final Invoice</span>
                    </button>
                  </div>
                )}

                {/* Family Scheduling, Payment & Cancel Controls */}
                {!isProvider &&
                  selectedRequest.status !== 'Completed' &&
                  selectedRequest.status !== 'Cancelled' && (
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setRescheduleOpen((o) => !o)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F172A] bg-white border border-[#CBD5E1] rounded-lg hover:bg-[#F1F5F9] cursor-pointer"
                      >
                        <CalendarClock className="w-3.5 h-3.5" />
                        <span>Reschedule</span>
                      </button>

                      {selectedRequest.status === 'Accepted' && (
                        <button
                          type="button"
                          onClick={() => updateRequestStatus(selectedRequest.id, 'Scheduled')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#0F766E] rounded-lg cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Confirm Schedule</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          updateRequestStatus(selectedRequest.id, 'Cancelled', {
                            note: 'Cancelled by household.',
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#B91C1C] bg-white border border-[#FECACA] rounded-lg hover:bg-[#FEF2F2] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Cancel Request</span>
                      </button>
                    </div>
                  )}

                {rescheduleOpen && (
                  <div className="pt-3 border-t border-[#E2E8F0] flex flex-wrap items-end gap-3">
                    <div>
                      <label className="block text-[11px] text-[#64748B] mb-1">New Date</label>
                      <input
                        type="date"
                        value={rescheduleDate}
                        onChange={(e) => setRescheduleDate(e.target.value)}
                        className="px-3 py-1.5 text-xs font-mono bg-white border border-[#CBD5E1] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#64748B] mb-1">Time Window</label>
                      <select
                        value={rescheduleSlot}
                        onChange={(e) => setRescheduleSlot(e.target.value)}
                        className="px-3 py-1.5 text-xs font-mono bg-white border border-[#CBD5E1] rounded-lg"
                      >
                        <option value="09:00 - 11:00">09:00 - 11:00</option>
                        <option value="11:00 - 13:00">11:00 - 13:00</option>
                        <option value="14:00 - 16:00">14:00 - 16:00</option>
                      </select>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        rescheduleRequest(selectedRequest.id, rescheduleDate, rescheduleSlot);
                        setRescheduleOpen(false);
                      }}
                      className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0F766E] rounded-lg cursor-pointer"
                    >
                      Save New Slot
                    </button>
                  </div>
                )}

                {/* Payment Settlement & Review after Completion */}
                {selectedRequest.status === 'Completed' && !isProvider && (
                  <div className="space-y-4">
                    {!selectedRequest.paid ? (
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-xs text-[#475569]">
                          Invoice ready: ${selectedRequest.finalCost ?? selectedRequest.quotedCost}
                        </span>
                        <button
                          type="button"
                          onClick={() => markRequestPaid(selectedRequest.id)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] rounded-lg cursor-pointer"
                        >
                          <CreditCard className="w-3.5 h-3.5" />
                          <span>Record Payment</span>
                        </button>
                      </div>
                    ) : (
                      <p className="text-xs font-medium text-[#15803D]">
                        Payment settled (${selectedRequest.finalCost ?? selectedRequest.quotedCost})
                      </p>
                    )}

                    {/* Review Form or Submitted Review */}
                    {existingReview ? (
                      <div className="pt-3 border-t border-[#E2E8F0]">
                        <p className="text-xs font-semibold text-[#0F172A]">Your Household Review</p>
                        <div className="flex items-center gap-1 mt-1">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={`w-3.5 h-3.5 ${
                                i < existingReview.rating
                                  ? 'fill-[#D97706] text-[#D97706]'
                                  : 'text-[#CBD5E1]'
                              }`}
                            />
                          ))}
                          <span className="text-xs text-[#64748B] ml-1.5">
                            {existingReview.createdAt}
                          </span>
                        </div>
                        <p className="text-xs text-[#334155] mt-1.5">{existingReview.comment}</p>
                      </div>
                    ) : (
                      <div className="pt-3 border-t border-[#E2E8F0] space-y-2.5">
                        <p className="text-xs font-semibold text-[#0F172A]">
                          Rate & Review {selectedRequest.providerName}
                        </p>
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onClick={() => setReviewRating(star)}
                              aria-label={`Rate ${star} stars`}
                              className="p-0.5 cursor-pointer"
                            >
                              <Star
                                className={`w-5 h-5 ${
                                  star <= reviewRating
                                    ? 'fill-[#D97706] text-[#D97706]'
                                    : 'text-[#CBD5E1]'
                                }`}
                              />
                            </button>
                          ))}
                        </div>
                        <textarea
                          rows={2}
                          value={reviewComment}
                          onChange={(e) => setReviewComment(e.target.value)}
                          placeholder="Share punctuality, workmanship, and pricing feedback..."
                          className="w-full px-3 py-2 text-xs bg-white border border-[#CBD5E1] rounded-lg resize-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!reviewComment.trim()) return;
                            submitReview({
                              requestId: selectedRequest.id,
                              rating: reviewRating,
                              comment: reviewComment,
                            });
                            setReviewComment('');
                          }}
                          className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#0F766E] rounded-lg cursor-pointer"
                        >
                          Publish Review
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Activity Timeline */}
              <div>
                <h4 className="font-display text-sm font-semibold text-[#0F172A] mb-3">
                  Activity Log
                </h4>
                <div className="space-y-3 border-t border-[#E2E8F0] pt-3">
                  {selectedRequest.timeline.map((entry) => (
                    <div key={entry.id} className="flex items-start justify-between gap-4 text-xs">
                      <div>
                        <span className="font-semibold text-[#0F172A]">{entry.status}</span>
                        <span className="text-[#64748B]"> · {entry.actor}</span>
                        <p className="text-[#475569] mt-0.5">{entry.note}</p>
                      </div>
                      <span className="font-mono text-[#64748B] whitespace-nowrap shrink-0">
                        {entry.timestamp}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
