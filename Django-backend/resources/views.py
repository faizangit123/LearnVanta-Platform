from django.db.models import F
from django.shortcuts import get_object_or_404
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated, IsAdminUser
from rest_framework.response import Response

from content.models import Chapter
from .models import Resource
from .serializers import ResourceSerializer


@api_view(["GET"])
@permission_classes([IsAdminUser])
def resource_list(request):
    rows = Resource.objects.select_related("chapter").order_by("-uploaded_at")
    return Response(ResourceSerializer(rows, many=True, context={"request": request}).data)


@api_view(["GET"])
@permission_classes([AllowAny])
def resources_by_chapter(request, chapter_id):
    rows = Resource.objects.filter(chapter_id=chapter_id, chapter__is_active=True).select_related("chapter")
    return Response(ResourceSerializer(rows, many=True, context={"request": request}).data)


@api_view(["GET", "PATCH", "DELETE"])
@permission_classes([IsAuthenticated])
def resource_detail(request, resource_id):
    resource = get_object_or_404(Resource, pk=resource_id)
    if request.method != "GET" and not request.user.is_admin:
        return Response(status=403)
    if request.method == "DELETE":
        resource.delete()
        return Response(status=204)
    if request.method == "PATCH":
        serializer = ResourceSerializer(resource, data={"title": request.data.get("title")}, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
    return Response(ResourceSerializer(resource, context={"request": request}).data)


@api_view(["POST"])
@permission_classes([IsAdminUser])
def resource_upload(request):
    chapter = get_object_or_404(Chapter, id=request.data.get("chapter_id"))
    kind = request.data.get("resource_type")
    document = request.FILES.get("file")
    if kind not in Resource.ResourceType.values:
        return Response({"detail": "Choose a valid resource type."}, status=400)
    if not document or document.size > 10 * 1024 * 1024 or document.read(5) != b"%PDF-":
        return Response({"detail": "Select a PDF up to 10 MB."}, status=400)
    document.seek(0)
    title = (request.data.get("title") or "").strip() or Resource.ResourceType(kind).label
    if len(title) > 200 or not document.name.lower().endswith(".pdf"):
        return Response({"detail": "Check the PDF name and title."}, status=400)
    row, created = Resource.objects.update_or_create(
        chapter=chapter, type=kind,
        defaults=dict(title=title, file=document, file_name=document.name,
                      file_size=document.size, mime_type="application/pdf", uploaded_by=request.user),
    )
    return Response(ResourceSerializer(row, context={"request": request}).data, status=201 if created else 200)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def track_download(request, resource_id):
    row = get_object_or_404(Resource, pk=resource_id)
    Resource.objects.filter(pk=row.pk).update(download_count=F("download_count") + 1)
    return Response({"success": True})
