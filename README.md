# Smart Closet AI

Production foundation for a wardrobe intelligence and packing intelligence platform built with Next.js App Router, TypeScript, Tailwind, Prisma, Auth.js, and TanStack Query.

## Quick start

1. Copy `.env.example` to `.env`
2. Start PostgreSQL:
   `npm run db:up`
3. Install dependencies with `npm install`
4. Generate the Prisma client with `npm run prisma:generate`
5. Apply the local schema:
   `npx prisma db push`
6. Run the app with `npm run dev`
7. Use the demo credentials from `.env` on the landing page to exercise the auth foundation

If you skip `.env`, the app falls back to a local default PostgreSQL URL:
`postgresql://postgres:postgres@localhost:5432/smart_closet_ai?schema=public`

## Local database

The repo includes a local PostgreSQL setup via Docker Compose.

- `npm run db:up` starts PostgreSQL on `localhost:5432`
- `npm run db:logs` tails the PostgreSQL logs
- `npm run db:down` stops the local database

Default local credentials:

- database: `smart_closet_ai`
- user: `postgres`
- password: `postgres`

## Scripts

- `npm run dev` starts the Next.js dev server
- `npm run build` creates a production build
- `npm run lint` runs ESLint
- `npm run format` runs Prettier
- `npm run test` runs Vitest
- `npm run test:e2e` runs Playwright
- `npm run prisma:migrate` creates and applies a local Prisma migration
