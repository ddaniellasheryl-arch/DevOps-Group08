from django.db import transaction
from django.utils import timezone

from .models import (
    EscrowPayment,
    EscrowStatus,
    Expense,
    ExpenseStatus,
    FamilyApprovalStatus,
    PaymentAuditLog,
    ProviderSlot,
    RequestStatus,
    RequestTimelineEntry,
    ServiceRequest,
)


class DomainValidationError(Exception):
    """Raised when a domain rule or state transition is violated."""


VALID_STATUS_TRANSITIONS = {
    RequestStatus.PENDING: {
        RequestStatus.ACCEPTED,
        RequestStatus.SCHEDULED,
        RequestStatus.CANCELLED,
    },
    RequestStatus.ACCEPTED: {
        RequestStatus.SCHEDULED,
        RequestStatus.IN_PROGRESS,
        RequestStatus.CANCELLED,
    },
    RequestStatus.SCHEDULED: {
        RequestStatus.IN_PROGRESS,
        RequestStatus.CANCELLED,
    },
    RequestStatus.IN_PROGRESS: {
        RequestStatus.COMPLETED,
        RequestStatus.CANCELLED,
    },
    RequestStatus.COMPLETED: set(),
    RequestStatus.CANCELLED: set(),
}


def log_request_timeline(request_obj, status_label, actor, note=""):
    """Append an audit trail entry for a service request."""
    return RequestTimelineEntry.objects.create(
        request=request_obj,
        status=status_label,
        actor=actor or "system",
        note=note,
    )


def log_payment_audit(payment, previous_status, new_status, actor, note=""):
    """Append an immutable audit log entry for an escrow payment."""
    return PaymentAuditLog.objects.create(
        payment=payment,
        previous_status=previous_status,
        new_status=new_status,
        actor=actor or "system",
        note=note,
    )


def _derive_expense_status(request_obj, escrow=None):
    if request_obj.status == RequestStatus.CANCELLED:
        return ExpenseStatus.REFUNDED
    if escrow is not None:
        mapping = {
            EscrowStatus.RELEASED: ExpenseStatus.SETTLED,
            EscrowStatus.HELD: ExpenseStatus.HELD,
            EscrowStatus.PAID: ExpenseStatus.HELD,
            EscrowStatus.REFUNDED: ExpenseStatus.REFUNDED,
            EscrowStatus.PENDING: ExpenseStatus.ESTIMATED,
        }
        return mapping.get(escrow.status, ExpenseStatus.ESTIMATED)
    if request_obj.paid:
        return ExpenseStatus.SETTLED
    return ExpenseStatus.ESTIMATED


def sync_expense_for_request(request_obj):
    """Keep the linked Expense synchronized with the request's cost and status."""
    amount = request_obj.effective_cost
    escrow = EscrowPayment.objects.filter(request=request_obj).first()
    expense_status = _derive_expense_status(request_obj, escrow)

    existing = Expense.objects.filter(request=request_obj).first()
    if amount is None:
        if existing is not None:
            existing.status = expense_status
            existing.save(update_fields=["status", "updated_at"])
        return existing

    currency = escrow.currency if escrow is not None else "XAF"

    expense, _ = Expense.objects.update_or_create(
        request=request_obj,
        defaults={
            "family_id": request_obj.family_id,
            "category": request_obj.category,
            "title": request_obj.title,
            "amount": amount,
            "currency": currency,
            "status": expense_status,
            "incurred_on": request_obj.preferred_date,
        },
    )
    return expense


def release_slot_if_reserved(request_obj):
    """Mark any linked provider slot as available again."""
    if request_obj.slot_ref_id:
        slot = request_obj.slot_ref
        slot.is_available = True
        slot.save(update_fields=["is_available"])
        request_obj.slot_ref = None


def reserve_provider_slot(request_obj, slot):
    """Reserve a provider availability slot for a request."""
    if not slot.is_available and request_obj.slot_ref_id != slot.id:
        raise DomainValidationError("Selected provider slot is not available.")

    if request_obj.slot_ref_id and request_obj.slot_ref_id != slot.id:
        release_slot_if_reserved(request_obj)

    if slot.is_available:
        slot.is_available = False
        slot.save(update_fields=["is_available"])

    request_obj.slot_ref = slot
    request_obj.provider_id = slot.provider_id
    request_obj.provider_name = slot.provider_name
    request_obj.preferred_date = slot.date
    request_obj.scheduled_slot = slot.time_window


