# Tasks

## 1. Direct DevDependency Upgrades

- [ ] 1.1 Upgrade `vite` in `package.json` `devDependencies` from `^5.4.21` to `^6.4.6` (within `@remix-run/dev@2.17.5` peer range), run `pnpm install`, and verify `pnpm run typecheck && pnpm run lint && pnpm run build` pass and `vite` advisories clear in `pnpm audit`.
- [ ] 1.2 Test upgrading `wrangler` in `package.json` `devDependencies` from `3.114.17` to `^4.168.0`, run `pnpm install && pnpm run typegen && pnpm run build`, and verify `pnpm run start` serves the homepage without errors; if Wrangler v4 introduces breaking CLI/runtime issues, revert `wrangler` to `3.114.17` and note fallback to `pnpm.overrides`.

## 2. Transitive Dependency Overrides

- [ ] 2.1 Add non-breaking `pnpm.overrides` in `package.json` for `react-router-dom` (`>=6.30.6`) and `ws` (`>=8.21.0`, if still present after task 1.2), run `pnpm install`, and verify `pnpm run typecheck && pnpm run lint && pnpm run build` pass.
- [ ] 2.2 Add `pnpm.overrides` for build/lint transitive devDependencies (`minimatch`, `glob`, `tar`, `esbuild`, `estree-util-value-to-estree`, `toml`, and `undici`/`sharp`/`@fastify/busboy`/`zod` if still on `wrangler` v3), install and verify `pnpm run typecheck && pnpm run lint && pnpm run build` pass; revert any individual override that breaks ESLint, TypeScript, or Remix Vite build.
- [ ] 2.3 Evaluate `turbo-stream` (`>=3.0.0`) and `react-router` (`>=7.18.0`) compatibility with `@remix-run/react@2.17.5` via `pnpm.overrides` + `pnpm run typecheck && pnpm run build` + `pnpm run start` SSR/hydration check; keep only overrides that pass without breaking Remix v2 types, build, or runtime routing, and revert any incompatible override.

## 3. Final Verification & Audit Report

- [ ] 3.1 Run `pnpm audit` and `pnpm run typecheck && pnpm run lint && pnpm run build` after the final `package.json` / `pnpm-lock.yaml` edit, confirming all checks pass and recording any remaining unpatchable advisories (if any) in the final summary.
