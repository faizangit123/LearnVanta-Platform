from django.db import transaction
from rest_framework import serializers
from .models import Class, Subject, Chapter, Video, Playlist, PlaylistVideo
from userdata.models import WatchHistory



# ===========================
# BASIC STRUCTURE
# ===========================

class ClassSerializer(serializers.ModelSerializer):
    studentCount = serializers.SerializerMethodField()
    grade = serializers.SerializerMethodField()
    subjectCount = serializers.SerializerMethodField()

    def get_grade(self, obj):
        grade = obj.name.removeprefix("Class ")
        return int(grade) if grade.isdigit() else grade

    def get_subjectCount(self, obj):
        return obj.subjects.filter(is_active=True, name__in=("Maths", "Mathematics")).count()

    class Meta:
        model = Class
        fields = "__all__"

    def get_studentCount(self, obj):
        return (
            WatchHistory.objects
            .filter(video__chapter__subject__class_ref=obj)
            .values("user")
            .distinct()
            .count()
        )
        
# ===========================
# SUBJECT & CHAPTER
# ===========================        

class SubjectSerializer(serializers.ModelSerializer):
    classId = serializers.CharField(source="class_ref_id", read_only=True)
    class_name = serializers.CharField(source='class_ref.name', read_only=True)
    chapterCount = serializers.SerializerMethodField()
    videoCount = serializers.SerializerMethodField()
    isPrimary = serializers.BooleanField(source="is_primary", read_only=True)

    class Meta:
        model = Subject
        fields = [
            "id",
            "name",
            "description",
            "icon",
            "isPrimary",      
            "class_name", "classId", "class_ref", "color", "order",
            "chapterCount",
            "videoCount",
        ]

    def get_chapterCount(self, obj):
        return obj.chapters.filter(is_active=True).count()

    def get_videoCount(self, obj):
        return Video.objects.filter(chapter__subject=obj, chapter__is_active=True, is_active=True).count()

class ChapterSerializer(serializers.ModelSerializer):
    subjectId = serializers.CharField(source="subject_id", read_only=True)
    subject_name = serializers.CharField(source='subject.name', read_only=True)
    videoCount = serializers.SerializerMethodField()

    class Meta:
        model = Chapter
        fields = [
            "id",
            "name",
            "subject",
            "subject_name", "subjectId", "description", "duration", "order",
            "videoCount",
        ]

    def get_videoCount(self, obj):
        return Video.objects.filter(chapter=obj, is_active=True).count()
    
# ===========================
# VIDEO SERIALIZERS
# ===========================
class VideoSerializer(serializers.ModelSerializer):
    chapterId = serializers.CharField(source='chapter.id', read_only=True)
    chapterName = serializers.CharField(source='chapter.name', read_only=True)

    subjectId = serializers.CharField(source='chapter.subject.id', read_only=True)
    subjectName = serializers.CharField(source='chapter.subject.name', read_only=True)

    classId = serializers.CharField(source='chapter.subject.class_ref.id', read_only=True)
    className = serializers.CharField(source='chapter.subject.class_ref.name', read_only=True)

    isTrending = serializers.BooleanField(source='is_trending')
    videoType = serializers.CharField(source="video_type")
    publishedAt = serializers.DateTimeField(source='published_at', read_only=True)

    class Meta:
        model = Video
        fields = [
            'id',
            'title',
            'description',
            'videoType',
            'youtube_id',
            'youtube_url',
            'video_url',
            'thumbnail',
            'duration',
            'chapterId', 'chapter', 'video_type', 'published_at',
            'chapterName',
            'subjectId',
            'subjectName',
            'classId',
            'className',
            'tags',
            'views',
            'isTrending',
            'publishedAt',
            'is_active',
        ]


class VideoDetailSerializer(serializers.ModelSerializer):
    chapter = ChapterSerializer(read_only=True)
    subject = SubjectSerializer(source="chapter.subject", read_only=True)
    class_data = ClassSerializer(source="chapter.subject.class_ref", read_only=True)

    class Meta:
        model = Video
        fields = "__all__"
        
# ===========================
# VIDEO CREATE / UPDATE
# ===========================

class VideoCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Video
        fields = [
            "title",
            "description",
            "video_type",
            "youtube_id",
            "youtube_url",
            "video_url",
            "thumbnail",
            "duration",
            "chapter",
            "tags",
            "is_trending",
            "is_active",
            ]
        extra_kwargs = {
            "youtube_id": {"required": False, "allow_blank": True},
            "youtube_url": {"required": False, "allow_blank": True},
            "video_url": {"required": False, "allow_blank": True},
            "thumbnail": {"required": False, "allow_blank": True},
            "tags": {"required": False},
            }

# ===========================
# PLAYLIST SERIALIZER
# ===========================

class PlaylistSerializer(serializers.ModelSerializer):
    videoIds = serializers.ListField(child=serializers.CharField(), write_only=True, required=False)
    isPublic = serializers.BooleanField(source="is_public", required=False)
    createdAt = serializers.DateTimeField(source="created_at", read_only=True)
    chapterId = serializers.PrimaryKeyRelatedField(source="chapter", queryset=Chapter.objects.all(), required=False, allow_null=True)

    class Meta:
        model = Playlist
        fields = ["id", "title", "description", "thumbnail", "videoIds", "chapterId", "isPublic", "createdAt"]
        read_only_fields = ["id"]

    def validate_videoIds(self, ids):
        if Video.objects.filter(pk__in=ids).count() != len(ids):
            raise serializers.ValidationError("Choose each existing video once.")
        return ids

    def to_representation(self, instance):
        result = super().to_representation(instance)
        result["videoIds"] = list(instance.playlist_videos.order_by("order").values_list("video_id", flat=True))
        return result

    @transaction.atomic
    def save(self, **kwargs):
        ids = self.validated_data.pop("videoIds", None)
        instance = super().save(**kwargs)
        if ids is not None:
            instance.playlist_videos.all().delete()
            PlaylistVideo.objects.bulk_create([
                PlaylistVideo(playlist=instance, video_id=key, order=index) for index, key in enumerate(ids)
            ])
        return instance