@transaction.atomic
def create_service_request(validated_data, slot_id=None, actor=None):
    """Create a service request, optionally booking a provider slot."""
    slot = None
    if slot_id is not None:
        slot = ProviderSlot.objects.select_for_update().filter(id=slot_id).first()
        if slot is None:
            raise DomainValidationError("Provider slot not found.")
        if not slot.is_available:
            raise DomainValidationError("Selected provider slot is not available.")

    request_obj = ServiceRequest(**validated_data)
    if slot is not None:
        slot.is_available = False
        slot.save(update_fields=["is_available"])
        request_obj.slot_ref = slot
        request_obj.provider_id = slot.provider_id
        request_obj.provider_name = slot.provider_name
        request_obj.preferred_date = slot.date
        request_obj.scheduled_slot = slot.time_window

    request_obj.save()

    actor_name = (
        actor
        or (request_obj.sponsor_name if request_obj.is_remote_booking else "")
        or request_obj.requested_by_name
    )
    note = (
        f"Remote booking created for beneficiary {request_obj.beneficiary_name}."
        if request_obj.is_remote_booking and request_obj.beneficiary_name
        else "Service request submitted."
    )
    log_request_timeline(request_obj, request_obj.status, actor_name, note)
    sync_expense_for_request(request_obj)
    return request_obj


@transaction.atomic
def approve_service_request(request_obj, *, approved, actor, note=""):
    """Approve or reject a family member's service request."""
    if request_obj.status == RequestStatus.CANCELLED:
        raise DomainValidationError("Cannot review approval for a cancelled request.")

    request_obj.family_approval = (
        FamilyApprovalStatus.APPROVED if approved else FamilyApprovalStatus.REJECTED
    )
    update_fields = ["family_approval", "updated_at"]

    if not approved:
        release_slot_if_reserved(request_obj)
        request_obj.status = RequestStatus.CANCELLED
        update_fields.extend(["slot_ref", "status"])

    request_obj.save(update_fields=update_fields)
    default_note = (
        "Family admin approved request."
        if approved
        else "Family admin rejected request."
    )
    log_request_timeline(
        request_obj,
        "Admin Approval",
        actor,
        note or default_note,
    )
    sync_expense_for_request(request_obj)
    return request_obj


@transaction.atomic
def transition_request_status(
    request_obj,
    *,
    next_status,
    actor,
    note="",
    quoted_cost=None,
    final_cost=None,
    work_summary=None,
    provider_id=None,
    provider_name=None,
):
    """Validate and apply a workflow status transition."""
    allowed = VALID_STATUS_TRANSITIONS.get(request_obj.status, set())
    if next_status not in allowed:
        raise DomainValidationError(
            f"Invalid transition from '{request_obj.status}' to '{next_status}'."
        )

    if (
        next_status != RequestStatus.CANCELLED
        and request_obj.family_approval != FamilyApprovalStatus.APPROVED
    ):
        raise DomainValidationError(
            "Request must be approved by a family admin before advancing."
        )

    request_obj.status = next_status
    if quoted_cost is not None:
        request_obj.quoted_cost = quoted_cost
    if final_cost is not None:
        request_obj.final_cost = final_cost
    if work_summary is not None:
        request_obj.work_summary = work_summary
    if provider_id is not None:
        request_obj.provider_id = provider_id
    if provider_name is not None:
        request_obj.provider_name = provider_name

    if next_status == RequestStatus.CANCELLED:
        release_slot_if_reserved(request_obj)
        _refund_if_held(
            request_obj,
            actor=actor,
            note=note or "Automatically refunded upon request cancellation.",
        )

    request_obj.save()
    log_request_timeline(
        request_obj,
        next_status,
        actor,
        note or f"Status updated to {next_status}.",
    )
    sync_expense_for_request(request_obj)
    return request_obj


