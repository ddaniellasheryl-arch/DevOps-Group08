import React, { useState, useRef, useEffect } from 'react';
import { Bell, Menu, Plus, CheckCheck, Mail } from 'lucide-react';
import { useAppState } from '../../context/AppStateContext';
import { AppView } from '../../types';

const VIEW_TITLES: Record<AppView, string> = {
  overview: 'Overview',
  catalog: 'Service Catalog',
  requests: 'Service Requests',
  schedule: 'Schedule & Appointments',
  expenses: 'Household Expenses',
  history: 'Service History',
  family: 'Family Space',
  provider_workspace: 'Provider Studio',
  platform_admin: 'Platform Console',
};

interface TopBarProps {
  onOpenMobileMenu: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ onOpenMobileMenu }) => {
  const {
    currentUser,
    familySpace,
    activeView,
    setActiveView,
    openNewRequestModal,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    emailNotificationsEnabled,
    toggleEmailNotifications,
  } = useAppState();

  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const visibleNotifications = notifications.filter(
    (n) => n.recipientRole === 'all' || n.recipientRole === currentUser.role
  );
  const unreadCount = visibleNotifications.filter((n) => !n.read).length;

  const contextRoot =
    currentUser.role === 'platform_admin'
      ? 'Platform Admin'
      : currentUser.role === 'service_provider'
      ? 'Provider Portal'
      : familySpace.name;

  const renderPrimaryAction = () => {
    if (currentUser.role === 'family_admin' || currentUser.role === 'family_member') {
      return (
        <button
          type="button"
          onClick={() => openNewRequestModal(null)}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>New Request</span>
        </button>
      );
    }
    if (currentUser.role === 'service_provider') {
      return (
        <button
          type="button"
          onClick={() => setActiveView('provider_workspace')}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>Manage Availability</span>
        </button>
      );
    }
    return (
      <button
        type="button"
        onClick={() => setActiveView('platform_admin')}
        className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <span>Directory Console</span>
      </button>
    );
  };

  return (
    <header className="h-16 bg-white border-b border-[#E2E8F0] px-4 sm:px-8 flex items-center justify-between gap-8 sticky top-0 z-30">
      {/* Zone 1: Mobile Menu + Breadcrumb Trail */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 -ml-2 text-[#475569] hover:text-[#0F172A] rounded-lg"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="text-[#64748B] truncate hidden sm:inline">{contextRoot}</span>
          <span className="text-[#CBD5E1] hidden sm:inline" aria-hidden="true">
            /
          </span>
          <h1 className="font-display font-semibold text-[#0F172A] truncate">
            {VIEW_TITLES[activeView]}
          </h1>
        </div>
      </div>

      {/* Zone 2: Notifications & Primary Action */}
      <div className="flex items-center gap-3 shrink-0">
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-label="Toggle notifications"
            className="relative p-2 text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9] rounded-lg transition-colors cursor-pointer"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-full bg-[#0F766E] text-white font-mono text-[10px] font-semibold tabular-nums">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-[#E2E8F0] rounded-xl shadow-lg z-40 overflow-hidden">
              <div className="px-4 py-3 border-b border-[#E2E8F0] flex items-center justify-between">
                <span className="font-display text-sm font-semibold text-[#0F172A]">
                  Notifications
                </span>
                <button
                  type="button"
                  onClick={markAllNotificationsRead}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#0F766E] hover:text-[#115E59] cursor-pointer"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>Mark all read</span>
                </button>
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-[#E2E8F0]">
                {visibleNotifications.length === 0 ? (
                  <p className="p-6 text-center text-xs text-[#64748B]">
                    No notifications for your role yet.
                  </p>
                ) : (
                  visibleNotifications.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        markNotificationRead(item.id);
                        if (item.relatedRequestId) {
                          setActiveView('requests');
                          setNotifOpen(false);
                        }
                      }}
                      className={`w-full text-left px-4 py-3 hover:bg-[#F8FAFC] transition-colors cursor-pointer ${
                        !item.read ? 'bg-[#0F766E]/[0.04]' : 'bg-white'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-semibold text-[#0F172A]">{item.title}</p>
                        <span className="text-[11px] text-[#64748B] whitespace-nowrap shrink-0">
                          {item.timestamp}
                        </span>
                      </div>
                      <p className="text-xs text-[#475569] mt-1 leading-relaxed">
                        {item.message}
                      </p>
                    </button>
                  ))
                )}
              </div>

              <div className="px-4 py-2.5 bg-[#F8FAFC] border-t border-[#E2E8F0] flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs text-[#475569]">
                  <Mail className="w-3.5 h-3.5 text-[#64748B]" />
                  <span>Email digests</span>
                </span>
                <button
                  type="button"
                  onClick={toggleEmailNotifications}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                    emailNotificationsEnabled
                      ? 'bg-[#0F766E] text-white border-[#0F766E]'
                      : 'bg-white text-[#475569] border-[#CBD5E1]'
                  }`}
                >
                  {emailNotificationsEnabled ? 'Enabled' : 'Paused'}
                </button>
              </div>
            </div>
          )}
        </div>

        {renderPrimaryAction()}
      </div>
    </header>
  );
};
