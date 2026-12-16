import json
from pathlib import Path

from django.core.management.base import BaseCommand
from django.db import transaction

from content.models import Class, Subject, Chapter, Video, SeedLock


class Command(BaseCommand):
    help = "Populate an empty classroom with sample maths lessons"

    @transaction.atomic
    def handle(self, *args, **kwargs):
        if any(model.objects.exists() for model in (Class, Subject, Chapter, Video)):
            self.stdout.write("Existing catalog left untouched.")
            return
        _, created = SeedLock.objects.get_or_create(key="learnvanta_maths_v1")
        if not created:
            return

        data = json.loads((Path(__file__).resolve().parents[2] / "maths.json").read_text(encoding="utf-8"))
        for grade, slug, topic, number, title, youtube_id, duration, description in data:
            level = "College" if grade == "college" else "Class " + grade
            course, _ = Class.objects.get_or_create(
                id="class-" + grade,
                defaults={"name": level, "order": ["10", "11", "12", "college"].index(grade) + 1,
                          "description": level + " mathematics"},
            )
            subject, _ = Subject.objects.get_or_create(
                id="math-" + grade,
                defaults={"class_ref": course, "name": "Mathematics", "is_primary": True,
                          "order": course.order, "description": level + " mathematics"},
            )
            chapter, _ = Chapter.objects.get_or_create(
                id=f"ch-math{grade}-{slug}",
                defaults={"name": topic, "subject": subject, "order": subject.chapters.count() + 1},
            )
            Video.objects.create(
                id=f"vid-math{grade}-{number}", title=title, chapter=chapter, description=description,
                video_type="youtube", youtube_id=youtube_id, duration=duration, tags=[topic],
                youtube_url=f"https://www.youtube.com/watch?v={youtube_id}",
                thumbnail=f"https://i.ytimg.com/vi/{youtube_id}/hqdefault.jpg", order=chapter.videos.count() + 1,
            )
        self.stdout.write(f"Created {len(data)} maths lessons.")
