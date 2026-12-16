#!/bin/sh
set -eu
python manage.py migrate --noinput
python manage.py seed_data
python manage.py create_admin
python manage.py collectstatic --noinput
exec gunicorn edustream_backend.wsgi:application --bind "0.0.0.0:${PORT:-8000}" --workers 2 --timeout 120
