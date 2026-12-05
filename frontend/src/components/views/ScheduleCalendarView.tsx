import React, { useState } from 'react';
import { Calendar, Clock, CalendarClock, XCircle } from 'lucide-react';
import { useAppState } from '../../context/AppStateContext';
import { StatusLabel } from '../ui/StatusDisplay';

const UPCOMING_DAYS = [
  { dateIso: '2026-11-22', label: 'Sun, Nov 22' },
  { dateIso: '2026-11-23', label: 'Mon, Nov 23' },
  { dateIso: '2026-11-24', label: 'Tue, Nov 24' },
  { dateIso: '2026-11-25', label: 'Wed, Nov 25' },
  { dateIso: '2026-11-26', label: 'Thu, Nov 26' },
  { dateIso: '2026-11-27', label: 'Fri, Nov 27' },
];

export const ScheduleCalendarView: React.FC = () => {
  const {
    currentUser,
    requests,
    providers,
    categories,
    rescheduleRequest,
    updateRequestStatus,
    toggleProviderSlot,
    openNewRequestModal,
  } = useAppState();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [newDate, setNewDate] = useState('2026-11-24');
  const [newSlot, setNewSlot] = useState('10:00 - 12:00');

  const isProvider = currentUser.role === 'service_provider';
  const currentProvider = isProvider
    ? providers.find((p) => p.id === currentUser.providerId)
    : null;

  const scheduledRequests = requests.filter((r) => {
    if (r.status === 'Completed' || r.status === 'Cancelled') return false;
    if (isProvider) return r.providerId === currentUser.providerId && r.familyApproval === 'approved';
    return true;
  });

  const getCategoryName = (id: string) =>
    categories.find((c) => c.id === id)?.name || id;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#0F172A] tracking-tight">
            {isProvider ? 'Provider Schedule & Open Windows' : 'Household Appointment Schedule'}
          </h2>
          <p className="text-sm text-[#475569] mt-1">
            Coordinate upcoming technician visits, reschedule time windows, or adjust availability.
          </p>
        </div>
        {!isProvider && (
          <button
            type="button"
            onClick={() => openNewRequestModal(null)}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg cursor-pointer whitespace-nowrap shrink-0"
          >
            Book Appointment
          </button>
        )}
      </div>

      {/* 6-Day Agenda Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {UPCOMING_DAYS.map((day) => {
          const dayJobs = scheduledRequests.filter(
            (r) =>
              r.preferredDate === day.dateIso ||
              (day.dateIso === '2026-11-22' && r.scheduledSlot.startsWith('Today'))
          );

          return (
            <div
              key={day.dateIso}
              className="bg-white border border-[#E2E8F0] rounded-xl flex flex-col overflow-hidden"
            >
              <div className="px-5 py-3.5 border-b border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between">
                <span className="font-display text-sm font-semibold text-[#0F172A]">
                  {day.label}
                </span>
                <span className="font-mono text-xs text-[#64748B] tabular-nums">
                  {dayJobs.length} {dayJobs.length === 1 ? 'visit' : 'visits'}
                </span>
              </div>

              <div className="p-5 space-y-4 flex-1">
                {dayJobs.length === 0 ? (
                  <p className="text-xs text-[#94A3B8] py-4">No appointments scheduled.</p>
                ) : (
                  dayJobs.map((job) => (
                    <div
                      key={job.id}
                      className="pb-4 last:pb-0 border-b last:border-b-0 border-[#E2E8F0] space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs text-[#0369A1] font-medium">
                          {job.code}
                        </span>
                        <StatusLabel status={job.status} />
                      </div>
                      <p className="text-sm font-semibold text-[#0F172A]">{job.title}</p>
                      <p className="text-xs text-[#64748B]">
                        {job.providerName || 'Pending Provider'} · {getCategoryName(job.categoryId)}
                      </p>
                      <p className="inline-flex items-center gap-1.5 text-xs font-mono text-[#334155]">
                        <Clock className="w-3.5 h-3.5 text-[#64748B]" />
                        {job.scheduledSlot}
                      </p>

                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(editingId === job.id ? null : job.id);
                            setNewDate(job.preferredDate);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#0F172A] bg-white border border-[#CBD5E1] rounded-md hover:bg-[#F8FAFC] cursor-pointer"
                        >
                          <CalendarClock className="w-3 h-3" />
                          <span>Reschedule</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateRequestStatus(job.id, 'Cancelled', {
                              note: 'Appointment cancelled from schedule view.',
                            })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#B91C1C] bg-white border border-[#FECACA] rounded-md hover:bg-[#FEF2F2] cursor-pointer"
                        >
                          <XCircle className="w-3 h-3" />
                          <span>Cancel</span>
                        </button>
                      </div>

                      {editingId === job.id && (
                        <div className="pt-2 space-y-2">
                          <input
                            type="date"
                            value={newDate}
                            onChange={(e) => setNewDate(e.target.value)}
                            className="w-full px-2.5 py-1.5 text-xs font-mono border border-[#CBD5E1] rounded-md"
                          />
                          <select
                            value={newSlot}
                            onChange={(e) => setNewSlot(e.target.value)}
                            className="w-full px-2.5 py-1.5 text-xs font-mono border border-[#CBD5E1] rounded-md"
                          >
                            <option value="09:00 - 11:00">09:00 - 11:00</option>
                            <option value="11:00 - 13:00">11:00 - 13:00</option>
                            <option value="14:00 - 16:00">14:00 - 16:00</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => {
                              rescheduleRequest(job.id, newDate, newSlot);
                              setEditingId(null);
                            }}
                            className="w-full py-1.5 text-xs font-semibold text-white bg-[#0F766E] rounded-md cursor-pointer"
                          >
                            Confirm New Time
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Provider Availability Slot Manager */}
      {isProvider && currentProvider && (
        <section className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-semibold text-[#0F172A]">
                Published Weekly Availability Slots
              </h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                Toggle time windows open or closed for household bookings.
              </p>
            </div>
            <Calendar className="w-5 h-5 text-[#64748B]" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {currentProvider.slots.map((slot) => (
              <button
                key={slot.id}
                type="button"
                onClick={() => toggleProviderSlot(currentProvider.id, slot.id)}
                className={`p-3.5 rounded-lg border text-left transition-colors cursor-pointer flex items-center justify-between ${
                  slot.available
                    ? 'bg-[#0F766E]/[0.06] border-[#0F766E] text-[#0F172A]'
                    : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#64748B]'
                }`}
              >
                <div>
                  <p className="text-xs font-semibold">{slot.dayLabel}</p>
                  <p className="font-mono text-xs mt-0.5 tabular-nums">{slot.timeWindow}</p>
                </div>
                <span
                  className={`text-xs font-semibold ${
                    slot.available ? 'text-[#0F766E]' : 'text-[#64748B]'
                  }`}
                >
                  {slot.available ? 'Open' : 'Blocked'}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
