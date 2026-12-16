from io import StringIO
from tempfile import TemporaryDirectory
from django.core.management import call_command
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from rest_framework.test import APITestCase
from accounts.models import User
from content.models import Video, SeedLock
from .models import Note


class LearnerTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_data", stdout=StringIO())
        cls.user = User.objects.create_user(username="student", email="student@example.com")
        cls.other = User.objects.create_user(username="other", email="other@example.com")
        cls.staff = User.objects.create_user(username="staff", email="staff@example.com", is_staff=True)
        cls.root = User.objects.create_user(username="root", email="root@example.com", is_superuser=True, is_staff=True)
        cls.first = Video.objects.get(pk="vid-math11-1")
        cls.second = Video.objects.get(pk="vid-math11-2")

    def setUp(self):
        self.client.force_authenticate(self.user)

    def test_anonymous_browsing(self):
        self.client.force_authenticate(None)
        for url in ("classes", "subjects", "chapters", "videos", "subjects/class-11", "videos/chapter/ch-math11-sets"):
            result = self.client.get("/api/v1/content/" + url + "/")
            self.assertEqual(result.status_code, 200)
            self.assertTrue(result.data)
        subject = self.client.get("/api/v1/content/subjects/detail/math-11/").data
        self.assertEqual(subject["class_ref"]["id"], "class-11")
        chapter = self.client.get("/api/v1/content/chapters/detail/ch-math11-sets/").data
        self.assertEqual(chapter["subject"]["id"], "math-11")
        results = self.client.get("/api/v1/content/videos/?subject=math-11").data
        self.assertEqual({row["subjectId"] for row in results}, {"math-11"})
        self.assertEqual(self.client.get("/api/v1/userdata/notes/").status_code, 401)

    def test_seeding_does_not_wipe_existing_lessons(self):
        SeedLock.objects.all().delete()
        Video.objects.filter(pk=self.first.pk).update(title="Locally edited")
        call_command("seed_data", stdout=StringIO())
        self.first.refresh_from_db()
        self.assertEqual(self.first.title, "Locally edited")

    def test_favorites_accept_string_keys_and_clock_durations(self):
        url = "/api/v1/userdata/favorites/vid-math11-1/toggle/"
        favorite = self.client.post(url).data[0]
        self.assertEqual(favorite["video_id"], self.first.id)
        self.assertEqual(favorite["duration"], self.first.duration)
        self.assertEqual(self.client.post(url).data, [])

    def test_progress_is_reflected_in_history(self):
        base = "/api/v1/userdata/"
        self.client.post(base + "history/", {"video_id": self.first.pk})
        url = base + "progress/" + self.first.pk + "/"
        self.assertEqual(self.client.post(url, {"duration": 60, "current_time": "NaN"}).status_code, 400)
        self.client.post(url, {"duration": 60, "current_time": 15.5})
        self.assertEqual(self.client.get(url).data["currentTime"], 15.5)
        self.assertEqual(self.client.get(base + "history/").data[0]["progress"], 25)
        self.client.delete(base + "history/")
        self.assertEqual(self.client.get(base + "history/").data, [])
        summary = base + "progress/"
        self.assertEqual(self.client.get(summary).data, [
            {"videoId": self.first.pk, "progress": 25, "currentTime": 15.5}
        ])
        self.client.force_authenticate(self.other)
        self.assertEqual(self.client.get(summary).data, [])
        self.client.force_authenticate(None)
        self.assertIn(self.client.get(summary).status_code, (401, 403))

    def test_notes_are_private_and_editable(self):
        base = "/api/v1/userdata/notes/"
        row = self.client.post(base + "video/vid-math11-1/", {"content": "Study sets", "timestamp": 16}).data
        self.assertEqual(row["lesson"]["id"], self.first.id)
        path = base + str(row["id"]) + "/"
        self.client.patch(path, {"isPinned": True, "content": "Study unions"}, format="json")
        self.assertTrue(self.client.get(base).data[0]["isPinned"])
        self.client.force_authenticate(self.other)
        self.assertEqual(self.client.get(base).data, [])
        self.assertEqual(self.client.delete(path).status_code, 404)
        self.assertEqual(Note.objects.get().content, "Study unions")

    def test_playlist_order_and_ownership(self):
        base = "/api/v1/userdata/playlists/"
        item = self.client.post(base, {"name": "Revision"}).data
        url = base + str(item["id"]) + "/"
        self.assertEqual(self.client.patch(url, {"name": "Sets"}).data["name"], "Sets")
        for v in (self.first, self.second):
            self.client.post(url + "add-video/", {"video_id": v.id})
        self.assertEqual(self.client.post(url + "reorder/", {"video_ids": []}, format="json").status_code, 400)
        ids = [self.second.id, self.first.id]
        self.client.post(url + "reorder/", {"video_ids": ids}, format="json")
        self.assertEqual([row["id"] for row in self.client.get(url).data["videos"]], ids)
        self.client.force_authenticate(self.other)
        self.assertEqual(self.client.delete(url).status_code, 404)

    def test_admin_permissions(self):
        base = "/api/v1/auth/admin/users/"
        self.assertEqual(self.client.get(base).status_code, 403)
        self.client.force_authenticate(self.staff)
        self.assertEqual(self.client.get(base).status_code, 200)
        url = base + str(self.other.id) + "/"
        self.assertEqual(self.client.patch(url, {"role": "admin"}).status_code, 403)
        self.client.force_authenticate(self.root)
        self.assertEqual(self.client.delete(base + str(self.root.pk) + "/").status_code, 403)
        self.assertTrue(self.client.patch(url, {"role": "admin"}).data["is_admin"])

    def test_admin_catalog(self):
        self.client.force_authenticate(self.staff)
        base = "/api/v1/content/"
        payload = dict(title="Algebra", chapter=self.first.chapter_id, duration="04:00", youtube_id=self.first.youtube_id)
        created = self.client.post(base + "admin/videos/create/", payload, format="json")
        self.assertEqual(created.status_code, 201, created.data)
        self.assertTrue(created.data["id"])
        rows = [created.data["id"], self.first.id]
        response = self.client.post(base + "playlists/create/", {"title": "Review", "videoIds": rows}, format="json")
        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(response.data["videoIds"], rows)
        self.assertEqual(self.client.get("/api/v1/activities/recent/").status_code, 200)

    def test_chapter_attachment(self):
        base = "/api/v1/resources/"
        self.client.force_authenticate(self.staff)
        with TemporaryDirectory() as root, override_settings(MEDIA_ROOT=root):
            pdf = SimpleUploadedFile("sets.pdf", b"%PDF-1.4\n%%EOF", content_type="application/pdf")
            result = self.client.post(base + "upload/", dict(chapter_id=self.first.chapter_id, resource_type="notes", file=pdf))
            self.assertEqual(result.status_code, 201, result.data)
            self.assertTrue(result.data["file_url"].endswith(".pdf"))
            self.client.force_authenticate(self.user)
            self.assertEqual(len(self.client.get(base + "chapters/" + self.first.chapter_id + "/").data), 1)
            self.assertEqual(self.client.delete(base + str(result.data["id"]) + "/").status_code, 403)

    def test_maths_levels_and_legacy_content_filter(self):
        from content.models import Class, Subject, Chapter
        base = "/api/v1/content/"
        levels = self.client.get(base + "classes/").data
        self.assertEqual([row["name"] for row in levels], ["Class 10", "Class 11", "Class 12", "College"])
        school = Class.objects.get(pk="class-10")
        other = Subject.objects.create(id="unrelated", name="Physics", class_ref=school)
        chapter = Chapter.objects.create(id="legacy", name="Old topic", subject=other)
        Video.objects.create(id="legacy", title="Motion", chapter=chapter, duration="2:00")
        videos = self.client.get(base + "videos/").data
        self.assertEqual({v["className"] for v in videos}, {row["name"] for row in levels})
        self.assertEqual({v["subjectName"] for v in videos}, {"Mathematics"})
        self.assertEqual(self.client.get(base + "videos/legacy/").status_code, 404)


