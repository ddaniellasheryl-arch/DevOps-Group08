import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  AppView,
  FamilySpace,
  NotificationItem,
  ProviderServiceOffering,
  RequestStatus,
  Review,
  ReviewModerationStatus,
  ServiceCategory,
  ServiceCategoryId,
  ServiceProvider,
  ServiceRequest,
  UrgencyLevel,
  UserAccount,
  UserRole,
  VerificationStatus,
} from '../types';
import {
  INITIAL_CATEGORIES,
  INITIAL_FAMILY_SPACE,
  INITIAL_NOTIFICATIONS,
  INITIAL_PROVIDERS,
  INITIAL_REQUESTS,
  INITIAL_REVIEWS,
  ROLE_PERSONAS,
} from '../data/seedData';

interface PersistedState {
  isAuthenticated: boolean;
  currentUser: UserAccount;
  familySpace: FamilySpace;
  categories: ServiceCategory[];
  providers: ServiceProvider[];
  requests: ServiceRequest[];
  reviews: Review[];
  notifications: NotificationItem[];
  emailNotificationsEnabled: boolean;
}

const STORAGE_KEY = 'sfsms_frontend_state_v1';

const getDefaultState = (): PersistedState => ({
  isAuthenticated: true,
  currentUser: ROLE_PERSONAS.family_admin,
  familySpace: INITIAL_FAMILY_SPACE,
  categories: INITIAL_CATEGORIES,
  providers: INITIAL_PROVIDERS,
  requests: INITIAL_REQUESTS,
  reviews: INITIAL_REVIEWS,
  notifications: INITIAL_NOTIFICATIONS,
  emailNotificationsEnabled: true,
});

interface CreateRequestPayload {
  categoryId: ServiceCategoryId;
  providerId: string | null;
  title: string;
  description: string;
  urgency: UrgencyLevel;
  preferredDate: string;
  scheduledSlot: string;
  estimatedCost?: number | null;
  photos: string[];
}

