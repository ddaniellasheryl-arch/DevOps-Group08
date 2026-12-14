from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    ExpenseViewSet,
    ProviderSlotViewSet,
    ScheduleView,
    ServiceRequestViewSet,
)

router = DefaultRouter()
router.register("requests", ServiceRequestViewSet, basename="service-request")
router.register("slots", ProviderSlotViewSet, basename="provider-slot")
router.register("expenses", ExpenseViewSet, basename="expense")

urlpatterns = [
    path("", include(router.urls)),
    path("schedule/", ScheduleView.as_view(), name="schedule"),
]
