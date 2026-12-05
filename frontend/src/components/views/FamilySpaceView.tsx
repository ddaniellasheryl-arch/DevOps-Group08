import React, { useState } from 'react';
import { Copy, Check, UserPlus, Trash2 } from 'lucide-react';
import { useAppState } from '../../context/AppStateContext';
import { SafeImage } from '../ui/SafeImage';

export const FamilySpaceView: React.FC = () => {
  const {
    currentUser,
    familySpace,
    inviteFamilyMember,
    updateMemberRole,
    removeMember,
    updateFamilyBudget,
  } = useAppState();

  const isAdmin = currentUser.role === 'family_admin';
  const [copied, setCopied] = useState(false);

  // Invite Form State
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRelation, setInviteRelation] = useState('');
  const [inviteRole, setInviteRole] = useState<'family_member' | 'family_admin'>('family_member');

  // Household Settings State
  const [budgetInput, setBudgetInput] = useState(String(familySpace.monthlyBudget));
  const [addressInput, setAddressInput] = useState(familySpace.address);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleCopyInvite = () => {
    navigator.clipboard?.writeText(familySpace.inviteCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleInviteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteName.trim() || !inviteEmail.trim()) return;
    inviteFamilyMember(inviteName, inviteEmail, inviteRelation, inviteRole);
    setInviteName('');
    setInviteEmail('');
    setInviteRelation('');
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateFamilyBudget(Number(budgetInput) || 850, addressInput);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#0F172A] tracking-tight">
            {familySpace.name}
          </h2>
          <p className="text-sm text-[#475569] mt-1">
            Manage household members, role permissions, service address, and monthly budget cap.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-white border border-[#E2E8F0] rounded-lg px-3.5 py-2">
          <span className="text-xs text-[#64748B]">Invite Code</span>
          <span className="font-mono text-xs font-semibold text-[#0F172A]">
            {familySpace.inviteCode}
          </span>
          <button
            type="button"
            onClick={handleCopyInvite}
            aria-label="Copy invite code"
            className="p-1 text-[#0F766E] hover:bg-[#F1F5F9] rounded cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Household Members Table */}
        <div className="lg:col-span-2 bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-[#0F172A]">
              Household Members ({familySpace.members.length})
            </h3>
          </div>

          <div className="divide-y divide-[#E2E8F0]">
            {familySpace.members.map((member) => (
              <div
                key={member.id}
                className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5">
                  <SafeImage
                    src={member.avatarUrl}
                    alt={member.name}
                    fallbackText={member.name}
                    className="w-10 h-10 rounded-full object-cover border border-[#E2E8F0] shrink-0"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#0F172A]">
                      {member.name}
                      {member.id === currentUser.id && (
                        <span className="ml-2 text-xs font-normal text-[#0F766E]">(You)</span>
                      )}
                    </p>
                    <p className="text-xs text-[#64748B]">
                      {member.email} · {member.relation} · Joined {member.joinedAt}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  {isAdmin && member.id !== currentUser.id ? (
                    <>
                      <select
                        value={member.role}
                        onChange={(e) =>
                          updateMemberRole(
                            member.id,
                            e.target.value as 'family_admin' | 'family_member'
                          )
                        }
                        aria-label={`Role for ${member.name}`}
                        className="px-2.5 py-1.5 text-xs bg-white border border-[#CBD5E1] rounded-lg"
                      >
                        <option value="family_admin">Family Admin</option>
                        <option value="family_member">Family Member</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => removeMember(member.id)}
                        aria-label={`Remove ${member.name}`}
                        className="p-1.5 text-[#64748B] hover:text-[#B91C1C] rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  ) : (
                    <span className="text-xs font-medium text-[#475569]">
                      {member.role === 'family_admin' ? 'Family Admin' : 'Family Member'}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Invite Form & Settings */}
        <div className="space-y-6">
          {isAdmin ? (
            <>
              <form
                onSubmit={handleInviteSubmit}
                className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4"
              >
                <div className="flex items-center gap-2">
                  <UserPlus className="w-4 h-4 text-[#0F766E]" />
                  <h3 className="font-display text-base font-semibold text-[#0F172A]">
                    Invite Family Member
                  </h3>
                </div>
                <input
                  type="text"
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                />
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="Email Address"
                  className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                />
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={inviteRelation}
                    onChange={(e) => setInviteRelation(e.target.value)}
                    placeholder="Relation (e.g. Spouse)"
                    className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                  />
                  <select
                    value={inviteRole}
                    onChange={(e) =>
                      setInviteRole(e.target.value as 'family_member' | 'family_admin')
                    }
                    className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                  >
                    <option value="family_member">Family Member</option>
                    <option value="family_admin">Family Admin</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="w-full py-2 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg cursor-pointer"
                >
                  Send Household Invite
                </button>
              </form>

              <form
                onSubmit={handleSaveSettings}
                className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4"
              >
                <h3 className="font-display text-base font-semibold text-[#0F172A]">
                  Household Settings
                </h3>
                <div>
                  <label className="block text-xs font-medium text-[#64748B] mb-1">
                    Primary Service Address
                  </label>
                  <input
                    type="text"
                    value={addressInput}
                    onChange={(e) => setAddressInput(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#64748B] mb-1">
                    Monthly Service Budget ($)
                  </label>
                  <input
                    type="number"
                    value={budgetInput}
                    onChange={(e) => setBudgetInput(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-[#CBD5E1] rounded-lg"
                  />
                </div>
                <div className="flex items-center justify-between">
                  {savedNotice ? (
                    <span className="text-xs font-medium text-[#15803D]">Settings saved</span>
                  ) : (
                    <span />
                  )}
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg cursor-pointer"
                  >
                    Update Space
                  </button>
                </div>
              </form>
            </>
          ) : (
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3">
              <h3 className="font-display text-base font-semibold text-[#0F172A]">
                Household Profile
              </h3>
              <p className="text-xs text-[#64748B]">Service Address</p>
              <p className="text-sm text-[#0F172A]">{familySpace.address}</p>
              <p className="text-xs text-[#64748B] pt-2">Monthly Budget Threshold</p>
              <p className="font-mono text-base font-semibold text-[#0F172A] tabular-nums">
                ${familySpace.monthlyBudget}
              </p>
              <p className="text-xs text-[#64748B] pt-2">
                Contact a Family Admin to invite additional members or adjust budget limits.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
