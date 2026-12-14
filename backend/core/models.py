from decimal import Decimal
import uuid

from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models


class ServiceCategory(models.TextChoices):
    PLUMBING = "plumbing", "Plumbing"
    ELECTRICAL = "electrical", "Electrical"
    CLEANING = "cleaning", "Cleaning"
    LAUNDRY = "laundry", "Laundry"
    GARDENING = "gardening", "Gardening"
    VEHICLE = "vehicle", "Vehicle"
    HAIRDRESSING = "hairdressing", "Hairdressing & Beauty"
    OTHER = "other", "Other"


class UrgencyLevel(models.TextChoices):
    STANDARD = "Standard", "Standard"
    URGENT = "Urgent", "Urgent"
    EMERGENCY = "Emergency", "Emergency"


class RequestStatus(models.TextChoices):
    PENDING = "Pending", "Pending"
    ACCEPTED = "Accepted", "Accepted"
    SCHEDULED = "Scheduled", "Scheduled"
    IN_PROGRESS = "In Progress", "In Progress"
    COMPLETED = "Completed", "Completed"
    CANCELLED = "Cancelled", "Cancelled"


class FamilyApprovalStatus(models.TextChoices):
    PENDING_APPROVAL = "pending_approval", "Pending Approval"
    APPROVED = "approved", "Approved"
    REJECTED = "rejected", "Rejected"


class EscrowStatus(models.TextChoices):
    PENDING = "Pending", "Pending"
    PAID = "Paid", "Paid"
    HELD = "Held", "Held"
    RELEASED = "Released", "Released"
    REFUNDED = "Refunded", "Refunded"


class PaymentMethod(models.TextChoices):
    CARD = "card", "Card (Sandbox)"
    MOBILE_MONEY = "mobile_money", "Mobile Money (Sandbox)"


class ExpenseStatus(models.TextChoices):
    ESTIMATED = "estimated", "Estimated"
    HELD = "held", "Held in Escrow"
    SETTLED = "settled", "Settled"
    REFUNDED = "refunded", "Refunded"


class ProviderSlot(models.Model):
    """Availability time slot offered by a service provider."""

    provider_id = models.CharField(max_length=64, db_index=True)
    provider_name = models.CharField(max_length=150)
    date = models.DateField(db_index=True)
    time_window = models.CharField(max_length=64)
    is_available = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["date", "time_window"]
        constraints = [
            models.UniqueConstraint(
                fields=["provider_id", "date", "time_window"],
                name="unique_provider_date_window",
            )
        ]

    def __str__(self):
        return f"{self.provider_name} | {self.date} {self.time_window}"


class ServiceRequest(models.Model):
    """Household or remote service request with scheduling and tracking."""

    code = models.CharField(max_length=32, unique=True, blank=True)
    family_id = models.CharField(max_length=64, db_index=True)
    requested_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="service_requests",
    )
    requested_by_name = models.CharField(max_length=150)
    category = models.CharField(
        max_length=32,
        choices=ServiceCategory.choices,
        default=ServiceCategory.OTHER,
    )
    provider_id = models.CharField(max_length=64, null=True, blank=True, db_index=True)
    provider_name = models.CharField(max_length=150, null=True, blank=True)
    title = models.CharField(max_length=200)
    description = models.TextField()
    urgency = models.CharField(
        max_length=16,
        choices=UrgencyLevel.choices,
        default=UrgencyLevel.STANDARD,
    )
    preferred_date = models.DateField()
    scheduled_slot = models.CharField(max_length=64, blank=True)
    slot_ref = models.ForeignKey(
        ProviderSlot,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="service_requests",
    )
    status = models.CharField(
        max_length=24,
        choices=RequestStatus.choices,
        default=RequestStatus.PENDING,
        db_index=True,
    )
    family_approval = models.CharField(
        max_length=24,
        choices=FamilyApprovalStatus.choices,
        default=FamilyApprovalStatus.APPROVED,
    )
    quoted_cost = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[MinValueValidator(Decimal("0.00"))],
    )
    final_cost = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        null=True,
        blank=True,
        validators=[MinValueValidator(Decimal("0.00"))],
    )
    paid = models.BooleanField(default=False)
    photos = models.JSONField(default=list, blank=True)
    work_summary = models.TextField(blank=True)

    # Remote booking and payment traceability fields
    is_remote_booking = models.BooleanField(default=False, db_index=True)
    sponsor_name = models.CharField(max_length=150, blank=True)
    sponsor_email = models.EmailField(blank=True)
    beneficiary_name = models.CharField(max_length=150, blank=True)
    beneficiary_phone = models.CharField(max_length=40, blank=True)
    completion_proof_url = models.URLField(blank=True)
    completion_proof_note = models.TextField(blank=True)
    beneficiary_confirmed = models.BooleanField(default=False)
    beneficiary_confirmed_at = models.DateTimeField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def save(self, *args, **kwargs):
        if not self.code:
            suffix = uuid.uuid4().hex[:6].upper()
            self.code = f"REQ-{suffix}"
        super().save(*args, **kwargs)

    @property
    def effective_cost(self):
        """Return final_cost if set, otherwise quoted_cost."""
        if self.final_cost is not None:
            return self.final_cost
        return self.quoted_cost

    def __str__(self):
        return f"{self.code} - {self.title} ({self.status})"


