import csv
from decimal import Decimal

from django.db.models import Count, Q, Sum
from django.db.models.functions import TruncMonth
from django.http import HttpResponse, JsonResponse
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import (
    Expense,
    ExpenseStatus,
    ProviderSlot,
    RequestStatus,
    ServiceRequest,
)
from .serializers import (
    ApprovalActionSerializer,
    CompleteRequestSerializer,
    ConfirmDeliverySerializer,
    EscrowDecisionSerializer,
    EscrowPaySerializer,
    EscrowPaymentSerializer,
    ExpenseSerializer,
    ProviderSlotSerializer,
    RequestTimelineEntrySerializer,
    RescheduleSerializer,
    ServiceRequestSerializer,
    StatusTransitionSerializer,
)
from .services import (
    DomainValidationError,
    approve_service_request,
    complete_request_with_proof,
    confirm_beneficiary_delivery,
    create_service_request,
    pay_request_in_escrow,
    refund_escrow_payment,
    release_escrow_payment,
    reschedule_service_request,
    transition_request_status,
)


def root_info(request):
    return JsonResponse(
        {
            "service": "Smart Family Service Management System (SFSMS) API",
            "status": "ok",
            "endpoints": {
                "health": "/health/",
                "api_root": "/api/",
                "requests": "/api/requests/",
                "slots": "/api/slots/",
                "schedule": "/api/schedule/",
                "expenses": "/api/expenses/",
                "expenses_summary": "/api/expenses/summary/",
                "expenses_export": "/api/expenses/export/",
                "admin": "/admin/",
            },
        }
    )


def health_check(request):
    return JsonResponse({"status": "ok"})


def _handle_domain_action(fn):
    """Run a domain service call and translate DomainValidationError to 400."""
    try:
        return fn(), None
    except DomainValidationError as exc:
        return None, Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)


