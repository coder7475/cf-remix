# Proposal

## Why

Sentry was partially scaffolded in `cf-remix` for Remix on Node, leaving Cloudflare Pages server-side error tracking uninitialized (`instrumentation.server.mjs` is never executed by `functions/[[path]].ts`), client/server Sentry DSN and environment configuration hardcoded instead of environment-aware, and a leftover `/sentry-example-page` test route with a broken `/api/sentry-example-api` fetch. Properly integrating Sentry across both the Cloudflare Pages worker runtime and the React client ensures production and preview application errors are captured end-to-end with accurate environment tagging and PII-safe defaults.

## What Changes

- Initialize Sentry for Cloudflare Pages in `functions/[[path]].ts` (using `@sentry/cloudflare`'s `sentryPagesPlugin` or Cloudflare Pages middleware + `@sentry/remix/cloudflare`'s `instrumentBuild` / `sentryHandleError`) so unhandled worker errors, Remix loader/action errors, and SSR errors are captured in Cloudflare Workers/Pages.
- Remove the unused Node-only `instrumentation.server.mjs` file.
- Make Sentry DSN, `environment`, and sampling configuration environment-aware via `app/libs/env.server.ts` / `wrangler.jsonc` / `window.ENV` (so `development`, `preview`, and `production` events are tagged accurately and local dev can disable or isolate telemetry).
- Ensure `app/entry.client.tsx`, `app/entry.server.tsx`, and `app/root.tsx` use consistent, Cloudflare-compatible Sentry APIs (`withSentry`, `captureRemixErrorBoundaryError`, `sentryHandleError`) without exposing `.map` files publicly in `build/client` if `sentryVitePlugin` uploads and deletes them or if sourcemaps are hidden.
- Remove the scaffolded `app/routes/sentry-example-page.tsx` debug route (or gate it to non-production) so no dead `/api/sentry-example-api` test page ships in production.

## Capabilities

### New Capabilities

- `error-tracking`: End-to-end client and Cloudflare Pages server error tracking, environment-aware Sentry configuration, and PII-safe error boundary and request handler reporting.

### Modified Capabilities

None.

## Non-goals

- Adding custom Sentry performance dashboards, alerting rules, or third-party integrations in the Sentry SaaS UI.
- Migrating from Remix v2 to React Router v7.
- Changing application business logic, UI layout, or existing routes unrelated to error tracking.

## Impact

- Modified files: `package.json` (if `@sentry/cloudflare` is added), `functions/[[path]].ts`, `app/entry.client.tsx`, `app/entry.server.tsx`, `app/root.tsx`, `app/libs/env.server.ts`, `vite.config.ts`, `wrangler.jsonc`, `worker-configuration.d.ts`.
- Removed files: `instrumentation.server.mjs`, `app/routes/sentry-example-page.tsx`.
- Affected workflows: `pnpm run typecheck`, `pnpm run lint`, `pnpm run build`, `pnpm run start`, `pnpm run deploy`, and `.github/workflows/ci_cd.yml`.