class RequestTimelineEntry(models.Model):
    """Audit trail entry for every service request state or schedule change."""

    request = models.ForeignKey(
        ServiceRequest,
        on_delete=models.CASCADE,
        related_name="timeline",
    )
    status = models.CharField(max_length=48)
    actor = models.CharField(max_length=150)
    note = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at", "id"]

    def __str__(self):
        return f"{self.request.code}: {self.status} by {self.actor}"


class EscrowPayment(models.Model):
    """Escrow payment linked to a service request for remote traceability."""

    request = models.OneToOneField(
        ServiceRequest,
        on_delete=models.CASCADE,
        related_name="escrow_payment",
    )
    amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.01"))],
    )
    currency = models.CharField(max_length=10, default="XAF")
    payment_method = models.CharField(
        max_length=24,
        choices=PaymentMethod.choices,
        default=PaymentMethod.MOBILE_MONEY,
    )
    sandbox_reference = models.CharField(max_length=64, unique=True, blank=True)
    status = models.CharField(
        max_length=20,
        choices=EscrowStatus.choices,
        default=EscrowStatus.PENDING,
    )
    paid_by = models.CharField(max_length=150, blank=True)
    paid_at = models.DateTimeField(null=True, blank=True)
    released_at = models.DateTimeField(null=True, blank=True)
    refunded_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def save(self, *args, **kwargs):
        if not self.sandbox_reference:
            self.sandbox_reference = f"SBX-{uuid.uuid4().hex[:10].upper()}"
        super().save(*args, **kwargs)

    def __str__(self):
        return (
            f"{self.sandbox_reference} ({self.request.code}): "
            f"{self.amount} {self.currency} [{self.status}]"
        )


class PaymentAuditLog(models.Model):
    """Immutable audit log of every escrow payment status transition."""

    payment = models.ForeignKey(
        EscrowPayment,
        on_delete=models.CASCADE,
        related_name="audit_logs",
    )
    previous_status = models.CharField(max_length=20, blank=True)
    new_status = models.CharField(max_length=20)
    actor = models.CharField(max_length=150)
    note = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at", "id"]

    def __str__(self):
        return (
            f"{self.payment.sandbox_reference}: "
            f"{self.previous_status} -> {self.new_status}"
        )


class Expense(models.Model):
    """Household expense entry linked to a job or recorded standalone."""

    request = models.OneToOneField(
        ServiceRequest,
        null=True,
        blank=True,
        on_delete=models.CASCADE,
        related_name="expense",
    )
    family_id = models.CharField(max_length=64, db_index=True)
    category = models.CharField(
        max_length=32,
        choices=ServiceCategory.choices,
        default=ServiceCategory.OTHER,
    )
    title = models.CharField(max_length=200)
    amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.00"))],
    )
    currency = models.CharField(max_length=10, default="XAF")
    status = models.CharField(
        max_length=20,
        choices=ExpenseStatus.choices,
        default=ExpenseStatus.ESTIMATED,
    )
    incurred_on = models.DateField(db_index=True)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-incurred_on", "-created_at"]

    def __str__(self):
        return f"{self.title}: {self.amount} {self.currency} ({self.status})"
