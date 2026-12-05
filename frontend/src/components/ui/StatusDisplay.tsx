import React from 'react';
import {
  CheckCircle2,
  Clock,
  CalendarCheck,
  Wrench,
  XCircle,
  AlertTriangle,
  ShieldCheck,
  ShieldAlert,
} from 'lucide-react';
import { RequestStatus, UrgencyLevel, VerificationStatus } from '../../types';

export const StatusLabel: React.FC<{ status: RequestStatus }> = ({ status }) => {
  switch (status) {
    case 'Pending':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B45309] whitespace-nowrap">
          <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Pending</span>
        </span>
      );
    case 'Accepted':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F766E] whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Accepted</span>
        </span>
      );
    case 'Scheduled':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0369A1] whitespace-nowrap">
          <CalendarCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Scheduled</span>
        </span>
      );
    case 'In Progress':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0369A1] whitespace-nowrap">
          <Wrench className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>In Progress</span>
        </span>
      );
    case 'Completed':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#15803D] whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Completed</span>
        </span>
      );
    case 'Cancelled':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B91C1C] whitespace-nowrap">
          <XCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Cancelled</span>
        </span>
      );
  }
};

export const UrgencyText: React.FC<{ urgency: UrgencyLevel }> = ({ urgency }) => {
  if (urgency === 'Emergency') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#B91C1C] whitespace-nowrap">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Emergency</span>
      </span>
    );
  }
  if (urgency === 'Urgent') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#B45309] whitespace-nowrap">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Urgent</span>
      </span>
    );
  }
  return <span className="text-xs text-[#64748B] whitespace-nowrap">Standard</span>;
};

export const VerificationText: React.FC<{ status: VerificationStatus }> = ({ status }) => {
  if (status === 'verified') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#15803D] whitespace-nowrap">
        <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Verified</span>
      </span>
    );
  }
  if (status === 'pending') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#B45309] whitespace-nowrap">
        <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Verification Pending</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#B91C1C] whitespace-nowrap">
      <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>Suspended</span>
    </span>
  );
};