class ServiceRequestViewSet(viewsets.ModelViewSet):
    """Manage household and remote service requests, workflow, and escrow."""

    serializer_class = ServiceRequestSerializer

    def get_queryset(self):
        qs = (
            ServiceRequest.objects.select_related("slot_ref", "escrow_payment")
            .prefetch_related("timeline", "escrow_payment__audit_logs")
            .all()
        )
        params = self.request.query_params
        if params.get("family_id"):
            qs = qs.filter(family_id=params["family_id"])
        if params.get("provider_id"):
            qs = qs.filter(provider_id=params["provider_id"])
        if params.get("status"):
            qs = qs.filter(status=params["status"])
        if params.get("category"):
            qs = qs.filter(category=params["category"])
        if params.get("is_remote_booking") in {"true", "false"}:
            qs = qs.filter(is_remote_booking=(params["is_remote_booking"] == "true"))
        if params.get("search"):
            q = params["search"].strip()
            qs = qs.filter(
                Q(code__icontains=q)
                | Q(title__icontains=q)
                | Q(provider_name__icontains=q)
                | Q(requested_by_name__icontains=q)
                | Q(sponsor_name__icontains=q)
                | Q(beneficiary_name__icontains=q)
            )
        return qs

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = dict(serializer.validated_data)
        slot_id = data.pop("slot_id", None)
        actor = data.pop("actor", None)

        instance, err = _handle_domain_action(
            lambda: create_service_request(data, slot_id=slot_id, actor=actor)
        )
        if err is not None:
            return err

        out = self.get_serializer(instance)
        return Response(out.data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"])
    def approve(self, request, pk=None):
        req_obj = self.get_object()
        serializer = ApprovalActionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        updated, err = _handle_domain_action(
            lambda: approve_service_request(
                req_obj,
                approved=serializer.validated_data["approved"],
                actor=serializer.validated_data["actor"],
                note=serializer.validated_data["note"],
            )
        )
        if err is not None:
            return err
        return Response(self.get_serializer(updated).data)

    @action(detail=True, methods=["post"], url_path="status")
    def change_status(self, request, pk=None):
        req_obj = self.get_object()
        serializer = StatusTransitionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        v = serializer.validated_data

        updated, err = _handle_domain_action(
            lambda: transition_request_status(
                req_obj,
                next_status=v["status"],
                actor=v["actor"],
                note=v["note"],
                quoted_cost=v.get("quoted_cost"),
                final_cost=v.get("final_cost"),
                work_summary=v.get("work_summary"),
                provider_id=v.get("provider_id"),
                provider_name=v.get("provider_name"),
            )
        )
        if err is not None:
            return err
        return Response(self.get_serializer(updated).data)

    @action(detail=True, methods=["post"])
    def reschedule(self, request, pk=None):
        req_obj = self.get_object()
        serializer = RescheduleSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        v = serializer.validated_data

        updated, err = _handle_domain_action(
            lambda: reschedule_service_request(
                req_obj,
                actor=v["actor"],
                preferred_date=v.get("preferred_date"),
                scheduled_slot=v.get("scheduled_slot"),
                slot_id=v.get("slot_id"),
                note=v["note"],
            )
        )
        if err is not None:
            return err
        return Response(self.get_serializer(updated).data)

    @action(detail=True, methods=["post"])
    def cancel(self, request, pk=None):
        req_obj = self.get_object()
        serializer = EscrowDecisionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        v = serializer.validated_data

        updated, err = _handle_domain_action(
            lambda: transition_request_status(
                req_obj,
                next_status=RequestStatus.CANCELLED,
                actor=v["actor"],
                note=v["note"] or "Request cancelled.",
            )
        )
        if err is not None:
            return err
        return Response(self.get_serializer(updated).data)

    @action(detail=True, methods=["post"])
    def pay(self, request, pk=None):
        req_obj = self.get_object()
        serializer = EscrowPaySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        v = serializer.validated_data

        payment, err = _handle_domain_action(
            lambda: pay_request_in_escrow(
                req_obj,
                actor=v["actor"],
                payment_method=v["payment_method"],
                amount=v.get("amount"),
                currency=v["currency"],
                note=v["note"],
            )
        )
        if err is not None:
            return err
        return Response(
            EscrowPaymentSerializer(payment).data,
            status=status.HTTP_201_CREATED,
        )

    @action(detail=True, methods=["post"])
    def complete(self, request, pk=None):
        req_obj = self.get_object()
        serializer = CompleteRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        v = serializer.validated_data

        updated, err = _handle_domain_action(
            lambda: complete_request_with_proof(
                req_obj,
                actor=v["actor"],
                work_summary=v["work_summary"],
                final_cost=v.get("final_cost"),
                completion_proof_url=v["completion_proof_url"],
                completion_proof_note=v["completion_proof_note"],
            )
        )
        if err is not None:
            return err
        return Response(self.get_serializer(updated).data)

    @action(detail=True, methods=["post"], url_path="confirm-delivery")
    def confirm_delivery(self, request, pk=None):
        req_obj = self.get_object()
        serializer = ConfirmDeliverySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        v = serializer.validated_data

        updated, err = _handle_domain_action(
            lambda: confirm_beneficiary_delivery(
                req_obj,
                actor=v["actor"] or req_obj.beneficiary_name or "beneficiary",
                note=v["note"],
            )
        )
        if err is not None:
            return err
        return Response(self.get_serializer(updated).data)

    @action(detail=True, methods=["post"], url_path="release-payment")
    def release_payment(self, request, pk=None):
        req_obj = self.get_object()
        serializer = EscrowDecisionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        v = serializer.validated_data

        payment, err = _handle_domain_action(
            lambda: release_escrow_payment(
                req_obj,
                actor=v["actor"],
                note=v["note"],
            )
        )
        if err is not None:
            return err
        return Response(EscrowPaymentSerializer(payment).data)

    @action(detail=True, methods=["post"], url_path="refund-payment")
    def refund_payment(self, request, pk=None):
        req_obj = self.get_object()
        serializer = EscrowDecisionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        v = serializer.validated_data

        payment, err = _handle_domain_action(
            lambda: refund_escrow_payment(
                req_obj,
                actor=v["actor"],
                note=v["note"],
            )
        )
        if err is not None:
            return err
        return Response(EscrowPaymentSerializer(payment).data)

    @action(detail=True, methods=["get"])
    def traceability(self, request, pk=None):
        req_obj = self.get_object()
        escrow = getattr(req_obj, "escrow_payment", None)
        return Response(
            {
                "request_id": req_obj.id,
                "code": req_obj.code,
                "title": req_obj.title,
                "status": req_obj.status,
                "is_remote_booking": req_obj.is_remote_booking,
                "sponsor_name": req_obj.sponsor_name,
                "beneficiary_name": req_obj.beneficiary_name,
                "provider_name": req_obj.provider_name,
                "completion_proof_url": req_obj.completion_proof_url,
                "completion_proof_note": req_obj.completion_proof_note,
                "beneficiary_confirmed": req_obj.beneficiary_confirmed,
                "beneficiary_confirmed_at": req_obj.beneficiary_confirmed_at,
                "escrow_payment": (
                    EscrowPaymentSerializer(escrow).data if escrow else None
                ),
                "timeline": RequestTimelineEntrySerializer(
                    req_obj.timeline.all(), many=True
                ).data,
            }
        )


class ProviderSlotViewSet(viewsets.ModelViewSet):
    """Manage provider availability windows for scheduling."""

    serializer_class = ProviderSlotSerializer

    def get_queryset(self):
        qs = ProviderSlot.objects.all()
        params = self.request.query_params
        if params.get("provider_id"):
            qs = qs.filter(provider_id=params["provider_id"])
        if params.get("date"):
            qs = qs.filter(date=params["date"])
        if params.get("available") in {"true", "false"}:
            qs = qs.filter(is_available=(params["available"] == "true"))
        return qs

    @action(detail=True, methods=["post"])
    def toggle(self, request, pk=None):
        slot = self.get_object()
        slot.is_available = not slot.is_available
        slot.save(update_fields=["is_available"])
        return Response(self.get_serializer(slot).data)


class ScheduleView(APIView):
    """Return scheduled appointments for families or providers."""

    def get(self, request):
        qs = ServiceRequest.objects.select_related(
            "slot_ref", "escrow_payment"
        ).prefetch_related("timeline")

        params = request.query_params
        if params.get("include_all") != "true":
            qs = qs.exclude(
                status__in=[RequestStatus.COMPLETED, RequestStatus.CANCELLED]
            )
        if params.get("family_id"):
            qs = qs.filter(family_id=params["family_id"])
        if params.get("provider_id"):
            qs = qs.filter(provider_id=params["provider_id"])
        if params.get("date"):
            qs = qs.filter(preferred_date=params["date"])

        qs = qs.order_by("preferred_date", "scheduled_slot", "id")
        serializer = ServiceRequestSerializer(qs, many=True)
        return Response(serializer.data)


class ExpenseViewSet(viewsets.ModelViewSet):
    """Track household expenses, monthly/category summaries, and CSV export."""

    serializer_class = ExpenseSerializer

    def _filtered_queryset(self):
        qs = Expense.objects.select_related("request").all()
        params = self.request.query_params
        if params.get("family_id"):
            qs = qs.filter(family_id=params["family_id"])
        if params.get("category"):
            qs = qs.filter(category=params["category"])
        if params.get("status"):
            qs = qs.filter(status=params["status"])
        month = params.get("month")
        if month and len(month) == 7 and "-" in month:
            year_str, month_str = month.split("-", 1)
            if year_str.isdigit() and month_str.isdigit():
                qs = qs.filter(
                    incurred_on__year=int(year_str),
                    incurred_on__month=int(month_str),
                )
        return qs

    def get_queryset(self):
        return self._filtered_queryset()

    @action(detail=False, methods=["get"])
    def summary(self, request):
        qs = self._filtered_queryset()
        active_qs = qs.exclude(status=ExpenseStatus.REFUNDED)

        def _sum(queryset):
            total = queryset.aggregate(total=Sum("amount"))["total"] or Decimal("0.00")
            return f"{Decimal(total):.2f}"

        monthly_rows = (
            active_qs.annotate(month=TruncMonth("incurred_on"))
            .values("month")
            .annotate(total=Sum("amount"), count=Count("id"))
            .order_by("month")
        )
        category_rows = (
            active_qs.values("category")
            .annotate(total=Sum("amount"), count=Count("id"))
            .order_by("-total")
        )

        return Response(
            {
                "total_committed": _sum(active_qs),
                "settled_amount": _sum(active_qs.filter(status=ExpenseStatus.SETTLED)),
                "held_amount": _sum(active_qs.filter(status=ExpenseStatus.HELD)),
                "estimated_amount": _sum(
                    active_qs.filter(status=ExpenseStatus.ESTIMATED)
                ),
                "refunded_amount": _sum(qs.filter(status=ExpenseStatus.REFUNDED)),
                "job_count": active_qs.count(),
                "monthly_totals": [
                    {
                        "month": row["month"].strftime("%Y-%m"),
                        "total": f"{Decimal(row['total']):.2f}",
                        "count": row["count"],
                    }
                    for row in monthly_rows
                    if row["month"] is not None
                ],
                "category_totals": [
                    {
                        "category": row["category"],
                        "total": f"{Decimal(row['total']):.2f}",
                        "count": row["count"],
                    }
                    for row in category_rows
                ],
            }
        )

    @action(detail=False, methods=["get"])
    def export(self, request):
        qs = self._filtered_queryset()
        response = HttpResponse(content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="sfsms-expenses.csv"'
        writer = csv.writer(response)
        writer.writerow(
            [
                "Request Code",
                "Date",
                "Title",
                "Category",
                "Family ID",
                "Status",
                "Amount",
                "Currency",
            ]
        )
        for item in qs:
            writer.writerow(
                [
                    item.request.code if item.request else "",
                    item.incurred_on.isoformat(),
                    item.title,
                    item.category,
                    item.family_id,
                    item.status,
                    str(item.amount),
                    item.currency,
                ]
            )
        return response
