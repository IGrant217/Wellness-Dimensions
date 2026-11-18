# 8 Dimensions of Wellness

A full-stack campus wellness app for tracking the eight dimensions of wellness. It includes a React web app, an Express API, and a PostgreSQL database with sample data.

## Requirements

- Node.js 24 or newer
- pnpm 10 or newer
- PostgreSQL 16 or newer

## Getting started

### 1. Install dependencies

From the project root:

```bash
pnpm install
```

### 2. Create a local PostgreSQL database

Start PostgreSQL, then create an empty database:

```bash
createdb wellness_app
```

If your PostgreSQL setup uses a different username, password, host, or port, use those values in the connection string below. URL-encode any special characters in the username or password.

### 3. Create the database tables

In a terminal at the project root, set the database connection string and push the schema:

```bash
export DATABASE_URL="postgresql://YOUR_USER:YOUR_PASSWORD@localhost:5432/wellness_app"
pnpm --filter @workspace/db run push
```

Keep `DATABASE_URL` set in the terminal where you run the API.

### 4. Start the API

In the same terminal:

```bash
export PORT=8080
export JWT_SECRET="$(openssl rand -hex 32)"
pnpm --filter @workspace/api-server run dev
```

The API creates sample records the first time it connects to an empty database.

### 5. Start the web app

Open a second terminal at the project root:

```bash
export PORT=5173
export BASE_PATH=/
pnpm --filter @workspace/wellness-app run dev
```

Open the local URL printed by Vite, usually <http://localhost:5173>.

The Vite development server forwards `/api` requests to `http://127.0.0.1:8080`. To use another API address, set `API_PROXY_TARGET` before starting the web app.

## Demo account

After the API has started and seeded the database, you can sign in with:

- **Email:** `demo@maryville.edu`
- **Password:** `password123`

This account is for local development only. Do not use the demo account or seeded data in a public deployment.

## Useful commands

Run the workspace type checks:

```bash
pnpm run typecheck
```

Build the API:

```bash
pnpm --filter @workspace/api-server run build
```

Build the web app (Vite requires the port and base path):

```bash
PORT=5173 BASE_PATH=/ pnpm --filter @workspace/wellness-app run build
```

## Project structure

- `artifacts/wellness-app` — React, Vite, and Tailwind web application
- `artifacts/api-server` — Express API
- `lib/db` — PostgreSQL schema and Drizzle ORM configuration
- `lib/api-spec` — OpenAPI specification
- `lib/api-client-react` — generated React API client
- `lib/api-zod` — generated API validation schemas

## Environment variables

| Variable | Used by | Description |
| --- | --- | --- |
| `DATABASE_URL` | API and database tools | PostgreSQL connection string |
| `PORT` | API and web app | Port for the process to listen on |
| `BASE_PATH` | Web app | URL base path; use `/` for local development |
| `JWT_SECRET` | API | Secret used to sign login tokens. Development generates a temporary secret if this is omitted; set a stable secret for deployments. |
| `API_PROXY_TARGET` | Web app | Optional API address for the Vite development proxy; defaults to `http://127.0.0.1:8080`. |

Do not commit real credentials or production secrets to GitHub. Supply them through your local environment or your deployment platform's secret manager.
