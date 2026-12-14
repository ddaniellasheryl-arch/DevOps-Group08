from django.contrib import admin
from django.urls import include, path
from core.views import health_check, root_info

urlpatterns = [
    path("", root_info, name="root"),
    path("admin/", admin.site.urls),
    path("health/", health_check, name="health"),
    path("api/", include("core.urls")),
]