@transaction.atomic
def reschedule_service_request(
    request_obj,
    *,
    actor,
    preferred_date=None,
    scheduled_slot=None,
    slot_id=None,
    note="",
):
    """Reschedule a service request to a new date/time window or provider slot."""
    if request_obj.status in {RequestStatus.COMPLETED, RequestStatus.CANCELLED}:
        raise DomainValidationError(
            f"Cannot reschedule a request in '{request_obj.status}' status."
        )

    if slot_id is not None:
        slot = ProviderSlot.objects.select_for_update().filter(id=slot_id).first()
        if slot is None:
            raise DomainValidationError("Provider slot not found.")
        reserve_provider_slot(request_obj, slot)
    else:
        if preferred_date is None and not scheduled_slot:
            raise DomainValidationError(
                "Provide slot_id or preferred_date/scheduled_slot to reschedule."
            )
        if preferred_date is not None:
            request_obj.preferred_date = preferred_date
        if scheduled_slot:
            request_obj.scheduled_slot = scheduled_slot

    if request_obj.status in {RequestStatus.PENDING, RequestStatus.ACCEPTED}:
        request_obj.status = RequestStatus.SCHEDULED

    request_obj.save()
    log_request_timeline(
        request_obj,
        request_obj.status,
        actor,
        note
        or (
            f"Rescheduled to {request_obj.preferred_date} "
            f"({request_obj.scheduled_slot})."
        ),
    )
    sync_expense_for_request(request_obj)
    return request_obj


@transaction.atomic
def pay_request_in_escrow(
    request_obj,
    *,
    actor,
    payment_method,
    amount=None,
    currency="XAF",
    note="",
):
    """Simulate sandbox payment and place funds in escrow (Paid -> Held)."""
    if request_obj.status == RequestStatus.CANCELLED:
        raise DomainValidationError("Cannot pay for a cancelled service request.")

    existing = EscrowPayment.objects.filter(request=request_obj).first()
    if existing and existing.status in {
        EscrowStatus.PAID,
        EscrowStatus.HELD,
        EscrowStatus.RELEASED,
    }:
        raise DomainValidationError(
            "Payment has already been captured for this request."
        )

    resolved_amount = amount if amount is not None else request_obj.effective_cost
    if resolved_amount is None or resolved_amount <= 0:
        raise DomainValidationError(
            "A positive payment amount or quoted/final cost is required."
        )

    now = timezone.now()
    if existing is None:
        payment = EscrowPayment.objects.create(
            request=request_obj,
            amount=resolved_amount,
            currency=currency,
            payment_method=payment_method,
            status=EscrowStatus.PAID,
            paid_by=actor,
            paid_at=now,
        )
        prev_status = ""
    else:
        prev_status = existing.status
        existing.amount = resolved_amount
        existing.currency = currency
        existing.payment_method = payment_method
        existing.status = EscrowStatus.PAID
        existing.paid_by = actor
        existing.paid_at = now
        existing.save()
        payment = existing

    log_payment_audit(
        payment,
        prev_status,
        EscrowStatus.PAID,
        actor,
        note or f"Sandbox {payment_method} payment authorized.",
    )

    payment.status = EscrowStatus.HELD
    payment.save(update_fields=["status", "updated_at"])
    log_payment_audit(
        payment,
        EscrowStatus.PAID,
        EscrowStatus.HELD,
        actor,
        "Funds placed in platform escrow pending completion & confirmation.",
    )

    request_obj.paid = True
    request_obj.save(update_fields=["paid", "updated_at"])

    log_request_timeline(
        request_obj,
        "Payment Held",
        actor,
        f"Payment of {payment.amount} {payment.currency} held in escrow "
        f"({payment.sandbox_reference}).",
    )
    sync_expense_for_request(request_obj)
    return payment


@transaction.atomic
def complete_request_with_proof(
    request_obj,
    *,
    actor,
    work_summary="",
    final_cost=None,
    completion_proof_url="",
    completion_proof_note="",
):
    """Mark an in-progress request completed and record completion proof."""
    if request_obj.status != RequestStatus.IN_PROGRESS:
        raise DomainValidationError(
            "Only requests in 'In Progress' status can be marked completed."
        )

    if request_obj.is_remote_booking and not (
        completion_proof_url or completion_proof_note
    ):
        raise DomainValidationError(
            "Remote bookings require completion proof (URL or note) before completion."
        )

    request_obj.status = RequestStatus.COMPLETED
    if work_summary:
        request_obj.work_summary = work_summary
    if final_cost is not None:
        request_obj.final_cost = final_cost
    if completion_proof_url:
        request_obj.completion_proof_url = completion_proof_url
    if completion_proof_note:
        request_obj.completion_proof_note = completion_proof_note

    request_obj.save()
    log_request_timeline(
        request_obj,
        RequestStatus.COMPLETED,
        actor,
        completion_proof_note or work_summary or "Job completed with proof.",
    )
    sync_expense_for_request(request_obj)
    return request_obj


