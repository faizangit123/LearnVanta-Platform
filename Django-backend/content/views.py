from uuid import uuid4
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAdminUser
from rest_framework.response import Response
from django.shortcuts import get_object_or_404

from .models import Class, Subject, Chapter, Video, Playlist
from .serializers import (
    ClassSerializer,
    SubjectSerializer,
    ChapterSerializer,
    VideoSerializer,
    VideoDetailSerializer,  
    VideoCreateSerializer,
    PlaylistSerializer
)

from django.db.models import Q


LEVELS = ("Class 10", "Class 11", "Class 12", "College")


def maths_levels():
    return Class.objects.filter(is_active=True, name__in=LEVELS)


def maths_subjects():
    return Subject.objects.filter(class_ref__in=maths_levels(), is_active=True, name__in=("Mathematics", "Maths"))


def maths_chapters():
    return Chapter.objects.filter(is_active=True, subject__in=maths_subjects())


def maths_videos():
    return Video.objects.filter(is_active=True, chapter__in=maths_chapters())



# ===========================
# PUBLIC APIs
# ===========================

@api_view(['GET'])
@permission_classes([AllowAny])
def all_videos(request):
    q = request.query_params.get("search", "").strip()
    ordering = request.query_params.get("ordering", "-published_at")

    videos = maths_videos().select_related("chapter__subject__class_ref")
    if request.query_params.get("subject"):
        videos = videos.filter(chapter__subject_id=request.query_params["subject"])
    if q:
        videos = videos.filter(
            Q(title__icontains=q) |
            Q(description__icontains=q)
        )

    allowed_ordering = {
        "published_at": "published_at",
        "-published_at": "-published_at",
        "views": "views",
        "-views": "-views",
    }

    videos = videos.order_by(
        allowed_ordering.get(ordering, "-published_at")
    )

    return Response(VideoSerializer(videos, many=True).data)


@api_view(['GET'])
@permission_classes([AllowAny])
def classes_list(request):
    data = maths_levels()
    return Response(ClassSerializer(data, many=True).data)

@api_view(['GET'])
@permission_classes([AllowAny])
def class_detail(request, class_id):
    cls = get_object_or_404(maths_levels(), id=class_id, is_active=True)
    return Response(ClassSerializer(cls).data)

@api_view(["GET"])
@permission_classes([AllowAny])
def subject_detail(request, subject_id):
    subject = get_object_or_404(maths_subjects(), pk=subject_id, is_active=True)
    return Response({**SubjectSerializer(subject).data, "class_ref": ClassSerializer(subject.class_ref).data})


@api_view(["GET"])
@permission_classes([AllowAny])
def chapters_list(request):
    chapters = maths_chapters().select_related("subject")
    if request.query_params.get("subject"):
        chapters = chapters.filter(subject_id=request.query_params["subject"])
    return Response(ChapterSerializer(chapters, many=True).data)


@api_view(["GET"])
@permission_classes([AllowAny])
def chapter_detail(request, chapter_id):
    chapter = get_object_or_404(maths_chapters(), pk=chapter_id, is_active=True)
    subject = chapter.subject
    return Response({
        **ChapterSerializer(chapter).data,
        "subject": {**SubjectSerializer(subject).data, "class_ref": ClassSerializer(subject.class_ref).data},
    })


@api_view(["GET"])
@permission_classes([AllowAny])
def subjects_list(request):
    """
    Return all active subjects (admin + dashboard use)
    """
    subjects = maths_subjects().select_related("class_ref").order_by("order")
    serializer = SubjectSerializer(subjects, many=True)
    return Response(serializer.data)

@api_view(['GET'])
@permission_classes([AllowAny])
def subjects_by_class(request, class_id):
    data = maths_subjects().filter(class_ref__id=class_id, is_active=True)
    return Response(SubjectSerializer(data, many=True).data)

@api_view(['GET'])
@permission_classes([AllowAny])
def chapters_by_subject(request, subject_id):
    data = maths_chapters().filter(subject_id=subject_id, is_active=True)
    return Response(ChapterSerializer(data, many=True).data)

