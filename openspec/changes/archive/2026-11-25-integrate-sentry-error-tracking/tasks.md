# Tasks

## 1. Environment & Dependency Setup

- [x] 1.1 Install `@sentry/cloudflare` (if required for `sentryPagesPlugin`) via `pnpm add @sentry/cloudflare`, configure `SENTRY_DSN` in `wrangler.jsonc` (`vars` / `env.preview.vars`) and `app/libs/env.server.ts` (`getAppEnv` / `getPublicEnv` / `window.ENV` in `app/root.tsx`), and run `pnpm run typegen && pnpm run typecheck` to verify types pass.

## 2. Cloudflare Pages Server-Side Sentry Integration

- [x] 2.1 Wire `sentryPagesPlugin` (from `@sentry/cloudflare`) into `functions/[[path]].ts` using `context.env.SENTRY_DSN` and `context.env.ENVIRONMENT` with PII-safe `dataCollection` options, remove unused `instrumentation.server.mjs`, and verify `pnpm run typecheck && pnpm run lint && pnpm run build` pass.
- [x] 2.2 Verify `app/entry.server.tsx` uses `sentryHandleError` from `@sentry/remix/cloudflare` and smoke-test `pnpm run start` (Wrangler Pages local emulator) to confirm pages render and unhandled loader errors are intercepted without worker runtime crashes.

## 3. Client-Side Sentry & Build Cleanup

- [x] 3.1 Update `app/entry.client.tsx` to initialize Sentry from `window.ENV.SENTRY_DSN` and `window.ENV.ENVIRONMENT` (skipping `init` when `SENTRY_DSN` is unset), keeping `browserTracingIntegration`, masked `replayIntegration`, and PII-safe `dataCollection`; verify `pnpm run typecheck && pnpm run lint` pass.
- [x] 3.2 Update `vite.config.ts` to use `build.sourcemap: "hidden"` (or delete `.map` files after Sentry upload) and gracefully handle missing `SENTRY_AUTH_TOKEN` in CI, remove `app/routes/sentry-example-page.tsx`, and verify `pnpm run build` produces no `.map` files in `build/client/assets/` and `/sentry-example-page` returns 404 via `pnpm run start`.

## 4. End-to-End Verification

- [x] 4.1 Run `pnpm run typecheck && pnpm run lint && pnpm run build` and verify `pnpm run start` serves `/` and `/blog` cleanly with zero console/worker errors.
