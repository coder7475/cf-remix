# Design

## Context

See [proposal.md](./proposal.md) for motivation. The application runs on Remix v2 (`@remix-run/*@2.17.5`), React `18.3.1`, Vite `^5.4.21`, and Wrangler `3.114.17` on Cloudflare Pages, using `pnpm@10.5.2`. There is no automated test suite; verification relies on `pnpm run typecheck`, `pnpm run lint`, `pnpm run build`, and `pnpm run start` (Wrangler Pages local emulator).

Inspecting `node_modules/@remix-run/dev/package.json` and `node_modules/@remix-run/react/package.json` shows:
- `@remix-run/dev@2.17.5` declares peerDependencies `"vite": "^5.1.0 || ^6.0.0"` and `"wrangler": "^3.28.2"`, and pins `esbuild: 0.17.6`, `cacache: ^17.1.3` (`tar@6.2.1`, `glob@10.5.0`), and `remark-mdx-frontmatter: ^1.0.1` (`estree-util-value-to-estree@1.3.0`, `toml@3.0.0`).
- `@remix-run/react@2.17.5` pins `react-router: 6.30.4`, `react-router-dom: 6.30.4`, and `turbo-stream: 2.4.1`.

## Goals / Non-Goals

**Goals:**
- Eliminate all `pnpm audit` vulnerabilities that can be resolved via non-breaking dependency upgrades or compatible `pnpm.overrides`.
- Keep `pnpm run typecheck`, `pnpm run lint`, `pnpm run build`, `pnpm run typegen`, and `pnpm run start` passing without application code changes or runtime regressions.

**Non-Goals:**
- Forcing breaking major upgrades that break Remix v2 internals or application behavior.
- Migrating Remix v2 to React Router v7.

## Decisions

1. **Upgrade `vite` to `^6.4.6` directly in `devDependencies`**
   - *Rationale:* `@remix-run/dev@2.17.5` explicitly supports Vite 6 (`^5.1.0 || ^6.0.0`), and `vite@6.4.6` resolves all 8 `vite` / `launch-editor` advisories cleanly without overrides.
   - *Alternative considered:* Using `pnpm.overrides` to force `vite@6.4.6` while leaving `package.json` at `^5.4.21`. Updating `devDependencies` directly is cleaner and avoids lockfile/range mismatch warnings. Also check `vite-tsconfig-paths` compatibility with Vite 6.

2. **Upgrade `wrangler` to `^4.168.0` (with fallback to `3.114.17` + overrides)**
   - *Rationale:* `wrangler@3.114.17` pulls `miniflare@3.20250718.3` with 24 advisories across `undici`, `ws`, `sharp`, `@fastify/busboy`, `zod`, and `esbuild`. Since `wrangler` is a dev/deploy CLI tool, upgrading to Wrangler v4 resolves these at the root if `wrangler.jsonc`, `pnpm run typegen`, `pnpm run start`, and `pnpm run preview` remain compatible.
   - *Alternative considered:* Staying on `wrangler@3.114.17` and overriding `undici`, `ws`, `sharp`, `@fastify/busboy`, `zod`, and `esbuild`. Keep this as fallback if Wrangler v4 introduces any breaking behavior in local dev or Pages deploy.

3. **Apply `pnpm.overrides` for transitive dependencies in `package.json`**
   - *Rationale:* Transitive dependencies pinned by `@remix-run/dev`, `@remix-run/react`, and `@typescript-eslint/*` cannot be updated via `pnpm update` alone.
   - Override `react-router-dom` to `>=6.30.6` (non-breaking patch for advisory 1193652).
   - Override `minimatch` (`>=11.0.1`, or `>=9.0.7` if 11.x breaks `@typescript-eslint/*`/`@remix-run/dev`), `glob` (`>=14.0.2`), `tar` (`>=7.5.21`), `esbuild` (`>=0.25.0`), `estree-util-value-to-estree` (`>=3.3.3`), and `toml` (`>=5.0.1`), verifying each against `typecheck`, `lint`, and `build`.

4. **Guard against breaking Remix v2 runtime overrides (`react-router`, `turbo-stream`)**
   - *Rationale:* `react-router@>=7.18.0` and `turbo-stream@>=3.0.0` are major versions outside `@remix-run/react@2.17.5`'s pinned `6.30.4` and `2.4.1`.
   - Test `turbo-stream@>=3.0.0` only if `build` + SSR/hydration on `pnpm run start` succeed cleanly; do not force `react-router@7.x` if it breaks Remix v2 exports/types. Document any residual unpatchable advisories transparently.

## Risks / Trade-offs

- **Risk:** Overriding major versions of transitive devDependencies (`tar`, `glob`, `minimatch`, `esbuild`) breaks `@remix-run/dev` build or `eslint`. → **Mitigation:** Apply overrides in logical groups and run `pnpm run typecheck && pnpm run lint && pnpm run build` after each step; revert any incompatible override.
- **Risk:** `pnpm.overrides` for `turbo-stream` or `react-router` causes subtle SSR/hydration or routing breakage not caught by `tsc`. → **Mitigation:** Smoke-test the built app via `pnpm run start` in a real request/response check, and refuse any override that alters Remix v2 runtime compatibility.
- **Risk:** `wrangler` v4 changes CLI flags or `pages dev` behavior in `.github/workflows/ci_cd.yml`. → **Mitigation:** Test `pnpm run typegen` and `pnpm run start` locally; fall back to `wrangler@3.114.17` + overrides if any incompatibility is found.
