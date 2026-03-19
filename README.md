# Smart Closet AI

Production foundation for a wardrobe intelligence and packing intelligence platform built with Next.js App Router, TypeScript, Tailwind, Prisma, Auth.js, and TanStack Query.

## Quick start

1. Copy `.env.example` to `.env`
2. Install dependencies with `npm install`
3. Generate the Prisma client with `npm run prisma:generate`
4. Run the app with `npm run dev`
5. Use the demo credentials from `.env` on the landing page to exercise the auth foundation

## Scripts

- `npm run dev` starts the Next.js dev server
- `npm run build` creates a production build
- `npm run lint` runs ESLint
- `npm run format` runs Prettier
- `npm run test` runs Vitest
- `npm run test:e2e` runs Playwright
- `npm run prisma:migrate` creates and applies a local Prisma migration
