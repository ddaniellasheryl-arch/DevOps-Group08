import React, { useState } from 'react';
import { Star, Plus, Check, Calendar } from 'lucide-react';
import { useAppState } from '../../context/AppStateContext';
import { SafeImage } from '../ui/SafeImage';
import { StatusLabel, VerificationText } from '../ui/StatusDisplay';

export const ProviderWorkspaceView: React.FC = () => {
  const {
    currentUser,
    providers,
    requests,
    reviews,
    toggleProviderSlot,
    addProviderOffering,
    updateProviderProfile,
    setActiveView,
  } = useAppState();

  const provider =
    providers.find((p) => p.id === currentUser.providerId) || providers[0];

  const [bio, setBio] = useState(provider.bio);
  const [hourlyRate, setHourlyRate] = useState(String(provider.hourlyRate));
  const [serviceArea, setServiceArea] = useState(provider.serviceArea);
  const [profileSaved, setProfileSaved] = useState(false);

  const [offTitle, setOffTitle] = useState('');
  const [offPrice, setOffPrice] = useState('120');
  const [offType, setOffType] = useState<'flat' | 'hourly'>('flat');
  const [offDuration, setOffDuration] = useState('60 mins');

  const providerJobs = requests.filter(
    (r) =>
      (r.providerId === provider.id || r.providerId === null) &&
      r.familyApproval === 'approved'
  );
  const activeQueue = providerJobs.filter(
    (r) => r.status !== 'Completed' && r.status !== 'Cancelled'
  );
  const earnedTotal = providerJobs
    .filter((r) => r.status === 'Completed')
    .reduce((sum, r) => sum + (r.finalCost ?? r.quotedCost ?? 0), 0);

  const providerReviews = reviews.filter(
    (rev) => rev.providerId === provider.id && rev.moderationStatus === 'published'
  );

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProviderProfile(provider.id, {
      bio,
      hourlyRate: Number(hourlyRate) || provider.hourlyRate,
      serviceArea,
    });
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 2000);
  };

  const handleAddOffering = (e: React.FormEvent) => {
    e.preventDefault();
    if (!offTitle.trim()) return;
    addProviderOffering(provider.id, {
      title: offTitle.trim(),
      priceType: offType,
      price: Number(offPrice) || 95,
      durationEstimate: offDuration,
    });
    setOffTitle('');
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <SafeImage
            src={provider.avatarUrl}
            alt={provider.name}
            fallbackText={provider.name}
            className="w-14 h-14 rounded-full object-cover border border-[#E2E8F0]"
          />
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#0F172A] tracking-tight">
              {provider.businessName}
            </h2>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B] mt-1">
              <span>{provider.name}</span>
              <span>·</span>
              <VerificationText status={provider.verificationStatus} />
              <span>·</span>
              <span className="inline-flex items-center gap-1 font-mono text-[#0F172A]">
                <Star className="w-3.5 h-3.5 fill-[#D97706] text-[#D97706]" />
                {provider.rating} ({provider.reviewCount} reviews)
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setActiveView('requests')}
          className="px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg cursor-pointer whitespace-nowrap shrink-0"
        >
          Open Job Queue ({activeQueue.length})
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <p className="text-xs text-[#64748B]">Active Job Queue</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#0F172A] mt-2">
            {activeQueue.length}
          </p>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <p className="text-xs text-[#64748B]">Completed Platform Jobs</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#0F172A] mt-2">
            {provider.completedJobs}
          </p>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <p className="text-xs text-[#64748B]">Recorded Billings</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#15803D] mt-2">
            ${earnedTotal.toLocaleString()}
          </p>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <p className="text-xs text-[#64748B]">Hourly Standard Rate</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#0F172A] mt-2">
            ${provider.hourlyRate}/hr
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left 2 Cols: Job Queue Summary + Availability Slots + Service Pricing */}
        <div className="lg:col-span-2 space-y-6">
          {/* Job Queue Snapshot */}
          <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-[#0F172A]">
                Assigned Household Requests
              </h3>
              <button
                type="button"
                onClick={() => setActiveView('requests')}
                className="text-xs font-semibold text-[#0F766E] hover:underline cursor-pointer"
              >
                Manage statuses
              </button>
            </div>
            <div className="divide-y divide-[#E2E8F0]">
              {activeQueue.length === 0 ? (
                <p className="p-6 text-xs text-[#64748B]">No pending or scheduled requests.</p>
              ) : (
                activeQueue.map((job) => (
                  <div
                    key={job.id}
                    onClick={() => setActiveView('requests')}
                    className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-[#F8FAFC] cursor-pointer"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#0F172A]">{job.title}</p>
                      <p className="text-xs text-[#64748B] mt-0.5">
                        <span className="font-mono">{job.code}</span> · {job.scheduledSlot} · Requested by {job.requestedByName}
                      </p>
                    </div>
                    <div className="flex items-center gap-4 shrink-0">
                      <StatusLabel status={job.status} />
                      <span className="font-mono text-xs font-semibold tabular-nums text-[#0F172A]">
                        ${job.quotedCost ?? provider.hourlyRate}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Service Offerings & Pricing */}
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
            <h3 className="font-display text-base font-semibold text-[#0F172A]">
              Service Menu & Standard Pricing
            </h3>
            <div className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-lg">
              {provider.offerings.map((off) => (
                <div key={off.id} className="px-4 py-3 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-[#0F172A]">{off.title}</p>
                    <p className="text-xs text-[#64748B]">{off.durationEstimate}</p>
                  </div>
                  <span className="font-mono text-sm font-semibold tabular-nums text-[#0F172A]">
                    ${off.price}
                    {off.priceType === 'hourly' ? '/hr' : ''}
                  </span>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddOffering} className="pt-2 grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <input
                type="text"
                value={offTitle}
                onChange={(e) => setOffTitle(e.target.value)}
                placeholder="New service item..."
                className="sm:col-span-2 px-3 py-2 text-xs border border-[#CBD5E1] rounded-lg"
              />
              <div className="flex gap-2">
                <input
                  type="number"
                  value={offPrice}
                  onChange={(e) => setOffPrice(e.target.value)}
                  className="w-20 px-2.5 py-2 text-xs font-mono border border-[#CBD5E1] rounded-lg"
                />
                <select
                  value={offType}
                  onChange={(e) => setOffType(e.target.value as 'flat' | 'hourly')}
                  className="flex-1 px-2 py-2 text-xs border border-[#CBD5E1] rounded-lg"
                >
                  <option value="flat">Flat</option>
                  <option value="hourly">Hourly</option>
                </select>
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-semibold text-white bg-[#0F766E] rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Service</span>
              </button>
            </form>
          </div>

          {/* Availability Windows */}
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-semibold text-[#0F172A]">
                  Weekly Availability Windows
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Click any slot to open or block bookings from households.
                </p>
              </div>
              <Calendar className="w-4 h-4 text-[#64748B]" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {provider.slots.map((slot) => (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => toggleProviderSlot(provider.id, slot.id)}
                  className={`px-4 py-3 rounded-lg border text-left flex items-center justify-between cursor-pointer transition-colors ${
                    slot.available
                      ? 'bg-[#0F766E]/[0.06] border-[#0F766E]'
                      : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#64748B]'
                  }`}
                >
                  <div>
                    <p className="text-xs font-semibold text-[#0F172A]">{slot.dayLabel}</p>
                    <p className="font-mono text-xs mt-0.5 tabular-nums">{slot.timeWindow}</p>
                  </div>
                  <span className="text-xs font-semibold text-[#0F766E]">
                    {slot.available ? 'Available' : 'Blocked'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Col: Profile Editor & Recent Reviews */}
        <div className="space-y-6">
          <form
            onSubmit={handleSaveProfile}
            className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4"
          >
            <h3 className="font-display text-base font-semibold text-[#0F172A]">
              Provider Profile Details
            </h3>
            <div>
              <label className="block text-xs font-medium text-[#64748B] mb-1">
                Base Hourly Rate ($)
              </label>
              <input
                type="number"
                value={hourlyRate}
                onChange={(e) => setHourlyRate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-[#CBD5E1] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#64748B] mb-1">
                Service Coverage Area
              </label>
              <input
                type="text"
                value={serviceArea}
                onChange={(e) => setServiceArea(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#64748B] mb-1">
                Public Bio
              </label>
              <textarea
                rows={4}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg resize-none"
              />
            </div>
            <div className="flex items-center justify-between">
              {profileSaved ? (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#15803D]">
                  <Check className="w-3.5 h-3.5" />
                  Profile updated
                </span>
              ) : (
                <span />
              )}
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] rounded-lg cursor-pointer"
              >
                Save Profile
              </button>
            </div>
          </form>

          <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3">
            <h3 className="font-display text-base font-semibold text-[#0F172A]">
              Recent Client Reviews
            </h3>
            {providerReviews.length === 0 ? (
              <p className="text-xs text-[#64748B]">No reviews yet.</p>
            ) : (
              providerReviews.map((rev) => (
                <div key={rev.id} className="pt-3 first:pt-0 border-t first:border-t-0 border-[#E2E8F0]">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#0F172A]">{rev.authorName}</span>
                    <span className="font-mono text-[#0F172A] inline-flex items-center gap-0.5">
                      <Star className="w-3 h-3 fill-[#D97706] text-[#D97706]" />
                      {rev.rating}.0
                    </span>
                  </div>
                  <p className="text-xs text-[#475569] mt-1 leading-relaxed">{rev.comment}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
