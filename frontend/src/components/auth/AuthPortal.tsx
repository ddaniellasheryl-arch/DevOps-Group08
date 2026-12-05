import React, { useState } from 'react';
import { ArrowRight, Home, UserCheck, Wrench, ShieldCheck } from 'lucide-react';
import { useAppState } from '../../context/AppStateContext';
import { ASSETS } from '../../data/seedData';
import { UserRole } from '../../types';
import { SafeImage } from '../ui/SafeImage';

export const AuthPortal: React.FC = () => {
  const { signInDemo, loginWithCredentials, registerAccount, familySpace } = useAppState();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('claire.kemp@kempfamily.home');
  const [password, setPassword] = useState('••••••••••••');
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('family_admin');
  const [familyMode, setFamilyMode] = useState<'create' | 'join'>('create');
  const [familyName, setFamilyName] = useState('');
  const [familyAddress, setFamilyAddress] = useState('');
  const [inviteCode, setInviteCode] = useState(familySpace.inviteCode);
  const [error, setError] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }
    setError('');
    loginWithCredentials(email, role);
  };

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      setError('Name and email address are required.');
      return;
    }
    if ((role === 'family_admin' || role === 'family_member') && familyMode === 'create' && !familyName.trim()) {
      setError('Please provide a family space name.');
      return;
    }
    setError('');
    registerAccount({
      name,
      email,
      role,
      familyMode,
      familyName,
      familyAddress,
      inviteCode,
    });
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col lg:flex-row">
      {/* Left Architectural Context Panel */}
      <div className="lg:w-1/2 relative bg-[#0F172A] text-white flex flex-col justify-between p-8 sm:p-12 lg:p-16 overflow-hidden">
        <div className="absolute inset-0">
          <SafeImage
            src={ASSETS.homeHeroBanner}
            alt="Sunlit modern family kitchen and living room"
            className="w-full h-full object-cover opacity-30"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A] via-[#0F172A]/75 to-[#0F172A]/60" />
        </div>

        <div className="relative z-10">
          <span className="font-display text-xl font-bold tracking-tight text-white">SFSMS</span>
          <p className="text-sm text-[#CBD5E1] mt-1">Smart Family Service Management System</p>
        </div>

        <div className="relative z-10 my-12 max-w-lg">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight leading-tight text-balance">
            One shared household record for every repair, schedule, and invoice.
          </h1>
          <p className="text-base text-[#CBD5E1] mt-4 leading-relaxed">
            Coordinate plumbing, electrical, cleaning, laundry, gardening, and vehicle maintenance
            across family members and verified local providers without scattered phone notes.
          </p>

          <div className="mt-8 grid grid-cols-2 gap-6 pt-8 border-t border-white/15">
            <div>
              <p className="font-mono text-2xl font-semibold tabular-nums text-white">6 Categories</p>
              <p className="text-xs text-[#CBD5E1] mt-1">Verified household trades</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold tabular-nums text-white">4 User Roles</p>
              <p className="text-xs text-[#CBD5E1] mt-1">Family, providers & platform admin</p>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-xs text-[#94A3B8]">
          Shared Household Ledger · Appointment Scheduling · Provider Reviews
        </div>
      </div>

      {/* Right Authentication & Quick Role Access Panel */}
      <div className="lg:w-1/2 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md space-y-8">
          <div>
            <div className="inline-flex p-1 bg-[#E2E8F0]/70 rounded-lg mb-6">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  mode === 'login' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  mode === 'register' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                Create Account
              </button>
            </div>

            <h2 className="font-display text-2xl font-semibold text-[#0F172A]">
              {mode === 'login' ? 'Sign in to your household space' : 'Register & configure your space'}
            </h2>
            <p className="text-sm text-[#475569] mt-1">
              {mode === 'login'
                ? 'Access requests, appointments, and monthly expense records.'
                : 'Create a new family space, join an existing one, or onboard as a provider.'}
            </p>
          </div>

          {error && (
            <div className="p-3 text-xs font-medium text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg">
              {error}
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:border-[#0F766E]"
                  placeholder="you@household.home"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1.5">
                  Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:border-[#0F766E]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1.5">
                  Account Role
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:border-[#0F766E]"
                >
                  <option value="family_admin">Family Admin</option>
                  <option value="family_member">Family Member</option>
                  <option value="service_provider">Service Provider</option>
                  <option value="platform_admin">Platform Admin</option>
                </select>
              </div>

              <button
                type="submit"
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg transition-colors cursor-pointer"
              >
                <span>Sign In</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Jordan Kemp"
                    className="w-full px-3.5 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#334155] mb-1.5">
                    Role
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="w-full px-3.5 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg"
                  >
                    <option value="family_admin">Family Admin</option>
                    <option value="family_member">Family Member</option>
                    <option value="service_provider">Service Provider</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="jordan@kempfamily.home"
                  className="w-full px-3.5 py-2 text-sm bg-white border border-[#CBD5E1] rounded-lg"
                />
              </div>

              {(role === 'family_admin' || role === 'family_member') && (
                <div className="p-4 bg-white border border-[#E2E8F0] rounded-lg space-y-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setFamilyMode('create')}
                      className={`flex-1 py-1.5 text-xs font-semibold rounded-md border cursor-pointer ${
                        familyMode === 'create'
                          ? 'bg-[#0F766E]/10 border-[#0F766E] text-[#0F766E]'
                          : 'border-[#E2E8F0] text-[#475569]'
                      }`}
                    >
                      Create Family Space
                    </button>
                    <button
                      type="button"
                      onClick={() => setFamilyMode('join')}
                      className={`flex-1 py-1.5 text-xs font-semibold rounded-md border cursor-pointer ${
                        familyMode === 'join'
                          ? 'bg-[#0F766E]/10 border-[#0F766E] text-[#0F766E]'
                          : 'border-[#E2E8F0] text-[#475569]'
                      }`}
                    >
                      Join with Invite Code
                    </button>
                  </div>

                  {familyMode === 'create' ? (
                    <>
                      <input
                        type="text"
                        value={familyName}
                        onChange={(e) => setFamilyName(e.target.value)}
                        placeholder="Household Name (e.g. Kemp Household)"
                        className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                      />
                      <input
                        type="text"
                        value={familyAddress}
                        onChange={(e) => setFamilyAddress(e.target.value)}
                        placeholder="Service Address"
                        className="w-full px-3 py-2 text-sm border border-[#CBD5E1] rounded-lg"
                      />
                    </>
                  ) : (
                    <div>
                      <label className="block text-xs text-[#64748B] mb-1">
                        Family Invite Code (Demo: {familySpace.inviteCode})
                      </label>
                      <input
                        type="text"
                        value={inviteCode}
                        onChange={(e) => setInviteCode(e.target.value)}
                        className="w-full px-3 py-2 text-sm font-mono border border-[#CBD5E1] rounded-lg"
                      />
                    </div>
                  )}
                </div>
              )}

              <button
                type="submit"
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg transition-colors cursor-pointer"
              >
                <span>Create Account & Continue</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {/* Direct Role Exploration Bar */}
          <div className="pt-6 border-t border-[#E2E8F0]">
            <p className="text-xs font-medium text-[#64748B] mb-3">
              Explore role workspace directly
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => signInDemo('family_admin')}
                className="flex items-center gap-2 px-3 py-2.5 text-xs font-medium text-[#0F172A] bg-white border border-[#E2E8F0] rounded-lg hover:border-[#0F766E] transition-colors cursor-pointer"
              >
                <Home className="w-4 h-4 text-[#0F766E] shrink-0" />
                <span className="truncate">Family Admin</span>
              </button>
              <button
                type="button"
                onClick={() => signInDemo('family_member')}
                className="flex items-center gap-2 px-3 py-2.5 text-xs font-medium text-[#0F172A] bg-white border border-[#E2E8F0] rounded-lg hover:border-[#0F766E] transition-colors cursor-pointer"
              >
                <UserCheck className="w-4 h-4 text-[#0F766E] shrink-0" />
                <span className="truncate">Family Member</span>
              </button>
              <button
                type="button"
                onClick={() => signInDemo('service_provider')}
                className="flex items-center gap-2 px-3 py-2.5 text-xs font-medium text-[#0F172A] bg-white border border-[#E2E8F0] rounded-lg hover:border-[#0F766E] transition-colors cursor-pointer"
              >
                <Wrench className="w-4 h-4 text-[#0F766E] shrink-0" />
                <span className="truncate">Service Provider</span>
              </button>
              <button
                type="button"
                onClick={() => signInDemo('platform_admin')}
                className="flex items-center gap-2 px-3 py-2.5 text-xs font-medium text-[#0F172A] bg-white border border-[#E2E8F0] rounded-lg hover:border-[#0F766E] transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4 text-[#0F766E] shrink-0" />
                <span className="truncate">Platform Admin</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
