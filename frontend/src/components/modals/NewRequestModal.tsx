import React, { useEffect, useState } from 'react';
import { X, Upload, ImagePlus, Trash2 } from 'lucide-react';
import { useAppState } from '../../context/AppStateContext';
import { ASSETS } from '../../data/seedData';
import { UrgencyLevel } from '../../types';
import { SafeImage } from '../ui/SafeImage';

export const NewRequestModal: React.FC = () => {
  const {
    isNewRequestModalOpen,
    closeNewRequestModal,
    preselectedProviderId,
    categories,
    providers,
    createServiceRequest,
    currentUser,
    setActiveView,
  } = useAppState();

  const activeCategories = categories.filter((c) => c.active);
  const verifiedProviders = providers.filter((p) => p.verificationStatus === 'verified');

  const preselectedProvider = preselectedProviderId
    ? providers.find((p) => p.id === preselectedProviderId)
    : null;

  const [categoryId, setCategoryId] = useState(
    preselectedProvider?.categoryId || activeCategories[0]?.id || 'plumbing'
  );
  const [providerId, setProviderId] = useState<string>(preselectedProvider?.id || '');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [urgency, setUrgency] = useState<UrgencyLevel>('Standard');
  const [preferredDate, setPreferredDate] = useState('2026-11-24');
  const [scheduledSlot, setScheduledSlot] = useState('10:00 - 12:00');
  const [photos, setPhotos] = useState<string[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isNewRequestModalOpen) {
      if (preselectedProvider) {
        setCategoryId(preselectedProvider.categoryId);
        setProviderId(preselectedProvider.id);
        const firstAvailable = preselectedProvider.slots.find((s) => s.available);
        if (firstAvailable) {
          setPreferredDate(firstAvailable.dateIso);
          setScheduledSlot(firstAvailable.timeWindow);
        }
      } else {
        setProviderId('');
      }
      setError('');
    }
  }, [isNewRequestModalOpen, preselectedProvider]);

  if (!isNewRequestModalOpen) return null;

  const matchingProviders = verifiedProviders.filter((p) => p.categoryId === categoryId);
  const chosenProvider = providers.find((p) => p.id === providerId);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setPhotos((prev) => [...prev, reader.result as string]);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      setError('Please enter a service title and brief issue description.');
      return;
    }

    createServiceRequest({
      categoryId,
      providerId: providerId || null,
      title,
      description,
      urgency,
      preferredDate,
      scheduledSlot: `${preferredDate} · ${scheduledSlot}`,
      estimatedCost: chosenProvider ? chosenProvider.hourlyRate : null,
      photos,
    });

    setTitle('');
    setDescription('');
    setPhotos([]);
    closeNewRequestModal();
    setActiveView('requests');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F172A]/45"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-request-title"
    >
      <div className="w-full max-w-xl bg-white border border-[#E2E8F0] rounded-xl shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between shrink-0">
          <div>
            <h2 id="new-request-title" className="font-display text-lg font-semibold text-[#0F172A]">
              Request Household Service
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              {currentUser.role === 'family_member'
                ? 'Family Admin will review and approve dispatch.'
                : 'Auto-approved as Family Admin.'}
            </p>
          </div>
          <button
            type="button"
            onClick={closeNewRequestModal}
            aria-label="Close modal"
            className="p-1.5 text-[#64748B] hover:text-[#0F172A] rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto">
          {error && (
            <div className="p-3 text-xs font-medium text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1.5">
                Service Category
              </label>
              <select
                value={categoryId}
                onChange={(e) => {
                  setCategoryId(e.target.value);
                  setProviderId('');
                }}
                className="w-full px-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg"
              >
                {activeCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1.5">
                Preferred Provider
              </label>
              <select
                value={providerId}
                onChange={(e) => setProviderId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg"
              >
                <option value="">Any verified provider in category</option>
                {matchingProviders.map((prov) => (
                  <option key={prov.id} value={prov.id}>
                    {prov.name} — ${prov.hourlyRate}/hr ({prov.rating}★)
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1.5">
              Issue Summary
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Guest bathroom faucet dripping steadily"
              className="w-full px-3.5 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#334155] mb-1.5">
              Detailed Notes & Location in Home
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe symptoms, shut-off access, or entry instructions..."
              className="w-full px-3.5 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1.5">Urgency</label>
              <select
                value={urgency}
                onChange={(e) => setUrgency(e.target.value as UrgencyLevel)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg"
              >
                <option value="Standard">Standard</option>
                <option value="Urgent">Urgent (48h)</option>
                <option value="Emergency">Emergency (Same Day)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1.5">
                Preferred Date
              </label>
              <input
                type="date"
                value={preferredDate}
                onChange={(e) => setPreferredDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#CBD5E1] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1.5">
                Time Window
              </label>
              <select
                value={scheduledSlot}
                onChange={(e) => setScheduledSlot(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#CBD5E1] rounded-lg"
              >
                {chosenProvider && chosenProvider.slots.some((s) => s.available) ? (
                  chosenProvider.slots
                    .filter((s) => s.available)
                    .map((s) => (
                      <option key={s.id} value={s.timeWindow}>
                        {s.dayLabel} · {s.timeWindow}
                      </option>
                    ))
                ) : (
                  <>
                    <option value="08:30 - 10:30">08:30 - 10:30</option>
                    <option value="10:00 - 12:00">10:00 - 12:00</option>
                    <option value="13:00 - 15:00">13:00 - 15:00</option>
                    <option value="15:30 - 17:30">15:30 - 17:30</option>
                  </>
                )}
              </select>
            </div>
          </div>

          {/* Photo Attachments */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-[#334155]">
                Attach Photos (optional)
              </label>
              <button
                type="button"
                onClick={() => {
                  if (!photos.includes(ASSETS.plumbingIssuePhoto)) {
                    setPhotos((prev) => [...prev, ASSETS.plumbingIssuePhoto]);
                  }
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0F766E] hover:text-[#115E59] cursor-pointer"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                <span>Attach sample issue photo</span>
              </button>
            </div>

            <label className="flex items-center justify-center gap-2 px-4 py-3 border border-dashed border-[#CBD5E1] rounded-lg bg-[#F8FAFC] hover:bg-[#F1F5F9] cursor-pointer text-xs text-[#475569] transition-colors">
              <Upload className="w-4 h-4 text-[#64748B]" />
              <span>Upload JPG or PNG photos from device</span>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>

            {photos.length > 0 && (
              <div className="grid grid-cols-3 gap-3 mt-3">
                {photos.map((photo, idx) => (
                  <div key={idx} className="relative group rounded-lg overflow-hidden border border-[#E2E8F0] aspect-[4/3]">
                    <SafeImage
                      src={photo}
                      alt={`Attached issue ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setPhotos((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Remove photo"
                      className="absolute top-1.5 right-1.5 p-1 bg-[#0F172A]/75 text-white rounded-md hover:bg-[#B91C1C] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-[#E2E8F0] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={closeNewRequestModal}
              className="px-4 py-2 text-xs font-medium text-[#475569] bg-white border border-[#CBD5E1] rounded-lg hover:bg-[#F8FAFC] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg transition-colors cursor-pointer"
            >
              Submit Request
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
