from decimal import Decimal

from django.test import TestCase
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from .models import (
    EscrowPayment,
    EscrowStatus,
    Expense,
    ExpenseStatus,
    FamilyApprovalStatus,
    ProviderSlot,
    RequestStatus,
    ServiceRequest,
)


class HealthCheckTest(TestCase):
    def test_root_endpoint_lists_api_routes(self):
        response = self.client.get(reverse("root"))

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["status"], "ok")
        self.assertIn("requests", response.json()["endpoints"])

    def test_health_endpoint_returns_ok(self):
        response = self.client.get(reverse("health"))

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"status": "ok"})


class ServiceRequestWorkflowTest(APITestCase):
    def test_create_request_generates_code_timeline_and_expense(self):
        payload = {
            "family_id": "fam-01",
            "requested_by_name": "Duplex Landry",
            "category": "plumbing",
            "title": "Fix kitchen sink leak",
            "description": "Pipe under sink is dripping.",
            "urgency": "Urgent",
            "preferred_date": "2026-11-24",
            "scheduled_slot": "09:00 - 11:00",
            "quoted_cost": "15000.00",
        }
        response = self.client.post("/api/requests/", payload, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        data = response.json()
        self.assertTrue(data["code"].startswith("REQ-"))
        self.assertEqual(data["status"], RequestStatus.PENDING)
        self.assertEqual(len(data["timeline"]), 1)

        expense = Expense.objects.get(request_id=data["id"])
        self.assertEqual(expense.amount, Decimal("15000.00"))
        self.assertEqual(expense.status, ExpenseStatus.ESTIMATED)

    def test_status_transitions_and_invalid_transition_rejected(self):
        req = ServiceRequest.objects.create(
            family_id="fam-01",
            requested_by_name="Marie",
            category="electrical",
            title="Replace breaker",
            description="Main breaker trips.",
            preferred_date="2026-11-25",
            quoted_cost=Decimal("20000.00"),
        )

        # Cannot jump directly from Pending to Completed
        bad_resp = self.client.post(
            f"/api/requests/{req.id}/status/",
            {"status": "Completed", "actor": "provider"},
            format="json",
        )
        self.assertEqual(bad_resp.status_code, status.HTTP_400_BAD_REQUEST)

        # Valid sequence: Pending -> Accepted -> Scheduled -> In Progress
        for next_status in ["Accepted", "Scheduled", "In Progress"]:
            resp = self.client.post(
                f"/api/requests/{req.id}/status/",
                {"status": next_status, "actor": "provider"},
                format="json",
            )
            self.assertEqual(resp.status_code, status.HTTP_200_OK)
            self.assertEqual(resp.json()["status"], next_status)

    def test_family_approval_blocks_or_cancels_when_rejected(self):
        req = ServiceRequest.objects.create(
            family_id="fam-01",
            requested_by_name="Junior",
            category="cleaning",
            title="Deep clean living room",
            description="End of month clean.",
            preferred_date="2026-11-26",
            family_approval=FamilyApprovalStatus.PENDING_APPROVAL,
        )

        # Cannot advance unapproved request
        resp = self.client.post(
            f"/api/requests/{req.id}/status/",
            {"status": "Accepted", "actor": "provider"},
            format="json",
        )
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)

        # Rejecting cancels the request
        reject_resp = self.client.post(
            f"/api/requests/{req.id}/approve/",
            {"approved": False, "actor": "family_admin"},
            format="json",
        )
        self.assertEqual(reject_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(reject_resp.json()["status"], RequestStatus.CANCELLED)
        self.assertEqual(
            reject_resp.json()["family_approval"],
            FamilyApprovalStatus.REJECTED,
        )

    def test_filter_requests_by_search_and_category(self):
        ServiceRequest.objects.create(
            family_id="fam-01",
            requested_by_name="Alice",
            category="plumbing",
            title="Bathroom tap repair",
            description="Tap leaking.",
            preferred_date="2026-11-24",
        )
        ServiceRequest.objects.create(
            family_id="fam-02",
            requested_by_name="Bob",
            category="gardening",
            title="Trim backyard hedge",
            description="Overgrown bushes.",
            preferred_date="2026-11-25",
        )

        resp = self.client.get("/api/requests/?category=plumbing&search=tap")
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(len(resp.json()), 1)
        self.assertEqual(resp.json()[0]["title"], "Bathroom tap repair")


class SchedulingTest(APITestCase):
    def setUp(self):
        self.slot1 = ProviderSlot.objects.create(
            provider_id="prov-1",
            provider_name="Kofi Plumbing",
            date="2026-11-24",
            time_window="09:00 - 11:00",
            is_available=True,
        )
        self.slot2 = ProviderSlot.objects.create(
            provider_id="prov-1",
            provider_name="Kofi Plumbing",
            date="2026-11-25",
            time_window="14:00 - 16:00",
            is_available=True,
        )

    def test_book_slot_reschedule_and_cancel_frees_slot(self):
        # Book slot1 when creating request
        create_resp = self.client.post(
            "/api/requests/",
            {
                "family_id": "fam-01",
                "requested_by_name": "Paul",
                "category": "plumbing",
                "title": "Install water heater",
                "description": "New unit installation.",
                "preferred_date": "2026-11-24",
                "slot_id": self.slot1.id,
            },
            format="json",
        )
        self.assertEqual(create_resp.status_code, status.HTTP_201_CREATED)
        req_id = create_resp.json()["id"]

        self.slot1.refresh_from_db()
        self.assertFalse(self.slot1.is_available)

        # Double booking slot1 fails
        dup_resp = self.client.post(
            "/api/requests/",
            {
                "family_id": "fam-02",
                "requested_by_name": "Nina",
                "category": "plumbing",
                "title": "Another job",
                "description": "Pipe fix.",
                "preferred_date": "2026-11-24",
                "slot_id": self.slot1.id,
            },
            format="json",
        )
        self.assertEqual(dup_resp.status_code, status.HTTP_400_BAD_REQUEST)

        # Reschedule to slot2 frees slot1 and reserves slot2
        resched_resp = self.client.post(
            f"/api/requests/{req_id}/reschedule/",
            {"slot_id": self.slot2.id, "actor": "Paul"},
            format="json",
        )
        self.assertEqual(resched_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(resched_resp.json()["status"], RequestStatus.SCHEDULED)
        self.assertEqual(resched_resp.json()["preferred_date"], "2026-11-25")

        self.slot1.refresh_from_db()
        self.slot2.refresh_from_db()
        self.assertTrue(self.slot1.is_available)
        self.assertFalse(self.slot2.is_available)

        # Schedule endpoint lists this visit
        sched_resp = self.client.get("/api/schedule/?family_id=fam-01")
        self.assertEqual(sched_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(len(sched_resp.json()), 1)

        # Cancel frees slot2 and removes from active schedule
        cancel_resp = self.client.post(
            f"/api/requests/{req_id}/cancel/",
            {"actor": "Paul", "note": "Plans changed"},
            format="json",
        )
        self.assertEqual(cancel_resp.status_code, status.HTTP_200_OK)
        self.slot2.refresh_from_db()
        self.assertTrue(self.slot2.is_available)

        sched_after = self.client.get("/api/schedule/?family_id=fam-01")
        self.assertEqual(len(sched_after.json()), 0)

    def test_toggle_slot_availability(self):
        resp = self.client.post(f"/api/slots/{self.slot1.id}/toggle/")
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertFalse(resp.json()["is_available"])


class ExpenseTrackingTest(APITestCase):
    def test_expense_summary_and_csv_export(self):
        Expense.objects.create(
            family_id="fam-01",
            category="plumbing",
            title="Pipe repair",
            amount=Decimal("10000.00"),
            status=ExpenseStatus.SETTLED,
            incurred_on="2026-11-10",
        )
        Expense.objects.create(
            family_id="fam-01",
            category="electrical",
            title="Outlet replacement",
            amount=Decimal("5000.00"),
            status=ExpenseStatus.ESTIMATED,
            incurred_on="2026-11-18",
        )
        Expense.objects.create(
            family_id="fam-01",
            category="cleaning",
            title="Cancelled clean",
            amount=Decimal("3000.00"),
            status=ExpenseStatus.REFUNDED,
            incurred_on="2026-10-12",
        )

        summary_resp = self.client.get("/api/expenses/summary/?family_id=fam-01")
        self.assertEqual(summary_resp.status_code, status.HTTP_200_OK)
        summary = summary_resp.json()

        self.assertEqual(summary["total_committed"], "15000.00")
        self.assertEqual(summary["settled_amount"], "10000.00")
        self.assertEqual(summary["estimated_amount"], "5000.00")
        self.assertEqual(summary["refunded_amount"], "3000.00")
        self.assertEqual(summary["job_count"], 2)
        self.assertEqual(len(summary["monthly_totals"]), 1)
        self.assertEqual(summary["monthly_totals"][0]["month"], "2026-11")
        self.assertEqual(len(summary["category_totals"]), 2)

        export_resp = self.client.get("/api/expenses/export/?family_id=fam-01")
        self.assertEqual(export_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(export_resp["Content-Type"], "text/csv")
        body = export_resp.content.decode("utf-8")
        self.assertIn("Pipe repair", body)
        self.assertIn("10000.00", body)


class RemoteBookingEscrowTest(APITestCase):
    def test_remote_booking_requires_sponsor_and_beneficiary(self):
        resp = self.client.post(
            "/api/requests/",
            {
                "family_id": "fam-cmr",
                "requested_by_name": "Agape",
                "category": "hairdressing",
                "title": "Braids appointment",
                "description": "Full hair styling.",
                "preferred_date": "2026-11-28",
                "is_remote_booking": True,
            },
            format="json",
        )
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)

    def test_end_to_end_agape_ruth_escrow_traceability(self):
        # 1. Agape in Canada books salon for Ruth in Cameroon
        create_resp = self.client.post(
            "/api/requests/",
            {
                "family_id": "fam-cmr",
                "requested_by_name": "Agape",
                "category": "hairdressing",
                "provider_id": "salon-douala-01",
                "provider_name": "Belle Reine Salon",
                "title": "Hair braiding for Ruth",
                "description": "Knotless braids appointment.",
                "preferred_date": "2026-11-28",
                "scheduled_slot": "10:00 - 13:00",
                "quoted_cost": "25000.00",
                "is_remote_booking": True,
                "sponsor_name": "Agape",
                "sponsor_email": "agape@example.com",
                "beneficiary_name": "Ruth",
                "beneficiary_phone": "+237670000000",
            },
            format="json",
        )
        self.assertEqual(create_resp.status_code, status.HTTP_201_CREATED)
        req_id = create_resp.json()["id"]

        # 2. Agape pays in sandbox -> Paid -> Held in escrow
        pay_resp = self.client.post(
            f"/api/requests/{req_id}/pay/",
            {
                "payment_method": "mobile_money",
                "currency": "XAF",
                "actor": "Agape",
            },
            format="json",
        )
        self.assertEqual(pay_resp.status_code, status.HTTP_201_CREATED)
        self.assertEqual(pay_resp.json()["status"], EscrowStatus.HELD)
        self.assertEqual(
            [log["new_status"] for log in pay_resp.json()["audit_logs"]],
            [EscrowStatus.PAID, EscrowStatus.HELD],
        )

        # Cannot release payment before completion & confirmation
        early_release = self.client.post(
            f"/api/requests/{req_id}/release-payment/",
            {"actor": "platform"},
            format="json",
        )
        self.assertEqual(early_release.status_code, status.HTTP_400_BAD_REQUEST)

        # 3. Salon accepts, schedules, and starts job
        for st in ["Accepted", "Scheduled", "In Progress"]:
            r = self.client.post(
                f"/api/requests/{req_id}/status/",
                {"status": st, "actor": "Belle Reine Salon"},
                format="json",
            )
            self.assertEqual(r.status_code, status.HTTP_200_OK)

        # Remote booking requires completion proof
        no_proof = self.client.post(
            f"/api/requests/{req_id}/complete/",
            {"actor": "Belle Reine Salon", "work_summary": "Done"},
            format="json",
        )
        self.assertEqual(no_proof.status_code, status.HTTP_400_BAD_REQUEST)

        # 4. Salon uploads completion proof and marks Completed
        complete_resp = self.client.post(
            f"/api/requests/{req_id}/complete/",
            {
                "actor": "Belle Reine Salon",
                "work_summary": "Knotless braids completed.",
                "final_cost": "25000.00",
                "completion_proof_url": "https://example.com/proof/braids.jpg",
                "completion_proof_note": "Photo of finished hair and receipt.",
            },
            format="json",
        )
        self.assertEqual(complete_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(complete_resp.json()["status"], RequestStatus.COMPLETED)

        # Still cannot release until Ruth confirms delivery
        unconfirmed_release = self.client.post(
            f"/api/requests/{req_id}/release-payment/",
            {"actor": "platform"},
            format="json",
        )
        self.assertEqual(unconfirmed_release.status_code, status.HTTP_400_BAD_REQUEST)

        # 5. Ruth confirms service was delivered
        confirm_resp = self.client.post(
            f"/api/requests/{req_id}/confirm-delivery/",
            {"actor": "Ruth", "note": "Hair looks great, service delivered!"},
            format="json",
        )
        self.assertEqual(confirm_resp.status_code, status.HTTP_200_OK)
        self.assertTrue(confirm_resp.json()["beneficiary_confirmed"])

        # 6. Platform releases escrow to salon
        release_resp = self.client.post(
            f"/api/requests/{req_id}/release-payment/",
            {"actor": "platform"},
            format="json",
        )
        self.assertEqual(release_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(release_resp.json()["status"], EscrowStatus.RELEASED)

        expense = Expense.objects.get(request_id=req_id)
        self.assertEqual(expense.status, ExpenseStatus.SETTLED)

        # 7. Agape inspects full traceability timeline
        trace_resp = self.client.get(f"/api/requests/{req_id}/traceability/")
        self.assertEqual(trace_resp.status_code, status.HTTP_200_OK)
        trace = trace_resp.json()
        self.assertTrue(trace["beneficiary_confirmed"])
        self.assertEqual(trace["escrow_payment"]["status"], EscrowStatus.RELEASED)
        self.assertEqual(len(trace["escrow_payment"]["audit_logs"]), 3)
        self.assertGreaterEqual(len(trace["timeline"]), 7)

    def test_cancelling_held_booking_refunds_escrow(self):
        req = ServiceRequest.objects.create(
            family_id="fam-cmr",
            requested_by_name="Agape",
            category="plumbing",
            title="Fix pump",
            description="Water pump down.",
            preferred_date="2026-11-29",
            quoted_cost=Decimal("18000.00"),
            is_remote_booking=True,
            sponsor_name="Agape",
            beneficiary_name="Ruth",
        )
        self.client.post(
            f"/api/requests/{req.id}/pay/",
            {"payment_method": "card", "currency": "XAF", "actor": "Agape"},
            format="json",
        )

        cancel_resp = self.client.post(
            f"/api/requests/{req.id}/cancel/",
            {"actor": "Agape", "note": "Provider unavailable"},
            format="json",
        )
        self.assertEqual(cancel_resp.status_code, status.HTTP_200_OK)
        self.assertFalse(cancel_resp.json()["paid"])

        escrow = EscrowPayment.objects.get(request=req)
        self.assertEqual(escrow.status, EscrowStatus.REFUNDED)

        expense = Expense.objects.get(request=req)
        self.assertEqual(expense.status, ExpenseStatus.REFUNDED)
