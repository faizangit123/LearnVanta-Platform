from django.core.management.base import BaseCommand
from django.db import transaction
from django.db.utils import ProgrammingError
from content.models import Class, Subject, Chapter, Video, SeedLock


class Command(BaseCommand):
    help = "Seed LearnVanta initial data (safe for Render & Docker)"

    def handle(self, *args, **kwargs):

        # -------------------------------------------------
        # PREVENT MULTIPLE EXECUTION
        # -------------------------------------------------
        try:
            if SeedLock.objects.filter(key="learnvanta_seed_v1").exists():
                self.stdout.write("Seed already executed, skipping seeding.")
                self._print_summary()
                return
        except ProgrammingError:
            self.stdout.write("SeedLock table not ready yet, skipping seeding.")
            return

        with transaction.atomic():

            self.stdout.write("Seeding LearnVanta data...")

            if any(model.objects.exists() for model in (Class, Subject, Chapter, Video)):
                self.stdout.write("Catalog already contains data. Leaving it untouched.")
                return
            _, created = SeedLock.objects.get_or_create(key="learnvanta_seed_v1")
            if not created:
                return

            # -------------------------------------------------
            # CLASSES
            # -------------------------------------------------
            class_11 = Class.objects.create(
                id="class-11",
                name="Class 11",
                description="CBSE Class 11",
                icon="book",
                order=1,
            )
            class_12 = Class.objects.create(
                id="class-12",
                name="Class 12",
                description="CBSE Class 12",
                icon="book",
                order=2,
            )

            # -------------------------------------------------
            # SUBJECTS
            # -------------------------------------------------
            physics_11 = Subject.objects.create(
                id="physics-11",
                class_ref=class_11,
                name="Physics",
                description="Physics for Class 11",
                icon="atom",
                color="blue",
                order=1,
            )
            chemistry_11 = Subject.objects.create(
                id="chemistry-11",
                class_ref=class_11,
                name="Chemistry",
                description="Chemistry for Class 11",
                icon="flask",
                color="green",
                order=2,
            )
            math_11 = Subject.objects.create(
                id="math-11",
                class_ref=class_11,
                name="Mathematics",
                description="Mathematics for Class 11",
                icon="calculator",
                color="purple",
                order=3,
            )
            physics_12 = Subject.objects.create(
                id="physics-12",
                class_ref=class_12,
                name="Physics",
                description="Physics for Class 12",
                icon="atom",
                color="blue",
                order=1,
            )
            chemistry_12 = Subject.objects.create(
                id="chemistry-12",
                class_ref=class_12,
                name="Chemistry",
                description="Chemistry for Class 12",
                icon="flask",
                color="green",
                order=2,
            )
            math_12 = Subject.objects.create(
                id="math-12",
                class_ref=class_12,
                name="Mathematics",
                description="Mathematics for Class 12",
                icon="calculator",
                color="purple",
                order=3,
            )

            # -------------------------------------------------
            # CHAPTERS
            # -------------------------------------------------
            ch_chem11_atom = Chapter.objects.create(
                id="ch-chem11-structure-atom",
                subject=chemistry_11,
                name="Structure of Atom",
                order=1,
            )
            ch_chem11_periodic = Chapter.objects.create(
                id="ch-chem11-periodic-table",
                subject=chemistry_11,
                name="Classification of Elements",
                order=2,
            )
            ch_phy11_1 = Chapter.objects.create(
                id="ch-phy11-physical-world",
                subject=physics_11,
                name="Physical World & Measurement",
                order=1,
            )
            ch_phy11_2 = Chapter.objects.create(
                id="ch-phy11-laws-motion",
                subject=physics_11,
                name="Laws of Motion",
                order=2,
            )
            ch_phy11_3 = Chapter.objects.create(
                id="ch-phy11-work-energy",
                subject=physics_11,
                name="Work, Energy and Power",
                order=3,
            )
            ch_math11_1 = Chapter.objects.create(
                id="ch-math11-sets",
                subject=math_11,
                name="Sets",
                order=1,
            )
            ch_math11_2 = Chapter.objects.create(
                id="ch-math11-functions",
                subject=math_11,
                name="Relations and Functions",
                order=2,
            )
            ch_phy12_1 = Chapter.objects.create(
                id="ch-phy12-electrostatics",
                subject=physics_12,
                name="Electric Charges and Fields",
                order=1,
            )
            ch_phy12_2 = Chapter.objects.create(
                id="ch-phy12-current",
                subject=physics_12,
                name="Current Electricity",
                order=2,
            )
            ch_chem12_1 = Chapter.objects.create(
                id="ch-chem12-solid-state",
                subject=chemistry_12,
                name="Solid State",
                order=1,
            )
            ch_math12_1 = Chapter.objects.create(
                id="ch-math12-integrals",
                subject=math_12,
                name="Integrals",
                order=1,
            )

            # -------------------------------------------------
            # VIDEOS
            # Lesson key, chapter, title, YouTube ID, duration, trending
            videos = [
                ("vid-math12-1", ch_math12_1, "Basic integration problems", "zOxaUlRkFG0", "14:12", True),
                ("vid-math11-1", ch_math11_1, "Introduction to sets", "WbWlUUkjJVQ", "02:00:15", False),
                ("vid-math11-2", ch_math11_1, "Sets and Venn diagrams", "WHfef-NghN8", "19:52", False),
                ("vid-math11-3", ch_math11_2, "Relations, functions and Cartesian products", "DAEVTXfRWDA", "01:59:36", False),
                ("vid-phy12-1", ch_phy12_1, "Introduction to electric fields", "D2Lh7Dlqn1o", "12:05", True),
                ("vid-phy12-2", ch_phy12_1, "Coulomb's law", "MsINeZMeTMQ", "12:57", False),
                ("vid-phy12-3", ch_phy12_2, "How electricity works", "3KePcASD0NQ", "18:35", False),
                ("vid-chem12-1", ch_chem12_1, "Types of solids and crystal lattices", "7OwAVtHclko", "01:34:05", False),
                ("vid-phy11-1", ch_phy11_1, "Physical quantities and measurement techniques", "sAbCGNpXAuc", "25:13", True),
                ("vid-phy11-2", ch_phy11_1, "Units and measurements", "YBMRrerCEqE", "46:22", False),
                ("vid-phy11-3", ch_phy11_2, "Newton's laws of motion", "-On0lkmFEBI", "02:51", True),
                ("vid-phy11-4", ch_phy11_2, "A demonstration of friction", "m9aJImtsEpM", "02:14", False),
                ("vid-phy11-5", ch_phy11_3, "The work–energy theorem", "el3j0cEVg7A", "07:33", False),
                ("vid-chem11-atom-1", ch_chem11_atom, "The structure of an atom", "Ml1bk9wDXVo", "30:31", True),
                ("vid-chem11-atom-2", ch_chem11_atom, "Atomic models from Dalton to Bohr", "-4Us5PTb4J8", "06:31", False),
                ("vid-chem11-periodic-1", ch_chem11_periodic, "The periodic table", "CtTmUlp3bBo", "12:12", False),
            ]

            for vid_id, chapter, title, yt_id, duration, trending in videos:
                Video.objects.create(
                    id=vid_id,
                    chapter=chapter,
                    title=title,
                    description=title,
                    video_type="youtube",
                    youtube_id=yt_id,
                    youtube_url="https://www.youtube.com/watch?v=" + yt_id,
                    thumbnail=f"https://i.ytimg.com/vi/{yt_id}/hqdefault.jpg",
                    duration=duration,
                    is_trending=trending,
                    is_active=True,
                )

            self.stdout.write(self.style.SUCCESS("LearnVanta seed data created successfully"))
            self._print_summary()

    def _print_summary(self):
        self.stdout.write(f"  Classes:  {Class.objects.count()}")
        self.stdout.write(f"  Subjects: {Subject.objects.count()}")
        self.stdout.write(f"  Chapters: {Chapter.objects.count()}")
        self.stdout.write(f"  Videos:   {Video.objects.count()}")
