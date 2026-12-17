from rest_framework import permissions


class IsPatientOwner(permissions.BasePermission):
    """Allow access only to the user who created the patient record."""

    def has_object_permission(self, request, view, obj):
        return obj.created_by == request.user
