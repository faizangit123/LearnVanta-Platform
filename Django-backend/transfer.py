"""One-time, opt-in PostgreSQL transfer between the private Render service and Neon."""
import io
import os
import subprocess
import sys
from urllib.parse import urlparse

import psycopg2
from psycopg2 import sql


def count_migration_table(cursor):
    cursor.execute("SELECT to_regclass('public.django_migrations')")
    return cursor.fetchone()[0] is not None


def tables(cursor):
    cursor.execute("SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename")
    return [name for name, in cursor.fetchall() if name != "django_migrations"]


def count(cursor, name):
    cursor.execute(sql.SQL("SELECT count(*) FROM {}").format(sql.Identifier(name)))
    return cursor.fetchone()[0]


def copy_all(source, target):
    names = tables(source)
    if not names or names != tables(target):
        raise ValueError("schemas differ")
    for cursor in (source, target):
        cursor.execute("SELECT app, name FROM django_migrations ORDER BY app,name")
        if cursor is source:
            migrations = cursor.fetchall()
        elif migrations != cursor.fetchall():
            raise ValueError("migration mismatch")
    bootstrap = {"auth_permission", "django_content_type", "django_site"}
    if any(count(target, name) for name in names if name not in bootstrap):
        raise ValueError("destination must have no user data")
    target.execute("SET CONSTRAINTS ALL DEFERRED")
    # Only Django-generated bootstrap rows in a new database may be replaced.
    for name in bootstrap.intersection(names):
        target.execute(sql.SQL("DELETE FROM {}").format(sql.Identifier(name)))
    total = 0
    for name in names:
        source.execute("SELECT column_name FROM information_schema.columns "
                       "WHERE table_schema = 'public' AND table_name = %s ORDER BY ordinal_position", (name,))
        cols = [row[0] for row in source.fetchall()]
        table = sql.Identifier(name)
        fields = sql.SQL(", ").join(map(sql.Identifier, cols))
        stmt = sql.SQL("COPY {} ({}) ").format(table, fields)
        data = io.BytesIO()
        source.copy_expert(stmt + sql.SQL("TO STDOUT (FORMAT binary)"), data)
        data.seek(0)
        target.copy_expert(stmt + sql.SQL("FROM STDIN (FORMAT binary)"), data)
        rows = count(source, name)
        if rows != count(target, name):
            raise ValueError("row count mismatch")
        if rows:
            # Compare every row in the two databases, without logging its contents.
            checks = []
            for cur in (source, target):
                cur.execute(sql.SQL("SELECT md5(row_to_json(r)::text) FROM {} r ORDER BY 1").format(table))
                checks.append(cur.fetchall())
            if checks[0] != checks[1]:
                raise ValueError("data verification failed")
        total += rows
        for col in cols:
            target.execute("SELECT pg_get_serial_sequence(%s, %s)", (name, col))
            sequence = target.fetchone()[0]
            if sequence:
                target.execute(sql.SQL("SELECT setval(%s, coalesce(max({}), 1), count(*)>0) FROM {}")
                               .format(sql.Identifier(col), table), (sequence,))
    target.execute("SET CONSTRAINTS ALL IMMEDIATE")
    return len(names), total


def transfer():
    origin = os.environ["DATABASE_URL"]
    destination = os.environ["LEARNVANTA_IMPORT_URL"]
    if not urlparse(destination).hostname.endswith(".neon.tech") or origin == destination:
        raise ValueError("unexpected target")
    with psycopg2.connect(destination, sslmode="require", connect_timeout=12) as dst:
        with dst.cursor() as cur:
            if tables(cur) or count_migration_table(cur):
                raise ValueError("expected an empty Neon database")
    subprocess.run([sys.executable, "manage.py", "migrate", "--noinput"],
                   env=dict(os.environ, DATABASE_URL=destination), check=True,
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    with psycopg2.connect(origin, connect_timeout=10) as src, psycopg2.connect(
            destination, sslmode="require", connect_timeout=12) as dst:
        src.set_session(readonly=True, isolation_level="REPEATABLE READ")
        with src.cursor() as source, dst.cursor() as target:
            for cursor in (source, target):
                cursor.execute("SET TIME ZONE 'UTC'")
            result = copy_all(source, target)
    print("Transfer verified and committed: %d tables, %d rows." % result, flush=True)


if __name__ == "__main__":
    try:
        transfer()
    except Exception as exc:
        print("Transfer aborted:", type(exc).__name__, flush=True)
        sys.exit(1)
