import React, { useState } from 'react';
import { ShieldCheck, EyeOff, Check, Plus, Star } from 'lucide-react';
import { useAppState } from '../../context/AppStateContext';
import { VerificationText } from '../ui/StatusDisplay';

export const PlatformAdminView: React.FC = () => {
  const {
    categories,
    providers,
    reviews,
    requests,
    addCategory,
    toggleCategoryActive,
    updateProviderVerification,
    moderateReview,
  } = useAppState();

  const [activeTab, setActiveTab] = useState<'providers' | 'categories' | 'reviews'>('providers');

  // New Category Form
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catRange, setCatRange] = useState('$60 - $120 / hr');

  const pendingVerificationCount = providers.filter(
    (p) => p.verificationStatus === 'pending'
  ).length;
  const flaggedReviewsCount = reviews.filter((r) => r.moderationStatus === 'flagged').length;

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    addCategory({
      name: catName.trim(),
      description: catDesc.trim() || 'Verified residential household service category.',
      active: true,
      typicalRateRange: catRange.trim() || '$60 - $120 / hr',
    });
    setCatName('');
    setCatDesc('');
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-2xl font-semibold text-[#0F172A] tracking-tight">
          Platform Administration Console
        </h2>
        <p className="text-sm text-[#475569] mt-1">
          Verify household service providers, manage service categories, and moderate platform reviews.
        </p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <p className="text-xs text-[#64748B]">Active Categories</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#0F172A] mt-2">
            {categories.filter((c) => c.active).length}
          </p>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <p className="text-xs text-[#64748B]">Pending Provider Verifications</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#B45309] mt-2">
            {pendingVerificationCount}
          </p>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <p className="text-xs text-[#64748B]">Flagged Reviews Queue</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#B91C1C] mt-2">
            {flaggedReviewsCount}
          </p>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
          <p className="text-xs text-[#64748B]">Tracked Service Requests</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#0F172A] mt-2">
            {requests.length}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="inline-flex items-center gap-1 p-1 bg-[#E2E8F0]/60 rounded-lg">
        <button
          type="button"
          onClick={() => setActiveTab('providers')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
            activeTab === 'providers'
              ? 'bg-white text-[#0F172A] shadow-sm'
              : 'text-[#475569] hover:text-[#0F172A]'
          }`}
        >
          Provider Verification ({providers.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('categories')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
            activeTab === 'categories'
              ? 'bg-white text-[#0F172A] shadow-sm'
              : 'text-[#475569] hover:text-[#0F172A]'
          }`}
        >
          Service Categories ({categories.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('reviews')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
            activeTab === 'reviews'
              ? 'bg-white text-[#0F172A] shadow-sm'
              : 'text-[#475569] hover:text-[#0F172A]'
          }`}
        >
          Review Moderation ({reviews.length})
        </button>
      </div>

      {/* Tab 1: Provider Verification */}
      {activeTab === 'providers' && (
        <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-medium text-[#64748B]">
                  <th className="py-3 px-6">Provider & Business</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Experience</th>
                  <th className="py-3 px-4">Verification</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-sm">
                {providers.map((prov) => (
                  <tr key={prov.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-4 px-6">
                      <p className="font-semibold text-[#0F172A]">{prov.businessName}</p>
                      <p className="text-xs text-[#64748B]">
                        {prov.name} · {prov.email}
                      </p>
                    </td>
                    <td className="py-4 px-4 text-xs text-[#475569]">
                      {categories.find((c) => c.id === prov.categoryId)?.name || prov.categoryId}
                    </td>
                    <td className="py-4 px-4 font-mono text-xs text-[#475569] tabular-nums">
                      {prov.yearsExperience} yrs · ${prov.hourlyRate}/hr
                    </td>
                    <td className="py-4 px-4">
                      <VerificationText status={prov.verificationStatus} />
                    </td>
                    <td className="py-4 px-6 text-right space-x-2 whitespace-nowrap">
                      {prov.verificationStatus !== 'verified' && (
                        <button
                          type="button"
                          onClick={() => updateProviderVerification(prov.id, 'verified')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#0F766E] rounded-lg cursor-pointer"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>Verify</span>
                        </button>
                      )}
                      {prov.verificationStatus !== 'suspended' && (
                        <button
                          type="button"
                          onClick={() => updateProviderVerification(prov.id, 'suspended')}
                          className="px-3 py-1.5 text-xs font-medium text-[#B91C1C] bg-white border border-[#FECACA] rounded-lg cursor-pointer"
                        >
                          Suspend
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Service Categories */}
      {activeTab === 'categories' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <div className="lg:col-span-2 bg-white border border-[#E2E8F0] rounded-xl divide-y divide-[#E2E8F0]">
            {categories.map((cat) => (
              <div key={cat.id} className="px-6 py-4 flex items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-[#0F172A]">{cat.name}</p>
                    <span className="font-mono text-xs text-[#64748B]">{cat.typicalRateRange}</span>
                  </div>
                  <p className="text-xs text-[#64748B] mt-0.5">{cat.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleCategoryActive(cat.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer shrink-0 ${
                    cat.active
                      ? 'bg-[#0F766E]/10 border-[#0F766E] text-[#0F766E]'
                      : 'bg-[#F8FAFC] border-[#CBD5E1] text-[#64748B]'
                  }`}
                >
                  {cat.active ? 'Active' : 'Disabled'}
                </button>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleAddCategory}
            className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4"
          >
            <h3 className="font-display text-base font-semibold text-[#0F172A]">
              Add Service Category
            </h3>
            <input
              type="text"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Category name (e.g. Pest Control)"
              className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
            />
            <input
              type="text"
              value={catRange}
              onChange={(e) => setCatRange(e.target.value)}
              placeholder="Typical rate range ($75 - $150)"
              className="w-full px-3 py-2 text-sm font-mono border border-[#CBD5E1] rounded-lg"
            />
            <textarea
              rows={3}
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
              placeholder="Scope of residential work covered..."
              className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg resize-none"
            />
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-semibold text-white bg-[#0F766E] rounded-lg cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Category</span>
            </button>
          </form>
        </div>
      )}

      {/* Tab 3: Review Moderation */}
      {activeTab === 'reviews' && (
        <div className="bg-white border border-[#E2E8F0] rounded-xl divide-y divide-[#E2E8F0]">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-[#0F172A]">{rev.providerName}</span>
                  <span className="text-[#64748B]">· Reviewed by {rev.authorName}</span>
                  <span className="inline-flex items-center gap-0.5 font-mono text-[#0F172A]">
                    <Star className="w-3.5 h-3.5 fill-[#D97706] text-[#D97706]" />
                    {rev.rating}.0
                  </span>
                  <span
                    className={`font-medium ${
                      rev.moderationStatus === 'published'
                        ? 'text-[#15803D]'
                        : rev.moderationStatus === 'flagged'
                        ? 'text-[#B91C1C]'
                        : 'text-[#64748B]'
                    }`}
                  >
                    · {rev.moderationStatus.charAt(0).toUpperCase() + rev.moderationStatus.slice(1)}
                  </span>
                </div>
                <p className="text-sm text-[#334155]">{rev.comment}</p>
                {rev.flagReason && (
                  <p className="text-xs text-[#B91C1C]">Flag note: {rev.flagReason}</p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {rev.moderationStatus !== 'published' && (
                  <button
                    type="button"
                    onClick={() => moderateReview(rev.id, 'published')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#0F766E] rounded-lg cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Approve</span>
                  </button>
                )}
                {rev.moderationStatus !== 'hidden' && (
                  <button
                    type="button"
                    onClick={() => moderateReview(rev.id, 'hidden')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#475569] bg-white border border-[#CBD5E1] rounded-lg hover:bg-[#F8FAFC] cursor-pointer"
                  >
                    <EyeOff className="w-3.5 h-3.5" />
                    <span>Hide</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
