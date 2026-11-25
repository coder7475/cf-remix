# Design

## Context

See [proposal.md](./proposal.md) for motivation. Currently, `@sentry/remix@11` and `@sentry/bundler-plugins@11` are installed, `app/entry.client.tsx` and `app/root.tsx` initialize client-side Sentry with a hardcoded DSN, `app/entry.server.tsx` exports `sentryHandleError` from `@sentry/remix/cloudflare`, and `instrumentation.server.mjs` calls `Sentry.init` for Node—which is never executed on Cloudflare Pages because `functions/[[path]].ts` uses `createPagesFunctionHandler({ build })` from `@remix-run/cloudflare-pages`.

## Goals / Non-Goals

**Goals:**
- Initialize Sentry in the Cloudflare Pages worker runtime (`functions/[[path]].ts`) so server-side errors are actually captured in preview and production.
- Share environment-aware Sentry configuration (`SENTRY_DSN`, `ENVIRONMENT`) cleanly via `wrangler.jsonc`, `app/libs/env.server.ts`, and `window.ENV`.
- Upload source maps in CI/build without serving public `.map` files from `build/client`.
- Remove unused Node scaffolding (`instrumentation.server.mjs`) and the broken debug route (`app/routes/sentry-example-page.tsx`).

**Non-Goals:**
- Custom Sentry dashboards, alert rules, or Remix v2 → React Router v7 migration.

## Decisions

1. **Wire Sentry into `functions/[[path]].ts` using `@sentry/cloudflare` (`sentryPagesPlugin`) + `@sentry/remix/cloudflare`**
   - *Rationale:* Cloudflare Pages Functions do not execute Node's `--import ./instrumentation.server.mjs`. Using `@sentry/cloudflare`'s `sentryPagesPlugin` (as `onRequest = [sentryPagesPlugin(...), createPagesFunctionHandler({ build })]` or wrapping `createPagesFunctionHandler`) initializes the Cloudflare Workers Sentry SDK per-isolate/request with `context.env`, capturing unhandled worker errors, `waitUntil` flushing, and Remix `sentryHandleError` events from `app/entry.server.tsx`.
   - *Alternative considered:* Initializing `Sentry.init` inside `app/entry.server.tsx` at module scope. Rejected because Cloudflare Workers env bindings (`SENTRY_DSN`, `ENVIRONMENT`) are only available on `context.env` per request, and `sentryPagesPlugin` handles `waitUntil` event flushing automatically.

2. **Environment-aware `SENTRY_DSN` and `ENVIRONMENT` via `wrangler.jsonc` and `window.ENV`**
   - *Rationale:* `app/libs/env.server.ts` already resolves `ENVIRONMENT` (`development` | `preview` | `production`) from `context.cloudflare.env` and exposes public config via `getPublicEnv` -> `window.ENV` in `app/root.tsx`. Adding `SENTRY_DSN` (public client/server ingest key, optional in dev) to `Env` / `window.ENV` avoids hardcoding DSNs across multiple files and ensures `environment` tags match Cloudflare Pages deployments.
   - *Alternative considered:* Keeping hardcoded DSN strings in `entry.client.tsx` and `functions/[[path]].ts`. Rejected because it prevents disabling Sentry in local dev and duplicates configuration.

3. **Keep `build.sourcemap: "hidden"` (or delete `.map` files after upload) in `vite.config.ts`**
   - *Rationale:* `build.sourcemap: true` emits `//# sourceMappingURL=...` comments and leaves `.map` files in `build/client/assets/`, which Vite warns about during build. Using `build.sourcemap: "hidden"` (or `sourcemaps.filesToDeleteAfterUpload` in `sentryVitePlugin`) lets `sentryVitePlugin` upload source maps to Sentry when `SENTRY_AUTH_TOKEN` is set while keeping `build/client` free of public `.map` files.

4. **Remove `instrumentation.server.mjs` and `app/routes/sentry-example-page.tsx`**
   - *Rationale:* `instrumentation.server.mjs` is dead code on Cloudflare Pages, and `sentry-example-page.tsx` calls a non-existent `/api/sentry-example-api` endpoint.

## Risks / Trade-offs

- **Risk:** `@sentry/cloudflare` + `@sentry/remix/cloudflare` bundle size or `node:*` compatibility in `workerd` (`compatibility_date: 2025-02-14` without `nodejs_compat`). → **Mitigation:** Verify with `pnpm run build` and `pnpm run start` (Wrangler Pages local emulator) and test an actual error route/loader in local dev.
- **Risk:** Missing `SENTRY_AUTH_TOKEN` in CI (`.github/workflows/ci_cd.yml`) could fail `pnpm run build` if `sentryVitePlugin` errors on missing auth. → **Mitigation:** Verify `sentryVitePlugin` gracefully warns/skips upload when `SENTRY_AUTH_TOKEN` is unset, or configure `errorHandler` in `sentryVitePlugin`.