@transaction.atomic
def confirm_beneficiary_delivery(request_obj, *, actor, note=""):
    """Record beneficiary confirmation that the service was delivered."""
    if request_obj.status != RequestStatus.COMPLETED:
        raise DomainValidationError(
            "Service must be marked 'Completed' before beneficiary confirmation."
        )

    if not request_obj.beneficiary_confirmed:
        request_obj.beneficiary_confirmed = True
        request_obj.beneficiary_confirmed_at = timezone.now()
        request_obj.save(
            update_fields=[
                "beneficiary_confirmed",
                "beneficiary_confirmed_at",
                "updated_at",
            ]
        )

    log_request_timeline(
        request_obj,
        "Delivery Confirmed",
        actor or request_obj.beneficiary_name or "beneficiary",
        note or "Beneficiary confirmed service delivery.",
    )
    return request_obj


@transaction.atomic
def release_escrow_payment(request_obj, *, actor, note=""):
    """Release held escrow funds to the service provider after verification."""
    payment = EscrowPayment.objects.filter(request=request_obj).first()
    if payment is None:
        raise DomainValidationError("No escrow payment exists for this request.")
    if payment.status != EscrowStatus.HELD:
        raise DomainValidationError(
            f"Escrow payment must be 'Held' to release (current: '{payment.status}')."
        )
    if request_obj.status != RequestStatus.COMPLETED:
        raise DomainValidationError(
            "Service request must be 'Completed' before releasing escrow funds."
        )

    has_proof = bool(
        request_obj.completion_proof_url
        or request_obj.completion_proof_note
        or request_obj.work_summary
    )
    if not has_proof:
        raise DomainValidationError(
            "Completion proof must be uploaded before releasing escrow funds."
        )
    if not request_obj.beneficiary_confirmed:
        raise DomainValidationError(
            "Beneficiary confirmation is required before releasing escrow funds."
        )

    payment.status = EscrowStatus.RELEASED
    payment.released_at = timezone.now()
    payment.save(update_fields=["status", "released_at", "updated_at"])

    log_payment_audit(
        payment,
        EscrowStatus.HELD,
        EscrowStatus.RELEASED,
        actor,
        note or "Escrow funds released to service provider.",
    )
    log_request_timeline(
        request_obj,
        "Payment Released",
        actor,
        f"Escrow {payment.sandbox_reference} released to provider.",
    )
    sync_expense_for_request(request_obj)
    return payment


def _refund_if_held(request_obj, *, actor, note=""):
    payment = EscrowPayment.objects.filter(request=request_obj).first()
    if payment is None or payment.status != EscrowStatus.HELD:
        return None

    payment.status = EscrowStatus.REFUNDED
    payment.refunded_at = timezone.now()
    payment.save(update_fields=["status", "refunded_at", "updated_at"])
    request_obj.paid = False

    log_payment_audit(
        payment,
        EscrowStatus.HELD,
        EscrowStatus.REFUNDED,
        actor,
        note or "Escrow payment refunded.",
    )
    log_request_timeline(
        request_obj,
        "Payment Refunded",
        actor,
        f"Escrow {payment.sandbox_reference} refunded to sponsor.",
    )
    return payment


@transaction.atomic
def refund_escrow_payment(request_obj, *, actor, note=""):
    """Explicitly refund a held escrow payment and sync expense state."""
    payment = EscrowPayment.objects.filter(request=request_obj).first()
    if payment is None:
        raise DomainValidationError("No escrow payment exists for this request.")
    if payment.status != EscrowStatus.HELD:
        raise DomainValidationError(
            f"Only 'Held' escrow payments can be refunded "
            f"(current: '{payment.status}')."
        )

    _refund_if_held(request_obj, actor=actor, note=note)
    request_obj.save(update_fields=["paid", "updated_at"])
    sync_expense_for_request(request_obj)
    return payment
