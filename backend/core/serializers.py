from decimal import Decimal

from rest_framework import serializers

from .models import (
    EscrowPayment,
    Expense,
    PaymentAuditLog,
    PaymentMethod,
    ProviderSlot,
    RequestStatus,
    RequestTimelineEntry,
    ServiceRequest,
)


class ProviderSlotSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProviderSlot
        fields = [
            "id",
            "provider_id",
            "provider_name",
            "date",
            "time_window",
            "is_available",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]


class RequestTimelineEntrySerializer(serializers.ModelSerializer):
    class Meta:
        model = RequestTimelineEntry
        fields = ["id", "status", "actor", "note", "created_at"]
        read_only_fields = fields


class PaymentAuditLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = PaymentAuditLog
        fields = [
            "id",
            "previous_status",
            "new_status",
            "actor",
            "note",
            "created_at",
        ]
        read_only_fields = fields


class EscrowPaymentSerializer(serializers.ModelSerializer):
    audit_logs = PaymentAuditLogSerializer(many=True, read_only=True)

    class Meta:
        model = EscrowPayment
        fields = [
            "id",
            "amount",
            "currency",
            "payment_method",
            "sandbox_reference",
            "status",
            "paid_by",
            "paid_at",
            "released_at",
            "refunded_at",
            "created_at",
            "updated_at",
            "audit_logs",
        ]
        read_only_fields = fields


class ServiceRequestSerializer(serializers.ModelSerializer):
    timeline = RequestTimelineEntrySerializer(many=True, read_only=True)
    escrow_payment = EscrowPaymentSerializer(read_only=True)
    slot_id = serializers.IntegerField(write_only=True, required=False, allow_null=True)
    actor = serializers.CharField(write_only=True, required=False, allow_blank=True)

    class Meta:
        model = ServiceRequest
        fields = [
            "id",
            "code",
            "family_id",
            "requested_by",
            "requested_by_name",
            "category",
            "provider_id",
            "provider_name",
            "title",
            "description",
            "urgency",
            "preferred_date",
            "scheduled_slot",
            "slot_ref",
            "slot_id",
            "status",
            "family_approval",
            "quoted_cost",
            "final_cost",
            "paid",
            "photos",
            "work_summary",
            "is_remote_booking",
            "sponsor_name",
            "sponsor_email",
            "beneficiary_name",
            "beneficiary_phone",
            "completion_proof_url",
            "completion_proof_note",
            "beneficiary_confirmed",
            "beneficiary_confirmed_at",
            "created_at",
            "updated_at",
            "timeline",
            "escrow_payment",
            "actor",
        ]
        read_only_fields = [
            "id",
            "code",
            "slot_ref",
            "status",
            "paid",
            "beneficiary_confirmed",
            "beneficiary_confirmed_at",
            "created_at",
            "updated_at",
            "timeline",
            "escrow_payment",
        ]

    def validate(self, attrs):
        is_remote = attrs.get(
            "is_remote_booking",
            getattr(self.instance, "is_remote_booking", False),
        )
        sponsor_name = attrs.get(
            "sponsor_name",
            getattr(self.instance, "sponsor_name", ""),
        )
        beneficiary_name = attrs.get(
            "beneficiary_name",
            getattr(self.instance, "beneficiary_name", ""),
        )
        if is_remote and (not sponsor_name or not beneficiary_name):
            raise serializers.ValidationError(
                "Remote bookings require both 'sponsor_name' and 'beneficiary_name'."
            )
        return attrs


class ApprovalActionSerializer(serializers.Serializer):
    approved = serializers.BooleanField()
    actor = serializers.CharField(max_length=150, default="family_admin")
    note = serializers.CharField(required=False, allow_blank=True, default="")


class StatusTransitionSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=RequestStatus.choices)
    actor = serializers.CharField(max_length=150, default="system")
    note = serializers.CharField(required=False, allow_blank=True, default="")
    quoted_cost = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        required=False,
        min_value=Decimal("0.00"),
    )
    final_cost = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        required=False,
        min_value=Decimal("0.00"),
    )
    work_summary = serializers.CharField(required=False, allow_blank=True)
    provider_id = serializers.CharField(max_length=64, required=False, allow_blank=True)
    provider_name = serializers.CharField(
        max_length=150, required=False, allow_blank=True
    )


class RescheduleSerializer(serializers.Serializer):
    preferred_date = serializers.DateField(required=False)
    scheduled_slot = serializers.CharField(
        max_length=64, required=False, allow_blank=True
    )
    slot_id = serializers.IntegerField(required=False, allow_null=True)
    actor = serializers.CharField(max_length=150, default="family_member")
    note = serializers.CharField(required=False, allow_blank=True, default="")


class EscrowPaySerializer(serializers.Serializer):
    amount = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        required=False,
        min_value=Decimal("0.01"),
    )
    currency = serializers.CharField(max_length=10, default="XAF")
    payment_method = serializers.ChoiceField(
        choices=PaymentMethod.choices,
        default=PaymentMethod.MOBILE_MONEY,
    )
    actor = serializers.CharField(max_length=150, default="sponsor")
    note = serializers.CharField(required=False, allow_blank=True, default="")


class CompleteRequestSerializer(serializers.Serializer):
    actor = serializers.CharField(max_length=150, default="service_provider")
    work_summary = serializers.CharField(required=False, allow_blank=True, default="")
    final_cost = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        required=False,
        min_value=Decimal("0.00"),
    )
    completion_proof_url = serializers.URLField(
        required=False, allow_blank=True, default=""
    )
    completion_proof_note = serializers.CharField(
        required=False, allow_blank=True, default=""
    )


class ConfirmDeliverySerializer(serializers.Serializer):
    actor = serializers.CharField(max_length=150, required=False, default="")
    note = serializers.CharField(required=False, allow_blank=True, default="")


class EscrowDecisionSerializer(serializers.Serializer):
    actor = serializers.CharField(max_length=150, default="platform")
    note = serializers.CharField(required=False, allow_blank=True, default="")


class ExpenseSerializer(serializers.ModelSerializer):
    request_code = serializers.CharField(
        source="request.code", read_only=True, default=None
    )

    class Meta:
        model = Expense
        fields = [
            "id",
            "request",
            "request_code",
            "family_id",
            "category",
            "title",
            "amount",
            "currency",
            "status",
            "incurred_on",
            "notes",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "request_code", "created_at", "updated_at"]
