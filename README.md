# LearnVanta

A single-teacher maths classroom for Class 10, Class 11, Class 12 and college. Explore a live parametric surface, browse chapters and jump from a timestamped note straight back into a lesson.

**[Open LearnVanta](https://learn-vanta-platform.vercel.app/)** · [Backend guide](Django-backend/README.md) · [API testing guide](Django-backend/API_TESTING_GUIDE.md)

![LearnVanta home on desktop](docs/previews/desktop.png)

## What you can do

- **Explore** chapters on the interactive topic map. Change class, rotate with a drag or the arrow keys, or use the text list below it.
- **Practise** with nine original questions and worked explanations across the four levels.
- **Study** with embedded YouTube lessons, search and filters for level, runtime and progress.
- **Organize** favorites, playlists and notes by video or chapter.
- **Resume** a lesson from your watch history and track progress.
- **Manage** the curriculum, resources and user activity through the admin tools.

<details>
<summary>Phone and tablet layouts</summary>

<img src="docs/previews/phone.png" alt="LearnVanta phone layout" width="30%" />
<img src="docs/previews/tablet-dark.png" alt="LearnVanta tablet layout in dark mode" width="62%" />

<img src="docs/previews/sign-in.png" alt="LearnVanta sign-in screen" width="94%" />

</details>

## Project structure

| Directory | What lives here |
| --- | --- |
| [LearnVanta-Frontend](LearnVanta-Frontend/) | React, Vite, React Router and responsive CSS |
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

The starter catalog contains 12 public demo videos in nine maths chapters. The sample videos come from their original channels. Replace these examples with the teacher’s YouTube lessons through the teacher dashboard. The backend seed source is [maths.json](Django-backend/content/maths.json). Keep the public [offline catalog](LearnVanta-Frontend/src/config/starter.json) in sync when changing demos. No videos are bundled or rehosted. The seed command skips populated catalogs. Migration 0002 replaces known broken starter links only where the original lesson metadata matches.

The client accepts a server origin or an address ending in `/api/v1`. The public catalogue paints from the bundled maths lessons while Django warms up, then reconciles with live data. On a network error, a notice identifies the starter catalogue. Guest playback positions (up to 150), history, bookmarks and playlists stay in this browser and are separate from account data. Signed-in progress is independent of history. Notes and progress reports require login. Anonymous comments are held for teacher review. The author can remove them from the original browser using a local deletion key.

Visit /practice for the four question sets, worked feedback and interactive graph tools. /classes leads to the levels and their lessons.

For production use a persistent database, a stable private `SECRET_KEY`, `DEBUG=False`, a verified sender in `DEFAULT_FROM_EMAIL` and a configured `SENDGRID_API_KEY` or an alternative Django email backend. Set `FRONTEND_URL` to the deployed site and configure additional trusted origins through `CORS_ALLOWED_ORIGINS` if needed. Configure persistent storage and a media server for uploaded files. Run migrations before starting the app and check `/api/health/`.

The [Render configuration](render.yaml) expects DATABASE_URL as a private environment variable. Production uses Neon PostgreSQL on the Free plan, which has usage limits. Keep the service on its current database when changing deployment settings. The retired Render demo database is no longer the source of truth. The one-time migration utility is not part of service startup. Keep all credentials out of Git. Verify SendGrid delivery before inviting real students.

## Browser checks

The suite checks widths of 320, 375, 768, 1180 and 1366 pixels, including a tablet in dark mode. Use a separate development database. The browser suite creates disposable learners and tests sign-up, login, logout, guest and account resume, library navigation, notes, favorites, history, playlists, profile changes and the read-only catalog. The tests block external media requests and check the YouTube iframe URL. They do not test streaming or external email delivery.

1. In the backend folder, configure `DEBUG=True`, `ALLOWED_HOSTS=127.0.0.1,localhost` and `CORS_ALLOWED_ORIGINS=http://127.0.0.1:5181`. Migrate and seed the test database.
2. Start `python manage.py runserver 127.0.0.1:8014`.
3. In the frontend folder, run `npm ci`, `npx playwright install chromium` and `npm run test:e2e`. Set `LEARN_BROWSER=msedge` to use an installed copy of Microsoft Edge.

## Checks and troubleshooting

- From the backend directory, run `python manage.py check` and `python manage.py test`.
- If a database table is missing, inspect `python manage.py showmigrations` and apply pending migrations with `python manage.py migrate`.
- From the frontend directory, run `npm run build` to check the production bundle.

The 3D topic map is drawn from a parametric surface using custom WebGL 2 shaders, with a Canvas fallback. Its peaks are navigation points, not indicators of chapter difficulty. The renderer pauses offscreen and starts paused for reduced motion. The lesson covers use original SVG diagrams keyed to the demo video IDs. Replacing a demo with another YouTube ID uses the new lesson's thumbnail.

The interface uses self-hosted [DM Sans](LearnVanta-Frontend/public/dm-sans-LICENSE.txt) and [Newsreader](LearnVanta-Frontend/public/newsreader-LICENSE.txt) under the SIL Open Font License.

The frontend bundles [third-party notices](LearnVanta-Frontend/public/third-party.txt) for dependencies including React and Lucide.

Lessons use embedded YouTube videos. The videos remain the work of their respective creators.