interface AppStateContextValue extends PersistedState {
  activeView: AppView;
  setActiveView: (view: AppView) => void;
  isNewRequestModalOpen: boolean;
  openNewRequestModal: (preselectedProviderId?: string | null) => void;
  closeNewRequestModal: () => void;
  preselectedProviderId: string | null;
  // Auth & Role Actions
  switchRole: (role: UserRole) => void;
  signOut: () => void;
  signInDemo: (role: UserRole) => void;
  loginWithCredentials: (email: string, role: UserRole) => void;
  registerAccount: (payload: {
    name: string;
    email: string;
    role: UserRole;
    familyMode?: 'create' | 'join';
    familyName?: string;
    familyAddress?: string;
    inviteCode?: string;
  }) => void;
  // Family Admin Actions
  inviteFamilyMember: (name: string, email: string, relation: string, role: 'family_admin' | 'family_member') => void;
  updateMemberRole: (memberId: string, role: 'family_admin' | 'family_member') => void;
  removeMember: (memberId: string) => void;
  updateFamilyBudget: (monthlyBudget: number, address: string) => void;
  // Service Request & Workflow Actions
  createServiceRequest: (payload: CreateRequestPayload) => void;
  approveMemberRequest: (requestId: string, approved: boolean) => void;
  updateRequestStatus: (
    requestId: string,
    nextStatus: RequestStatus,
    options?: { note?: string; quotedCost?: number; finalCost?: number; workSummary?: string }
  ) => void;
  rescheduleRequest: (requestId: string, newDate: string, newSlot: string) => void;
  markRequestPaid: (requestId: string) => void;
  // Provider Actions
  toggleProviderSlot: (providerId: string, slotId: string) => void;
  addProviderOffering: (providerId: string, offering: Omit<ProviderServiceOffering, 'id'>) => void;
  updateProviderProfile: (providerId: string, updates: Partial<Pick<ServiceProvider, 'bio' | 'hourlyRate' | 'serviceArea' | 'businessName'>>) => void;
  // Review Actions
  submitReview: (payload: { requestId: string; rating: number; comment: string }) => void;
  // Platform Admin Actions
  addCategory: (category: Omit<ServiceCategory, 'id'>) => void;
  toggleCategoryActive: (categoryId: string) => void;
  updateProviderVerification: (providerId: string, status: VerificationStatus) => void;
  moderateReview: (reviewId: string, status: ReviewModerationStatus) => void;
  // Notifications
  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => void;
  toggleEmailNotifications: () => void;
  resetDemoData: () => void;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

const DEFAULT_VIEW_BY_ROLE: Record<UserRole, AppView> = {
  family_admin: 'overview',
  family_member: 'overview',
  service_provider: 'provider_workspace',
  platform_admin: 'platform_admin',
};

export const AppStateProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        return JSON.parse(raw) as PersistedState;
      }
    } catch {
      // Fallback to default seed data if storage is unavailable
    }
    return getDefaultState();
  });

  const [activeView, setActiveView] = useState<AppView>(() =>
    DEFAULT_VIEW_BY_ROLE[state.currentUser.role]
  );
  const [isNewRequestModalOpen, setIsNewRequestModalOpen] = useState(false);
  const [preselectedProviderId, setPreselectedProviderId] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const pushNotification = (
    draft: PersistedState,
    item: Omit<NotificationItem, 'id' | 'timestamp' | 'read'>
  ): NotificationItem[] => {
    const newNotif: NotificationItem = {
      ...item,
      id: `not-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: 'Just now',
      read: false,
    };
    return [newNotif, ...draft.notifications];
  };

  const openNewRequestModal = (providerId: string | null = null) => {
    setPreselectedProviderId(providerId);
    setIsNewRequestModalOpen(true);
  };

  const closeNewRequestModal = () => {
    setIsNewRequestModalOpen(false);
    setPreselectedProviderId(null);
  };

  const switchRole = (role: UserRole) => {
    const persona = ROLE_PERSONAS[role];
    setState((prev) => ({
      ...prev,
      isAuthenticated: true,
      currentUser: persona,
    }));
    setActiveView(DEFAULT_VIEW_BY_ROLE[role]);
  };

  const signOut = () => {
    setState((prev) => ({ ...prev, isAuthenticated: false }));
  };

  const signInDemo = (role: UserRole) => {
    switchRole(role);
  };

  const loginWithCredentials = (email: string, role: UserRole) => {
    const base = ROLE_PERSONAS[role];
    setState((prev) => ({
      ...prev,
      isAuthenticated: true,
      currentUser: {
        ...base,
        email: email.trim() || base.email,
      },
    }));
    setActiveView(DEFAULT_VIEW_BY_ROLE[role]);
  };

  const registerAccount: AppStateContextValue['registerAccount'] = ({
    name,
    email,
    role,
    familyMode,
    familyName,
    familyAddress,
  }) => {
    const newId = `usr-${Date.now()}`;
    setState((prev) => {
      let updatedFamily = prev.familySpace;
      if (role === 'family_admin' && familyMode === 'create' && familyName?.trim()) {
        updatedFamily = {
          id: `fam-${Date.now()}`,
          name: familyName.trim(),
          address: familyAddress?.trim() || '120 Maple Avenue, Portland, OR',
          inviteCode: `${familyName.trim().slice(0, 4).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`,
          monthlyBudget: 800,
          createdAt: new Date().toISOString().slice(0, 10),
          members: [
            {
              id: newId,
              name: name.trim(),
              email: email.trim(),
              role: 'family_admin',
              relation: 'Household Lead',
              joinedAt: new Date().toISOString().slice(0, 10),
              active: true,
            },
          ],
        };
      } else if ((role === 'family_admin' || role === 'family_member') && familyMode === 'join') {
        updatedFamily = {
          ...prev.familySpace,
          members: [
            ...prev.familySpace.members,
            {
              id: newId,
              name: name.trim(),
              email: email.trim(),
              role: role === 'family_admin' ? 'family_admin' : 'family_member',
              relation: 'Member',
              joinedAt: new Date().toISOString().slice(0, 10),
              active: true,
            },
          ],
        };
      }

      const newUser: UserAccount = {
        id: newId,
        name: name.trim(),
        email: email.trim(),
        role,
        familyId: role === 'family_admin' || role === 'family_member' ? updatedFamily.id : undefined,
        providerId: role === 'service_provider' ? 'prov-1' : undefined,
      };

      return {
        ...prev,
        isAuthenticated: true,
        currentUser: newUser,
        familySpace: updatedFamily,
      };
    });
    setActiveView(DEFAULT_VIEW_BY_ROLE[role]);
  };

  const inviteFamilyMember: AppStateContextValue['inviteFamilyMember'] = (
    name,
    email,
    relation,
    role
  ) => {
    setState((prev) => {
      const nextMember = {
        id: `usr-m-${Date.now()}`,
        name: name.trim(),
        email: email.trim(),
        role,
        relation: relation.trim() || 'Family Member',
        joinedAt: new Date().toISOString().slice(0, 10),
        active: true,
      };
      const notifications = pushNotification(prev, {
        recipientRole: 'all',
        title: `Invited ${nextMember.name} to ${prev.familySpace.name}`,
        message: `Access invitation sent to ${nextMember.email} as ${role === 'family_admin' ? 'Family Admin' : 'Family Member'}.`,
        category: 'approval',
      });
      return {
        ...prev,
        familySpace: {
          ...prev.familySpace,
          members: [...prev.familySpace.members, nextMember],
        },
        notifications,
      };
    });
  };

  const updateMemberRole: AppStateContextValue['updateMemberRole'] = (memberId, role) => {
    setState((prev) => ({
      ...prev,
      familySpace: {
        ...prev.familySpace,
        members: prev.familySpace.members.map((m) => (m.id === memberId ? { ...m, role } : m)),
      },
    }));
  };

  const removeMember: AppStateContextValue['removeMember'] = (memberId) => {
    setState((prev) => ({
      ...prev,
      familySpace: {
        ...prev.familySpace,
        members: prev.familySpace.members.filter((m) => m.id !== memberId),
      },
    }));
  };

  const updateFamilyBudget: AppStateContextValue['updateFamilyBudget'] = (monthlyBudget, address) => {
    setState((prev) => ({
      ...prev,
      familySpace: {
        ...prev.familySpace,
        monthlyBudget,
        address,
      },
    }));
  };

  const createServiceRequest: AppStateContextValue['createServiceRequest'] = (payload) => {
    setState((prev) => {
      const provider = payload.providerId
        ? prev.providers.find((p) => p.id === payload.providerId) || null
        : null;
      const isFamilyAdmin = prev.currentUser.role === 'family_admin';
      const reqId = `req-${Date.now()}`;
      const code = `SRV-${Math.floor(2650 + Math.random() * 300)}`;
      const today = new Date().toISOString().slice(0, 10);
      const timeLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      const newReq: ServiceRequest = {
        id: reqId,
        code,
        familyId: prev.familySpace.id,
        requestedById: prev.currentUser.id,
        requestedByName: prev.currentUser.name,
        categoryId: payload.categoryId,
        providerId: provider?.id ?? null,
        providerName: provider?.name ?? null,
        title: payload.title.trim(),
        description: payload.description.trim(),
        urgency: payload.urgency,
        preferredDate: payload.preferredDate,
        scheduledSlot: payload.scheduledSlot,
        status: 'Pending',
        familyApproval: isFamilyAdmin ? 'approved' : 'pending_approval',
        quotedCost: payload.estimatedCost ?? (provider ? provider.hourlyRate : null),
        finalCost: null,
        paid: false,
        photos: payload.photos,
        createdAt: today,
        updatedAt: today,
        timeline: [
          {
            id: `tl-${Date.now()}`,
            status: 'Pending',
            timestamp: `Today, ${timeLabel}`,
            actor: prev.currentUser.name,
            note: isFamilyAdmin
              ? 'Submitted and auto-approved by Family Admin.'
              : 'Submitted by Family Member; awaiting Family Admin approval.',
          },
        ],
      };

      const notifications = pushNotification(prev, {
        recipientRole: isFamilyAdmin ? 'service_provider' : 'family_admin',
        title: isFamilyAdmin
          ? `New service request: ${newReq.title}`
          : `Approval needed: ${newReq.title}`,
        message: isFamilyAdmin
          ? `${prev.currentUser.name} requested ${provider ? provider.businessName : payload.categoryId} for ${payload.preferredDate}.`
          : `${prev.currentUser.name} submitted ${code}. Review and approve to dispatch.`,
        category: isFamilyAdmin ? 'status' : 'approval',
        relatedRequestId: reqId,
      });

      return {
        ...prev,
        requests: [newReq, ...prev.requests],
        notifications,
      };
    });
  };

  const approveMemberRequest: AppStateContextValue['approveMemberRequest'] = (requestId, approved) => {
    setState((prev) => {
      const target = prev.requests.find((r) => r.id === requestId);
      if (!target) return prev;
      const timeLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const updatedRequests = prev.requests.map((r) => {
        if (r.id !== requestId) return r;
        return {
          ...r,
          familyApproval: approved ? ('approved' as const) : ('rejected' as const),
          status: approved ? r.status : ('Cancelled' as const),
          updatedAt: new Date().toISOString().slice(0, 10),
          timeline: [
            ...r.timeline,
            {
              id: `tl-${Date.now()}`,
              status: approved ? ('Admin Approval' as const) : ('Cancelled' as const),
              timestamp: `Today, ${timeLabel}`,
              actor: prev.currentUser.name,
              note: approved
                ? 'Approved by Family Admin and dispatched to provider.'
                : 'Declined by Family Admin.',
            },
          ],
        };
      });

      const notifications = pushNotification(prev, {
        recipientRole: 'all',
        title: approved
          ? `Request approved: ${target.title}`
          : `Request declined: ${target.title}`,
        message: approved
          ? `${prev.currentUser.name} approved ${target.code} for provider dispatch.`
          : `${prev.currentUser.name} declined ${target.code}.`,
        category: 'approval',
        relatedRequestId: requestId,
      });

      return { ...prev, requests: updatedRequests, notifications };
    });
  };

  const updateRequestStatus: AppStateContextValue['updateRequestStatus'] = (
    requestId,
    nextStatus,
    options
  ) => {
    setState((prev) => {
      const target = prev.requests.find((r) => r.id === requestId);
      if (!target) return prev;
      const timeLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const today = new Date().toISOString().slice(0, 10);

      const updatedRequests = prev.requests.map((r) => {
        if (r.id !== requestId) return r;
        const resolvedQuoted = options?.quotedCost !== undefined ? options.quotedCost : r.quotedCost;
        const resolvedFinal =
          options?.finalCost !== undefined
            ? options.finalCost
            : nextStatus === 'Completed'
            ? r.finalCost ?? resolvedQuoted ?? 95
            : r.finalCost;

        return {
          ...r,
          status: nextStatus,
          quotedCost: resolvedQuoted,
          finalCost: resolvedFinal,
          workSummary: options?.workSummary ?? r.workSummary,
          updatedAt: today,
          timeline: [
            ...r.timeline,
            {
              id: `tl-${Date.now()}`,
              status: nextStatus,
              timestamp: `Today, ${timeLabel}`,
              actor: prev.currentUser.name,
              note:
                options?.note ||
                `Status updated to ${nextStatus}${resolvedQuoted ? ` (Quote: $${resolvedQuoted})` : ''}.`,
            },
          ],
        };
      });

      const notifications = pushNotification(prev, {
        recipientRole: 'all',
        title: `${target.code} is now ${nextStatus}`,
        message: `${target.title} updated by ${prev.currentUser.name}.`,
        category: 'status',
        relatedRequestId: requestId,
      });

      return { ...prev, requests: updatedRequests, notifications };
    });
  };

  const rescheduleRequest: AppStateContextValue['rescheduleRequest'] = (
    requestId,
    newDate,
    newSlot
  ) => {
    setState((prev) => {
      const target = prev.requests.find((r) => r.id === requestId);
      if (!target) return prev;
      const timeLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const formattedSlot = `${newDate} · ${newSlot}`;

      const updatedRequests = prev.requests.map((r) => {
        if (r.id !== requestId) return r;
        return {
          ...r,
          preferredDate: newDate,
          scheduledSlot: formattedSlot,
          status: r.status === 'Pending' || r.status === 'Accepted' ? ('Scheduled' as const) : r.status,
          updatedAt: new Date().toISOString().slice(0, 10),
          timeline: [
            ...r.timeline,
            {
              id: `tl-${Date.now()}`,
              status: 'Scheduled' as const,
              timestamp: `Today, ${timeLabel}`,
              actor: prev.currentUser.name,
              note: `Rescheduled appointment to ${formattedSlot}.`,
            },
          ],
        };
      });

      const notifications = pushNotification(prev, {
        recipientRole: 'all',
        title: `Appointment rescheduled: ${target.code}`,
        message: `${target.title} moved to ${formattedSlot}.`,
        category: 'schedule',
        relatedRequestId: requestId,
      });

      return { ...prev, requests: updatedRequests, notifications };
    });
  };

  const markRequestPaid: AppStateContextValue['markRequestPaid'] = (requestId) => {
    setState((prev) => {
      const target = prev.requests.find((r) => r.id === requestId);
      if (!target) return prev;
      const updatedRequests = prev.requests.map((r) =>
        r.id === requestId ? { ...r, paid: true } : r
      );
      const notifications = pushNotification(prev, {
        recipientRole: 'all',
        title: `Payment recorded: ${target.code}`,
        message: `$${target.finalCost ?? target.quotedCost ?? 0} settled for ${target.title}.`,
        category: 'expense',
        relatedRequestId: requestId,
      });
      return { ...prev, requests: updatedRequests, notifications };
    });
  };

  const toggleProviderSlot: AppStateContextValue['toggleProviderSlot'] = (providerId, slotId) => {
    setState((prev) => ({
      ...prev,
      providers: prev.providers.map((p) =>
        p.id === providerId
          ? {
              ...p,
              slots: p.slots.map((s) => (s.id === slotId ? { ...s, available: !s.available } : s)),
            }
          : p
      ),
    }));
  };

  const addProviderOffering: AppStateContextValue['addProviderOffering'] = (providerId, offering) => {
    setState((prev) => ({
      ...prev,
      providers: prev.providers.map((p) =>
        p.id === providerId
          ? {
              ...p,
              offerings: [...p.offerings, { ...offering, id: `off-${Date.now()}` }],
            }
          : p
      ),
    }));
  };

  const updateProviderProfile: AppStateContextValue['updateProviderProfile'] = (providerId, updates) => {
    setState((prev) => ({
      ...prev,
      providers: prev.providers.map((p) => (p.id === providerId ? { ...p, ...updates } : p)),
    }));
  };

  const submitReview: AppStateContextValue['submitReview'] = ({ requestId, rating, comment }) => {
    setState((prev) => {
      const req = prev.requests.find((r) => r.id === requestId);
      if (!req || !req.providerId) return prev;

      const newReview: Review = {
        id: `rev-${Date.now()}`,
        requestId: req.id,
        requestTitle: req.title,
        providerId: req.providerId,
        providerName: req.providerName || 'Provider',
        familyId: prev.familySpace.id,
        authorId: prev.currentUser.id,
        authorName: prev.currentUser.name,
        rating,
        comment: comment.trim(),
        createdAt: new Date().toISOString().slice(0, 10),
        moderationStatus: 'published',
      };

      const updatedProviders = prev.providers.map((p) => {
        if (p.id !== req.providerId) return p;
        const nextCount = p.reviewCount + 1;
        const nextRating = Number(((p.rating * p.reviewCount + rating) / nextCount).toFixed(1));
        return { ...p, rating: nextRating, reviewCount: nextCount };
      });

      const notifications = pushNotification(prev, {
        recipientRole: 'service_provider',
        title: `New ${rating}-star review received`,
        message: `${prev.currentUser.name} reviewed "${req.title}".`,
        category: 'status',
        relatedRequestId: req.id,
      });

      return {
        ...prev,
        reviews: [newReview, ...prev.reviews],
        providers: updatedProviders,
        notifications,
      };
    });
  };

  const addCategory: AppStateContextValue['addCategory'] = (category) => {
    setState((prev) => ({
      ...prev,
      categories: [
        ...prev.categories,
        {
          ...category,
          id: category.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        },
      ],
    }));
  };

  const toggleCategoryActive: AppStateContextValue['toggleCategoryActive'] = (categoryId) => {
    setState((prev) => ({
      ...prev,
      categories: prev.categories.map((c) =>
        c.id === categoryId ? { ...c, active: !c.active } : c
      ),
    }));
  };

  const updateProviderVerification: AppStateContextValue['updateProviderVerification'] = (
    providerId,
    status
  ) => {
    setState((prev) => {
      const target = prev.providers.find((p) => p.id === providerId);
      const notifications = target
        ? pushNotification(prev, {
            recipientRole: 'service_provider',
            title: `Provider verification updated`,
            message: `${target.businessName} status set to ${status}.`,
            category: 'moderation',
          })
        : prev.notifications;

      return {
        ...prev,
        providers: prev.providers.map((p) =>
          p.id === providerId ? { ...p, verificationStatus: status } : p
        ),
        notifications,
      };
    });
  };

  const moderateReview: AppStateContextValue['moderateReview'] = (reviewId, status) => {
    setState((prev) => ({
      ...prev,
      reviews: prev.reviews.map((rev) =>
        rev.id === reviewId ? { ...rev, moderationStatus: status } : rev
      ),
    }));
  };

  const markNotificationRead = (notificationId: string) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) =>
        n.id === notificationId ? { ...n, read: true } : n
      ),
    }));
  };

  const markAllNotificationsRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  const toggleEmailNotifications = () => {
    setState((prev) => ({
      ...prev,
      emailNotificationsEnabled: !prev.emailNotificationsEnabled,
    }));
  };

  const resetDemoData = () => {
    const fresh = getDefaultState();
    setState(fresh);
    setActiveView(DEFAULT_VIEW_BY_ROLE[fresh.currentUser.role]);
  };

  return (
    <AppStateContext.Provider
      value={{
        ...state,
        activeView,
        setActiveView,
        isNewRequestModalOpen,
        openNewRequestModal,
        closeNewRequestModal,
        preselectedProviderId,
        switchRole,
        signOut,
        signInDemo,
        loginWithCredentials,
        registerAccount,
        inviteFamilyMember,
        updateMemberRole,
        removeMember,
        updateFamilyBudget,
        createServiceRequest,
        approveMemberRequest,
        updateRequestStatus,
        rescheduleRequest,
        markRequestPaid,
        toggleProviderSlot,
        addProviderOffering,
        updateProviderProfile,
        submitReview,
        addCategory,
        toggleCategoryActive,
        updateProviderVerification,
        moderateReview,
        markNotificationRead,
        markAllNotificationsRead,
        toggleEmailNotifications,
        resetDemoData,
      }}
    >
      {children}
    </AppStateContext.Provider>
  );
};

export const useAppState = () => {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used inside AppStateProvider');
  return ctx;
};
