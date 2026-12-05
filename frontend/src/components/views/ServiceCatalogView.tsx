import React, { useState } from 'react';
import { Search, Star, MapPin, Clock, X, Check } from 'lucide-react';
import { useAppState } from '../../context/AppStateContext';
import { ServiceProvider } from '../../types';
import { SafeImage } from '../ui/SafeImage';
import { VerificationText } from '../ui/StatusDisplay';

export const ServiceCatalogView: React.FC = () => {
  const { categories, providers, reviews, openNewRequestModal } = useAppState();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [verifiedOnly, setVerifiedOnly] = useState(true);
  const [inspectedProvider, setInspectedProvider] = useState<ServiceProvider | null>(null);

  const activeCategories = categories.filter((c) => c.active);

  const filteredProviders = providers.filter((p) => {
    if (verifiedOnly && p.verificationStatus !== 'verified') return false;
    if (p.verificationStatus === 'suspended') return false;
    if (selectedCategory !== 'all' && p.categoryId !== selectedCategory) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        p.businessName.toLowerCase().includes(q) ||
        p.bio.toLowerCase().includes(q) ||
        p.offerings.some((o) => o.title.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const getCategoryName = (id: string) =>
    categories.find((c) => c.id === id)?.name || id;

  return (
    <div className="space-y-6">
      {/* Header & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#0F172A] tracking-tight">
            Household Service Catalog
          </h2>
          <p className="text-sm text-[#475569] mt-1">
            Compare vetted local professionals, transparent rates, and live appointment windows.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search plumbing, gutter, oil..."
              className="w-full pl-9 pr-3.5 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg"
            />
          </div>
          <button
            type="button"
            onClick={() => setVerifiedOnly((v) => !v)}
            className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              verifiedOnly
                ? 'bg-[#0F766E]/10 border-[#0F766E] text-[#0F766E]'
                : 'bg-white border-[#CBD5E1] text-[#475569]'
            }`}
          >
            {verifiedOnly ? 'Verified Only' : 'Include Pending'}
          </button>
        </div>
      </div>

      {/* Category Segmented Filter Tabs */}
      <div className="flex items-center gap-1.5 p-1 bg-[#E2E8F0]/60 rounded-lg overflow-x-auto">
        <button
          type="button"
          onClick={() => setSelectedCategory('all')}
          className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            selectedCategory === 'all'
              ? 'bg-white text-[#0F172A] shadow-sm'
              : 'text-[#475569] hover:text-[#0F172A]'
          }`}
        >
          All Categories
        </button>
        {activeCategories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSelectedCategory(cat.id)}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              selectedCategory === cat.id
                ? 'bg-white text-[#0F172A] shadow-sm'
                : 'text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Provider Grid */}
      {filteredProviders.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-12 text-center">
          <p className="text-sm font-medium text-[#0F172A]">No matching service providers found</p>
          <p className="text-xs text-[#64748B] mt-1">
            Try clearing your search query or switching back to All Categories.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('all');
              setSearchQuery('');
            }}
            className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] rounded-lg cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredProviders.map((prov) => {
            const openSlotsCount = prov.slots.filter((s) => s.available).length;
            return (
              <article
                key={prov.id}
                className="bg-white border border-[#E2E8F0] rounded-xl p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-4">
                  <div className="flex items-start gap-3.5">
                    <SafeImage
                      src={prov.avatarUrl}
                      alt={prov.name}
                      fallbackText={prov.name}
                      className="w-12 h-12 rounded-full object-cover shrink-0 border border-[#E2E8F0]"
                    />
                    <div className="min-w-0 flex-1">
                      <h3 className="font-display text-base font-semibold text-[#0F172A] truncate">
                        {prov.businessName}
                      </h3>
                      <p className="text-xs text-[#64748B] mt-0.5 truncate">
                        {prov.name} · {getCategoryName(prov.categoryId)}
                      </p>
                      <div className="flex items-center gap-2 mt-1.5">
                        <VerificationText status={prov.verificationStatus} />
                      </div>
                    </div>
                  </div>

                  <p className="text-sm text-[#475569] leading-relaxed line-clamp-2">{prov.bio}</p>

                  {/* Unboxed Metadata Row */}
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#475569] pt-1">
                    <span className="inline-flex items-center gap-1 font-mono font-semibold tabular-nums text-[#0F172A]">
                      <Star className="w-3.5 h-3.5 fill-[#D97706] text-[#D97706]" />
                      {prov.rating} ({prov.reviewCount})
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{prov.completedJobs} jobs</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono font-semibold tabular-nums text-[#0F172A]">
                      ${prov.hourlyRate}/hr
                    </span>
                  </div>

                  <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between text-xs text-[#64748B]">
                    <span className="inline-flex items-center gap-1 truncate">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{prov.serviceArea}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums text-[#0F766E] shrink-0">
                      <Clock className="w-3.5 h-3.5" />
                      {openSlotsCount} open slots
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setInspectedProvider(prov)}
                    className="flex-1 px-3 py-2 text-xs font-medium text-[#0F172A] bg-white border border-[#CBD5E1] rounded-lg hover:bg-[#F8FAFC] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    View Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => openNewRequestModal(prov.id)}
                    className="flex-1 px-3 py-2 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Book Service
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Provider Profile & Reviews Drawer */}
      {inspectedProvider && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#0F172A]/40"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg bg-white h-full overflow-y-auto border-l border-[#E2E8F0] flex flex-col">
            <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between sticky top-0 bg-white z-10">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#0F172A]">
                  {inspectedProvider.businessName}
                </h3>
                <p className="text-xs text-[#64748B]">
                  {inspectedProvider.name} · {getCategoryName(inspectedProvider.categoryId)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectedProvider(null)}
                aria-label="Close profile"
                className="p-1.5 text-[#64748B] hover:text-[#0F172A] rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6 flex-1">
              <div className="flex items-center gap-4">
                <SafeImage
                  src={inspectedProvider.avatarUrl}
                  alt={inspectedProvider.name}
                  fallbackText={inspectedProvider.name}
                  className="w-16 h-16 rounded-full object-cover border border-[#E2E8F0]"
                />
                <div className="space-y-1">
                  <VerificationText status={inspectedProvider.verificationStatus} />
                  <p className="text-xs text-[#475569]">
                    {inspectedProvider.yearsExperience} years experience · {inspectedProvider.serviceArea}
                  </p>
                  <p className="text-xs font-mono text-[#0F172A] tabular-nums">
                    {inspectedProvider.phone} · {inspectedProvider.email}
                  </p>
                </div>
              </div>

              <p className="text-sm text-[#334155] leading-relaxed">{inspectedProvider.bio}</p>

              {/* Standard Offerings */}
              <div>
                <h4 className="font-display text-sm font-semibold text-[#0F172A] mb-3">
                  Published Services & Rates
                </h4>
                <div className="border border-[#E2E8F0] rounded-lg divide-y divide-[#E2E8F0]">
                  {inspectedProvider.offerings.map((off) => (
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
              </div>

              {/* Availability Slots */}
              <div>
                <h4 className="font-display text-sm font-semibold text-[#0F172A] mb-3">
                  Available Appointment Windows
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {inspectedProvider.slots.map((slot) => (
                    <button
                      key={slot.id}
                      type="button"
                      disabled={!slot.available}
                      onClick={() => {
                        const targetId = inspectedProvider.id;
                        setInspectedProvider(null);
                        openNewRequestModal(targetId);
                      }}
                      className={`px-3 py-2.5 text-left rounded-lg border text-xs transition-colors ${
                        slot.available
                          ? 'bg-white border-[#CBD5E1] hover:border-[#0F766E] cursor-pointer'
                          : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#94A3B8] cursor-not-allowed'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-[#0F172A]">{slot.dayLabel}</span>
                        {slot.available && <Check className="w-3.5 h-3.5 text-[#0F766E]" />}
                      </div>
                      <p className="font-mono mt-0.5 tabular-nums">{slot.timeWindow}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Verified Reviews */}
              <div>
                <h4 className="font-display text-sm font-semibold text-[#0F172A] mb-3">
                  Household Reviews
                </h4>
                <div className="space-y-3">
                  {reviews.filter(
                    (r) =>
                      r.providerId === inspectedProvider.id && r.moderationStatus === 'published'
                  ).length === 0 ? (
                    <p className="text-xs text-[#64748B]">No published reviews yet.</p>
                  ) : (
                    reviews
                      .filter(
                        (r) =>
                          r.providerId === inspectedProvider.id &&
                          r.moderationStatus === 'published'
                      )
                      .map((rev) => (
                        <div key={rev.id} className="p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-[#0F172A]">{rev.authorName}</span>
                            <span className="font-mono text-[#64748B]">{rev.createdAt}</span>
                          </div>
                          <div className="flex items-center gap-1 mt-1 text-xs font-mono text-[#0F172A]">
                            <Star className="w-3.5 h-3.5 fill-[#D97706] text-[#D97706]" />
                            <span>{rev.rating}.0</span>
                            <span className="text-[#64748B]">· {rev.requestTitle}</span>
                          </div>
                          <p className="text-xs text-[#334155] mt-2 leading-relaxed">{rev.comment}</p>
                        </div>
                      ))
                  )}
                </div>
              </div>
            </div>

            <div className="p-5 border-t border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-end gap-3 sticky bottom-0">
              <button
                type="button"
                onClick={() => setInspectedProvider(null)}
                className="px-4 py-2 text-xs font-medium text-[#475569] bg-white border border-[#CBD5E1] rounded-lg cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = inspectedProvider.id;
                  setInspectedProvider(null);
                  openNewRequestModal(id);
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg cursor-pointer"
              >
                Request & Book Slot
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
