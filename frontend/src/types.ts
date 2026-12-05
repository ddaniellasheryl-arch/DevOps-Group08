export type UserRole =
  | 'family_admin'
  | 'family_member'
  | 'service_provider'
  | 'platform_admin';

export type ServiceCategoryId =
  | 'plumbing'
  | 'electrical'
  | 'cleaning'
  | 'laundry'
  | 'gardening'
  | 'vehicle'
  | string;

export type RequestStatus =
  | 'Pending'
  | 'Accepted'
  | 'Scheduled'
  | 'In Progress'
  | 'Completed'
  | 'Cancelled';

export type UrgencyLevel = 'Standard' | 'Urgent' | 'Emergency';

export type FamilyApprovalStatus = 'approved' | 'pending_approval' | 'rejected';

export type VerificationStatus = 'verified' | 'pending' | 'suspended';

export type ReviewModerationStatus = 'published' | 'flagged' | 'hidden';

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
  familyId?: string;
  providerId?: string;
  phone?: string;
}

export interface FamilyMember {
  id: string;
  name: string;
  email: string;
  role: 'family_admin' | 'family_member';
  relation: string;
  joinedAt: string;
  avatarUrl?: string;
  active: boolean;
}

export interface FamilySpace {
  id: string;
  name: string;
  address: string;
  inviteCode: string;
  monthlyBudget: number;
  createdAt: string;
  members: FamilyMember[];
}

export interface ServiceCategory {
  id: ServiceCategoryId;
  name: string;
  description: string;
  active: boolean;
  typicalRateRange: string;
}

export interface ProviderSlot {
  id: string;
  dayLabel: string; // e.g., "Mon, Nov 23"
  dateIso: string;  // e.g., "2026-11-23"
  timeWindow: string; // e.g., "09:00 - 11:00"
  available: boolean;
}

export interface ProviderServiceOffering {
  id: string;
  title: string;
  priceType: 'hourly' | 'flat';
  price: number;
  durationEstimate: string;
}

export interface ServiceProvider {
  id: string;
  name: string;
  businessName: string;
  categoryId: ServiceCategoryId;
  bio: string;
  yearsExperience: number;
  hourlyRate: number;
  rating: number;
  reviewCount: number;
  completedJobs: number;
  verificationStatus: VerificationStatus;
  serviceArea: string;
  phone: string;
  email: string;
  avatarUrl?: string;
  offerings: ProviderServiceOffering[];
  slots: ProviderSlot[];
}

export interface RequestTimelineEntry {
  id: string;
  status: RequestStatus | 'Admin Approval';
  timestamp: string;
  actor: string;
  note: string;
}

export interface ServiceRequest {
  id: string;
  code: string;
  familyId: string;
  requestedById: string;
  requestedByName: string;
  categoryId: ServiceCategoryId;
  providerId: string | null;
  providerName: string | null;
  title: string;
  description: string;
  urgency: UrgencyLevel;
  preferredDate: string;
  scheduledSlot: string;
  status: RequestStatus;
  familyApproval: FamilyApprovalStatus;
  quotedCost: number | null;
  finalCost: number | null;
  paid: boolean;
  photos: string[];
  createdAt: string;
  updatedAt: string;
  workSummary?: string;
  timeline: RequestTimelineEntry[];
}

export interface Review {
  id: string;
  requestId: string;
  requestTitle: string;
  providerId: string;
  providerName: string;
  familyId: string;
  authorId: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAt: string;
  moderationStatus: ReviewModerationStatus;
  flagReason?: string;
}

export interface NotificationItem {
  id: string;
  recipientRole: UserRole | 'all';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  category: 'status' | 'approval' | 'schedule' | 'expense' | 'moderation';
  relatedRequestId?: string;
}

export type AppView =
  | 'overview'
  | 'catalog'
  | 'requests'
  | 'schedule'
  | 'expenses'
  | 'history'
  | 'family'
  | 'provider_workspace'
  | 'platform_admin';
