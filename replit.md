# Workspace

## Overview

Full-stack "8 Dimensions of Wellness" web app for Maryville University's college campus wellness program. pnpm workspace monorepo with TypeScript, React frontend, and Express API backend with PostgreSQL.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec at `lib/api-spec/openapi.yaml`)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React 19 + Vite + TailwindCSS + shadcn/ui + Recharts
- **Auth**: JWT (jsonwebtoken) + bcryptjs, stored in localStorage

## Packages

- `artifacts/api-server` — Express REST API server with JWT auth, all routes, DB queries
- `artifacts/wellness-app` — React + Vite frontend with all 9 pages
- `lib/api-spec` — OpenAPI spec (source of truth)
- `lib/api-client-react` — Generated React Query hooks (from spec)
- `lib/api-zod` — Generated Zod schemas (from spec)
- `lib/db` — Drizzle ORM schema + DB connection

## Pages (wellness-app)

- `/` → Feed (stories, posts, reactions)
- `/journal` → Journal (CRUD entries, filter/search)
- `/academic` → Academic wellness (score logging, line chart)
- `/community` → Community posts (sort by latest/vibes, dimension filter)
- `/rewards` → Points, level, badges, leaderboard
- `/room` → Personal wellness room (SVG wheel, dimension cards)
- `/events` → Campus events (RSVP toggle)
- `/insights` → Analytics (radar chart, line chart, streak)
- `/profile` → User profile + edit + logout
- `/login` → Animated login/register with spinning wellness wheel

## API Routes (api-server)

- `POST /api/auth/register` + `POST /api/auth/login`
- `GET/PUT /api/user/profile`
- `GET/POST /api/feed/posts`, `POST /api/feed/posts/:id/react`, `GET /api/feed/stories`
- `GET/POST /api/journal`, `GET/PUT/DELETE /api/journal/:id`
- `GET/POST /api/scores`, `GET /api/scores/current`
- `GET /api/insights`, `GET /api/insights/streak`
- `GET/POST /api/events`, `POST /api/events/:id/rsvp`
- `GET /api/rewards`, `GET /api/rewards/leaderboard`
- `GET/POST /api/community/posts`, `POST /api/community/posts/:id/react`

## Brand

- Primary color: Maryville Red (#C8102E, HSL: 350 85% 42%)
- 8 dimension colors: Physical=#4CAF50, Emotional=#FFC107, Social=#E91E63, Intellectual=#2196F3, Spiritual=#9C27B0, Environmental=#009688, Financial=#FF5722, Occupational=#3F51B5
- Font: Inter

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## Demo Account

- Email: `demo@maryville.edu`
- Password: `password123`

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