class CommentTests(APITestCase):
    def test_public_comments_require_review_and_dont_leak_receipts(self):
        call_command('seed_data', stdout=StringIO())
        url = '/api/v1/userdata/discussion/vid-math11-1/'
        self.assertEqual(self.client.post(url, {"message": "  "}, format='json').status_code, 400)
        msg = self.client.post(url, {"message": "Can we try another set?"}, format='json')
        self.assertEqual(msg.status_code, 201)
        path = '/api/v1/userdata/comments/' + str(msg.data['id']) + '/'
        self.assertEqual(self.client.get(url).data, [])
        self.assertEqual(self.client.patch(path).status_code, 401)
        self.assertEqual(self.client.delete(path, {'receipt': 'wrong'}, format='json').status_code, 404)
        teacher = User.objects.create_user(username='reviewer', email='teacher@example.org', is_staff=True)
        self.client.force_authenticate(teacher)
        self.assertEqual(self.client.patch(path).status_code, 200)
        self.client.force_authenticate(None)
        public = self.client.get(url).data
        self.assertEqual(len(public), 1)
        self.assertEqual(set(public[0]), {'id', 'created_at', 'message', 'approved'})
        self.assertEqual(self.client.delete(path, {'receipt': msg.data['receipt']}, format='json').status_code, 204)
