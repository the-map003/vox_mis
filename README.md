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

## URLs

- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:5000`
- API Docs: `http://localhost:5000/api-docs`

## Default Login Credentials

- SUPER_ADMIN: `admin@voxamoris.rw` / `Admin@123!`
- CHOIR_PRESIDENT: `president@voxamoris.rw` / `President@123!`
- TREASURER: `treasurer@voxamoris.rw` / `Treasurer@123!`
- SECRETARY: `secretary@voxamoris.rw` / `Secretary@123!`
- CHOIR_TRAINER: `trainer@voxamoris.rw` / `Trainer@123!`

