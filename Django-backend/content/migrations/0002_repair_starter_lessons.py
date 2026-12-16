"""Replace only original unavailable seed links. Preserve primary keys and edited lessons."""
from django.db import migrations


LESSONS = [
    ("vid-math12-1", "TuNRdxMRJaQ", "Integration - Introduction | Class 12 Maths | PW", "zOxaUlRkFG0", "Basic integration problems", "14:12"),
    ("vid-math11-2", "ErSbmEjzOKE", "Types of Sets and Venn Diagrams | Class 11 Maths", "WHfef-NghN8", "Sets and Venn diagrams", "19:52"),
    ("vid-math11-3", "wlnmIo56-zI", "Relations and Functions - L1 | Class 11 Maths | PW", "DAEVTXfRWDA", "Relations, functions and Cartesian products", "01:59:36"),
    ("vid-phy12-1", "0YCJ4AxCS7Q", "Electric Charges and Fields - L1 | Class 12 Physics | PW", "D2Lh7Dlqn1o", "Introduction to electric fields", "12:05"),
    ("vid-phy12-2", "b5IWpFbKHiw", "Coulomb's Law | Class 12 Physics | PW", "MsINeZMeTMQ", "Coulomb's law", "12:57"),
    ("vid-phy12-3", "HtG8F2MNRFA", "Current Electricity - L1 | Class 12 Physics | PW", "3KePcASD0NQ", "How electricity works", "18:35"),
    ("vid-chem12-1", "jj8j4u9_OY4", "Solid State - Introduction | Class 12 Chemistry | PW", "7OwAVtHclko", "Types of solids and crystal lattices", "01:34:05"),
    ("vid-phy11-1", "rg7IBLBMKoc", "Physical World - Introduction | Class 11 Physics | PW", "sAbCGNpXAuc", "Physical quantities and measurement techniques", "25:13"),
    ("vid-phy11-2", "fNaCGDrDEV8", "Units and Dimensions | Class 11 Physics | PW", "YBMRrerCEqE", "Units and measurements", "46:22"),
    ("vid-phy11-3", "CQYgIBOlBT0", "Newton's Laws of Motion - L1 | Class 11 Physics | PW", "-On0lkmFEBI", "Newton's laws of motion", "02:51"),
    ("vid-phy11-4", "JiHB5TB8pTQ", "Friction - Laws of Motion | Class 11 Physics | PW", "m9aJImtsEpM", "A demonstration of friction", "02:14"),
    ("vid-phy11-5", "r5E0tCTDQAQ", "Work Energy Theorem | Class 11 Physics | PW", "el3j0cEVg7A", "The work–energy theorem", "07:33"),
    ("vid-math11-1", "yCEDFNTuEWE", "Sets - Introduction | Class 11 Maths | PW", "WbWlUUkjJVQ", "Introduction to sets", "02:00:15"),
    ("vid-chem11-atom-1", "bNFSQONtDDU", "Structure of Atom - Introduction | Class 11 Chemistry | PW", "Ml1bk9wDXVo", "The structure of an atom", "30:31"),
    ("vid-chem11-atom-2", "ApvSCgNjMEw", "Bohr Model of Atom | Class 11 Chemistry", "-4Us5PTb4J8", "Atomic models from Dalton to Bohr", "06:31"),
    ("vid-chem11-periodic-1", "3R3bJ7dpTog", "Periodic Classification of Elements | Class 11 Chemistry | PW", "CtTmUlp3bBo", "The periodic table", "12:12"),
]


def repair(apps, schema_editor):
    videos = apps.get_model("content", "Video").objects.using(schema_editor.connection.alias)
    for key, old_id, old_title, new_id, title, duration in LESSONS:
        videos.filter(
            pk=key, video_type="youtube", youtube_id=old_id,
            youtube_url="https://www.youtube.com/watch?v=" + old_id,
            title=old_title, description=old_title,
            thumbnail="https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=800&q=80",
        ).update(
            title=title, description=title, duration=duration,
            youtube_id=new_id, youtube_url="https://www.youtube.com/watch?v=" + new_id,
            thumbnail=f"https://i.ytimg.com/vi/{new_id}/hqdefault.jpg",
        )


class Migration(migrations.Migration):
    dependencies = [("content", "0001_initial")]
    operations = [migrations.RunPython(repair, migrations.RunPython.noop)]
