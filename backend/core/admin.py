from django.contrib import admin

from .models import (
    EscrowPayment,
    Expense,
    PaymentAuditLog,
    ProviderSlot,
    RequestTimelineEntry,
    ServiceRequest,
)


class RequestTimelineInline(admin.TabularInline):
    model = RequestTimelineEntry
    extra = 0
    readonly_fields = ("status", "actor", "note", "created_at")


class PaymentAuditLogInline(admin.TabularInline):
    model = PaymentAuditLog
    extra = 0
    readonly_fields = (
        "previous_status",
        "new_status",
        "actor",
        "note",
        "created_at",
    )


@admin.register(ServiceRequest)
class ServiceRequestAdmin(admin.ModelAdmin):
    list_display = (
        "code",
        "title",
        "family_id",
        "category",
        "status",
        "urgency",
        "is_remote_booking",
        "paid",
        "preferred_date",
    )
    list_filter = ("status", "category", "urgency", "is_remote_booking", "paid")
    search_fields = ("code", "title", "family_id", "sponsor_name", "beneficiary_name")
    inlines = [RequestTimelineInline]


@admin.register(ProviderSlot)
class ProviderSlotAdmin(admin.ModelAdmin):
    list_display = (
        "provider_name",
        "provider_id",
        "date",
        "time_window",
        "is_available",
    )
    list_filter = ("is_available", "date")
    search_fields = ("provider_name", "provider_id")


@admin.register(EscrowPayment)
class EscrowPaymentAdmin(admin.ModelAdmin):
    list_display = (
        "sandbox_reference",
        "request",
        "amount",
        "currency",
        "payment_method",
        "status",
        "paid_at",
        "released_at",
    )
    list_filter = ("status", "payment_method", "currency")
    search_fields = ("sandbox_reference", "request__code", "paid_by")
    inlines = [PaymentAuditLogInline]


@admin.register(Expense)
class ExpenseAdmin(admin.ModelAdmin):
    list_display = (
        "title",
        "family_id",
        "category",
        "amount",
        "currency",
        "status",
        "incurred_on",
    )
    list_filter = ("status", "category", "currency")
    search_fields = ("title", "family_id")
