# Proposal

## Why

`pnpm audit` currently reports 64 known vulnerabilities (1 critical, 30 high, 29 moderate, 4 low) across 13 packages in the dependency tree. Left unpatched, these expose build/dev tooling and—for `react-router`, `react-router-dom`, and `turbo-stream`—production runtime dependencies to security risks including DoS, prototype pollution, open redirects, and arbitrary file overwrite.

## What Changes

- Upgrade direct devDependencies where compatible without breaking changes (e.g., `vite` from `^5.4.21` to `^6.4.4`, `wrangler` from `3.114.17` to `^4.168.0` if compatible with `@remix-run/dev@2.17.5` and Cloudflare Pages scripts).
- Add targeted `pnpm.overrides` in `package.json` for vulnerable transitive dependencies (`react-router-dom`, `minimatch`, `ws`, `undici`, `@fastify/busboy`, `sharp`, `zod`, `tar`, `glob`, `esbuild`, `estree-util-value-to-estree`, `toml`, and `turbo-stream`/`react-router` only if verified non-breaking).
- Regenerate `pnpm-lock.yaml` and verify `pnpm run typecheck`, `pnpm run lint`, `pnpm run build`, and `pnpm run start` (Wrangler Pages local emulator) pass with zero regressions.
- Document any residual advisories whose only patched version requires a breaking framework migration (e.g., Remix v2 to React Router v7) if an override proves incompatible.

## Capabilities

### New Capabilities

None — this change only updates dependencies and lockfile resolution without introducing new system capabilities.

### Modified Capabilities

None — no application or spec-level behavior changes (`skip_specs: true` in `.openspec.yaml`).

## Non-goals

- Migrating from Remix v2 (`@remix-run/*@2.17.5`) to React Router v7.
- Upgrading `react`, `react-dom`, `tailwindcss`, or `typescript` across breaking major versions unrelated to `pnpm audit` findings.
- Modifying application UI, routes, components, or Cloudflare Pages configuration unless required for compatibility.

## Impact

- Modified files: `package.json`, `pnpm-lock.yaml` (and `worker-configuration.d.ts` only if `pnpm run typegen` updates types).
- Affected workflows: `pnpm run dev`, `pnpm run build`, `pnpm run lint`, `pnpm run typecheck`, `pnpm run start`, `pnpm run deploy`, and `.github/workflows/ci_cd.yml`.
