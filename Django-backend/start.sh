#!/bin/sh
set -eu
if [ -n "${LEARNVANTA_IMPORT_URL:-}" ]; then
  python transfer.py
  export DATABASE_URL="$LEARNVANTA_IMPORT_URL"
  unset LEARNVANTA_IMPORT_URL
fi
python manage.py migrate --noinput
python manage.py seed_data
python manage.py create_admin
python manage.py collectstatic --noinput
exec gunicorn edustream_backend.wsgi:application --bind "0.0.0.0:${PORT:-8000}" --workers 2 --timeout 120
