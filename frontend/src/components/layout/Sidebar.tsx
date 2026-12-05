import React from 'react';
import {
  LayoutDashboard,
  Store,
  ClipboardList,
  CalendarDays,
  Receipt,
  History,
  Users,
  Briefcase,
  ShieldCheck,
  LogOut,
  RotateCcw,
  X,
} from 'lucide-react';
import { useAppState } from '../../context/AppStateContext';
import { AppView, UserRole } from '../../types';
import { SafeImage } from '../ui/SafeImage';

interface NavItem {
  id: AppView;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: UserRole[];
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'overview',
    label: 'Overview',
    icon: LayoutDashboard,
    roles: ['family_admin', 'family_member'],
  },
  {
    id: 'catalog',
    label: 'Service Catalog',
    icon: Store,
    roles: ['family_admin', 'family_member'],
  },
  {
    id: 'requests',
    label: 'Service Requests',
    icon: ClipboardList,
    roles: ['family_admin', 'family_member', 'service_provider'],
  },
  {
    id: 'schedule',
    label: 'Schedule',
    icon: CalendarDays,
    roles: ['family_admin', 'family_member', 'service_provider'],
  },
  {
    id: 'expenses',
    label: 'Expenses',
    icon: Receipt,
    roles: ['family_admin', 'family_member'],
  },
  {
    id: 'history',
    label: 'Service History',
    icon: History,
    roles: ['family_admin', 'family_member'],
  },
  {
    id: 'family',
    label: 'Family Space',
    icon: Users,
    roles: ['family_admin', 'family_member'],
  },
  {
    id: 'provider_workspace',
    label: 'Provider Studio',
    icon: Briefcase,
    roles: ['service_provider'],
  },
  {
    id: 'platform_admin',
    label: 'Platform Console',
    icon: ShieldCheck,
    roles: ['platform_admin'],
  },
];

const ROLE_LABELS: Record<UserRole, string> = {
  family_admin: 'Family Admin',
  family_member: 'Family Member',
  service_provider: 'Service Provider',
  platform_admin: 'Platform Admin',
};

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, onCloseMobile }) => {
  const {
    currentUser,
    familySpace,
    activeView,
    setActiveView,
    switchRole,
    signOut,
    resetDemoData,
    requests,
  } = useAppState();

  const visibleNavItems = NAV_ITEMS.filter((item) => item.roles.includes(currentUser.role));

  const pendingApprovalsCount = requests.filter(
    (r) => r.familyApproval === 'pending_approval'
  ).length;
  const providerPendingCount = requests.filter(
    (r) => r.providerId === currentUser.providerId && r.status === 'Pending' && r.familyApproval === 'approved'
  ).length;

  const handleSelectNav = (id: AppView) => {
    setActiveView(id);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-[#E2E8F0]">
      {/* Brand Zone */}
      <div className="h-16 px-6 flex items-center justify-between border-b border-[#E2E8F0] shrink-0">
        <button
          type="button"
          onClick={() => handleSelectNav(visibleNavItems[0]?.id ?? 'overview')}
          className="font-display text-lg font-bold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0 cursor-pointer"
        >
          SFSMS
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 text-[#64748B] hover:text-[#0F172A] rounded-md"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Space Context */}
      <div className="px-6 py-4 border-b border-[#E2E8F0]">
        <p className="text-xs font-medium text-[#64748B]">
          {currentUser.role === 'platform_admin'
            ? 'Platform Operations'
            : currentUser.role === 'service_provider'
            ? 'Provider Account'
            : 'Active Household'}
        </p>
        <p className="text-sm font-semibold text-[#0F172A] mt-0.5 truncate">
          {currentUser.role === 'platform_admin'
            ? 'SFSMS Directory & Governance'
            : currentUser.role === 'service_provider'
            ? 'Vance Mechanical & Plumbing'
            : familySpace.name}
        </p>
      </div>

      {/* Navigation */}
      <nav aria-label="Primary Sidebar Navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {visibleNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          const showBadgeCount =
            item.id === 'requests' &&
            ((currentUser.role === 'family_admin' && pendingApprovalsCount > 0) ||
              (currentUser.role === 'service_provider' && providerPendingCount > 0));
          const count =
            currentUser.role === 'family_admin' ? pendingApprovalsCount : providerPendingCount;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectNav(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-[#0F766E]/10 text-[#0F766E]'
                  : 'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#0F766E]' : 'text-[#64748B]'}`} />
                <span className="truncate">{item.label}</span>
              </span>
              {showBadgeCount && (
                <span className="font-mono text-xs font-semibold tabular-nums text-[#B45309]">
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Role Switcher (for testing all 4 SFSMS user interfaces) */}
      <div className="px-4 py-3 border-t border-[#E2E8F0] bg-[#F8FAFC]">
        <label
          htmlFor="role-switcher"
          className="block text-xs font-medium text-[#64748B] mb-1.5"
        >
          Switch Active Role
        </label>
        <select
          id="role-switcher"
          value={currentUser.role}
          onChange={(e) => {
            switchRole(e.target.value as UserRole);
            onCloseMobile();
          }}
          className="w-full px-3 py-2 text-xs font-medium text-[#0F172A] bg-white border border-[#CBD5E1] rounded-lg focus:border-[#0F766E]"
        >
          {Object.entries(ROLE_LABELS).map(([roleKey, roleLabel]) => (
            <option key={roleKey} value={roleKey}>
              {roleLabel}
            </option>
          ))}
        </select>
      </div>

      {/* User Account Footer */}
      <div className="p-4 border-t border-[#E2E8F0] space-y-3">
        <div className="flex items-center gap-3">
          <SafeImage
            src={currentUser.avatarUrl}
            alt={currentUser.name}
            fallbackText={currentUser.name}
            className="w-9 h-9 rounded-full object-cover shrink-0 border border-[#E2E8F0]"
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[#0F172A] truncate">{currentUser.name}</p>
            <p className="text-xs text-[#64748B] truncate">{ROLE_LABELS[currentUser.role]}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={signOut}
            className="flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#475569] bg-white border border-[#E2E8F0] rounded-lg hover:bg-[#F8FAFC] hover:text-[#0F172A] transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
          <button
            type="button"
            onClick={resetDemoData}
            title="Reset sample data"
            aria-label="Reset sample data"
            className="p-1.5 text-[#64748B] bg-white border border-[#E2E8F0] rounded-lg hover:bg-[#F8FAFC] hover:text-[#0F172A] transition-colors cursor-pointer shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-[260px] shrink-0 h-screen sticky top-0">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#0F172A]/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative w-[260px] max-w-[85vw] h-full z-10">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
