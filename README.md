# LearnVanta

A video study workspace for Class 8–12 and college learners. Find a lesson by class, subject and chapter, write a note while watching, then return to your last playback position.

**[Open LearnVanta](https://learn-vanta-platform.vercel.app/)** · [Backend guide](Django-backend/README.md) · [API testing guide](Django-backend/API_TESTING_GUIDE.md)

![LearnVanta interface, view 1](https://github.com/user-attachments/assets/dc23cc51-f24a-4799-bdf0-c3188c302130)

## What you can do

- **Study** with embedded YouTube lessons, search and subject filters.
- **Organize** favorites, playlists and notes by video or chapter.
- **Resume** a lesson from your watch history and track progress.
- **Manage** the curriculum, resources and user activity through the admin tools.

<details>
<summary>Another view of LearnVanta</summary>

![LearnVanta interface, view 2](https://github.com/user-attachments/assets/bd7484ec-0232-4016-96ff-f92a348c24e1)

</details>

## Project structure

| Directory | What lives here |
| --- | --- |
| [LearnVanta-Frontend](LearnVanta-Frontend/) | React, Vite, React Router and Tailwind CSS |
| [Django-backend](Django-backend/) | Django REST Framework, PostgreSQL, authentication, content, learner data and activities |
| [Workflows](.github/workflows/) | GitHub Actions configuration |

## Run locally

Use Git, Python with venv, PostgreSQL and Node.js with npm. Start PostgreSQL and create a development database and user before running migrations.

```sh
git clone https://github.com/faizangit123/LearnVanta-Platform.git
cd LearnVanta-Platform/Django-backend
python -m venv .venv
```

Activate the environment with `.\.venv\Scripts\Activate.ps1` in PowerShell or `source .venv/bin/activate` on macOS and Linux.

### Django API

Copy [the backend example](Django-backend/.env.example) to `Django-backend/.env`. Generate a local `SECRET_KEY`, set `ALLOWED_HOSTS` to include localhost and set `DATABASE_URL` to your local PostgreSQL connection. Set `FRONTEND_URL` to the origin printed by Vite. Keep backend secrets out of the frontend.

```sh
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py seed_data
python manage.py runserver
```

The development server listens on port 8000. For admin access, run `python manage.py createsuperuser` in the activated environment, then sign in at [Django admin](http://localhost:8000/admin/).

### React client

In a second terminal, start at the repository root. Create `LearnVanta-Frontend/.env.local` with these settings for the local Django server.

```dotenv
VITE_API_BASE_URL=http://localhost:8000
```

```sh
cd LearnVanta-Frontend
npm ci
npm run dev
```

Open the URL Vite prints. Restart the client after changing its environment variables.

### Docker option for the backend

The [development Compose file](Django-backend/docker-compose.yml) starts PostgreSQL, Django and Nginx. In the backend environment, set `POSTGRES_DB`, `POSTGRES_USER` and `POSTGRES_PASSWORD` and use the same values in `DATABASE_URL` with host `db`. Run `docker compose up --build` from `Django-backend` instead of starting Django manually. Nginx exposes port 80, so set the client API base URL to `http://localhost`.

## Catalog, accounts and media

The starter catalog contains 16 public YouTube embeds in 11 chapters. The links point to the original publishers. No videos are bundled or rehosted. The seed command skips populated catalogs. Migration 0002 replaces known broken starter links only where the original lesson metadata matches.

The client accepts a server origin or an address ending in `/api/v1`. When public catalog requests time out or the API is unavailable, the site identifies the read-only starter catalog and offers a retry. Personal data and writes always use Django. The starter catalog does not include user data.

For production use a persistent database, a stable private `SECRET_KEY`, `DEBUG=False`, a verified sender in `DEFAULT_FROM_EMAIL` and a configured `SENDGRID_API_KEY` or an alternative Django email backend. Set `FRONTEND_URL` to the deployed site and configure additional trusted origins through `CORS_ALLOWED_ORIGINS` if needed. Configure persistent storage and a media server for uploaded files. Run migrations before starting the app and check `/api/health/`.

## Browser checks

Use a separate development database. The browser suite creates disposable learners and tests sign-up, library navigation, notes, favorites, history, playlists, profile changes and the read-only catalog. The tests block external media requests and check the YouTube iframe URL. They do not test streaming or external email delivery.

1. In the backend folder, configure `DEBUG=True`, `ALLOWED_HOSTS=127.0.0.1,localhost` and `CORS_ALLOWED_ORIGINS=http://127.0.0.1:5181`. Migrate and seed the test database.
2. Start `python manage.py runserver 127.0.0.1:8013`.
3. In the frontend folder, run `npm ci`, `npx playwright install chromium` and `npm run test:e2e`. Set `LEARN_BROWSER=msedge` to use an installed copy of Microsoft Edge.

## Checks and troubleshooting

- From the backend directory, run `python manage.py check` and `python manage.py test`.
- If a database table is missing, inspect `python manage.py showmigrations` and apply pending migrations with `python manage.py migrate`.
- From the frontend directory, run `npm run build` to check the production bundle.

Lessons use embedded YouTube videos. The videos remain the work of their respective creators.
