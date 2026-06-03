# Vox Amoris MIS

Management Information System for the Vox Amoris Catholic Choir.

## Prerequisites

- Node.js ≥ 20
- pnpm ≥ 9
- PostgreSQL ≥ 15 (or Docker)

## Quick Start

```bash
# 1. Install dependencies
pnpm install

# 2. Environment setup
cp .env.example .env

# 2b. Start Postgres
# Option A (recommended): Docker Desktop + compose
# - Ensure Docker Desktop is running
# - Then:
pnpm docker:up
#
# Option B: Local Postgres
# - Create database vox_amoris
# - Set DATABASE_URL in .env accordingly

# 4. Database setup
pnpm db:migrate
pnpm db:seed

# 5. Start development
pnpm dev
```

## Production deploy (web)

After `git pull`, always rebuild the frontend before restarting PM2:

```bash
cd /var/www/projects/apps/vox_mis
pnpm build
pm2 restart vox-mis-api vox-mis-web
```

If users see `ChunkLoadError` or `400` on `/_next/static/chunks/...`, the browser is loading an old build. They should hard-refresh (Ctrl+Shift+R) once; the app also auto-reloads once when this happens.

**Nginx:** ensure `/_next/static/` is proxied to the Next.js port (1006) without blocking URLs that contain parentheses, e.g. chunks under `app/(dashboard)/`.

## URLs

- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:5000`
- API Docs: `http://localhost:5000/api-docs`

## Email (SMTP)

Password reset and user invites send email via Nodemailer when these variables are set:

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-address@gmail.com
SMTP_PASS=your-gmail-app-password
EMAIL_FROM="Vox Amoris <your-address@gmail.com>"
```

For Gmail, use an [App Password](https://support.google.com/accounts/answer/185833) (not your normal login password). Until SMTP is configured, reset links are only logged in development and invites return the temporary password in the API response.

## Session behavior

- While you use the app, the access token is renewed automatically in the background (no logout every 15 minutes).
- Without **Keep me signed in**: session ends after **1 day of inactivity**, or when you close the browser.
- With **Keep me signed in**: session can last up to **30 days** (still extended on each visit).

Production `.env` should include:

```env
JWT_REFRESH_EXPIRES_IN=1d
JWT_REFRESH_REMEMBER_EXPIRES_IN=30d
```

## Default Login Credentials

- SUPER_ADMIN: `admin@voxamoris.rw` / `Admin@123!`
- CHOIR_PRESIDENT: `president@voxamoris.rw` / `President@123!`
- TREASURER: `treasurer@voxamoris.rw` / `Treasurer@123!`
- SECRETARY: `secretary@voxamoris.rw` / `Secretary@123!`
- CHOIR_TRAINER: `trainer@voxamoris.rw` / `Trainer@123!`