@api_view(['GET'])
@permission_classes([AllowAny])
def videos_by_chapter(request, chapter_id):
    videos = maths_videos().filter(chapter_id=chapter_id,is_active=True).select_related("chapter__subject__class_ref")
    serializer = VideoSerializer(videos, many=True)
    return Response(serializer.data)

@api_view(['GET'])
@permission_classes([AllowAny])
def video_detail(request, video_id):
    video = get_object_or_404(maths_videos(), id=video_id, is_active=True)
    return Response(VideoDetailSerializer(video).data)

@api_view(['GET'])
@permission_classes([AllowAny])
def trending_videos(request):
    data = maths_videos().filter(is_trending=True, is_active=True)
    return Response(VideoSerializer(data, many=True).data)


@api_view(["GET"])
@permission_classes([AllowAny])
def search_subjects(request):
    q = request.query_params.get("q", "")
    subjects = maths_subjects().filter(name__icontains=q)
    serializer = SubjectSerializer(subjects, many=True)
    return Response(serializer.data)

@api_view(["GET"])
@permission_classes([AllowAny])
def search_chapters(request):
    q = request.query_params.get("q", "")
    chapters = maths_chapters().filter(name__icontains=q)
    serializer = ChapterSerializer(chapters, many=True)
    return Response(serializer.data)



# ===========================
# ADMIN APIs
# ===========================

@api_view(['GET'])
@permission_classes([IsAdminUser])
def admin_videos_list(request):
    videos = Video.objects.all()
    return Response(VideoSerializer(videos, many=True).data)


@api_view(['POST'])
@permission_classes([IsAdminUser])
def create_video(request):
    serializer = VideoCreateSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    video = serializer.save(id=uuid4().hex)
    return Response(VideoSerializer(video).data, status=201)


@api_view(['PATCH'])
@permission_classes([IsAdminUser])
def update_video(request, video_id):
    video = get_object_or_404(Video, id=video_id)
    serializer = VideoCreateSerializer(video, data=request.data, partial=True)
    serializer.is_valid(raise_exception=True)
    video = serializer.save()
    return Response(VideoSerializer(video).data)


@api_view(['DELETE'])
@permission_classes([IsAdminUser])
def delete_video(request, video_id):
    video = get_object_or_404(Video, id=video_id)
    video.delete()
    return Response({"success": True})


@api_view(['POST'])
@permission_classes([IsAdminUser])
def bulk_update_videos(request):
    ids = request.data.get("video_ids", [])
    updates = request.data.get("updates", {})
    if not isinstance(ids, list) or not isinstance(updates, dict) or not isinstance(updates.get("is_trending"), bool):
        return Response({"detail": "Provide video IDs and a trending flag."}, status=400)
    count = Video.objects.filter(id__in=ids).update(is_trending=updates["is_trending"])
    return Response({"updatedCount": count})


@api_view(['POST'])
@permission_classes([IsAdminUser])
def bulk_delete_videos(request):
    ids = request.data.get("video_ids", [])
    deleted, _ = Video.objects.filter(id__in=ids).delete()
    return Response({"deletedCount": deleted})


# ===========================
# PLAYLIST ADMIN
# ===========================

@api_view(['GET'])
@permission_classes([IsAdminUser])
def playlists_list(request):
    data = Playlist.objects.all()
    return Response(PlaylistSerializer(data, many=True).data)


@api_view(['POST'])
@permission_classes([IsAdminUser])
def create_playlist(request):
    serializer = PlaylistSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    playlist = serializer.save(id=uuid4().hex)
    return Response(PlaylistSerializer(playlist).data, status=201)


@api_view(['PATCH'])
@permission_classes([IsAdminUser])
def update_playlist(request, playlist_id):
    playlist = get_object_or_404(Playlist, id=playlist_id)
    serializer = PlaylistSerializer(playlist, data=request.data, partial=True)
    serializer.is_valid(raise_exception=True)
    playlist = serializer.save()
    return Response(PlaylistSerializer(playlist).data)


@api_view(['DELETE'])
@permission_classes([IsAdminUser])
def delete_playlist(request, playlist_id):
    playlist = get_object_or_404(Playlist, id=playlist_id)
    playlist.delete()
    return Response({"success": True})
