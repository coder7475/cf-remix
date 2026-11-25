# error-tracking Specification

## Purpose

Provides end-to-end client and Cloudflare Pages server error tracking with environment-aware configuration and PII-safe defaults.

## Requirements

### Requirement: Server-side error capture on Cloudflare Pages
The system SHALL initialize server-side error tracking within the Cloudflare Pages request lifecycle and report unhandled worker errors, SSR failures, and Remix loader/action errors to Sentry.

#### Scenario: Unhandled server error during SSR or loader execution
- **WHEN** an unhandled exception occurs in a Remix loader, action, or server render on Cloudflare Pages
- **THEN** the error is captured by the server error handler and reported to Sentry with the active deployment environment tag

### Requirement: Client-side error and boundary capture
The system SHALL capture unhandled browser errors, React render errors caught by the root error boundary, and client-side route transitions when error tracking is enabled.

#### Scenario: Render error caught by root error boundary
- **WHEN** a React component throws during client rendering and triggers the root error boundary
- **THEN** the error is reported to Sentry and the user sees the fallback error UI

### Requirement: Environment-aware configuration
The system SHALL tag reported events with the active runtime environment (`development`, `preview`, or `production`) and allow disabling or isolating telemetry when no DSN is configured.

#### Scenario: Preview vs production environment tagging
- **WHEN** the application runs in the `preview` or `production` Cloudflare Pages environment
- **THEN** Sentry events carry the matching environment identifier

#### Scenario: Missing DSN in local development
- **WHEN** no Sentry DSN is configured in local development
- **THEN** the application starts, builds, and serves pages normally without failing or throwing initialization errors

### Requirement: PII-safe telemetry and protected source maps
The system SHALL redact or deny sensitive user identifiers, request bodies, headers, cookies, and query parameters in telemetry payloads, and SHALL NOT serve public `.map` files from the deployed client bundle.

#### Scenario: Production build source map handling
- **WHEN** the production bundle is built and deployed
- **THEN** source maps are uploaded to Sentry during build (when auth token is present) and are not publicly served as `.map` assets in the client output

### Requirement: No leftover debug example route
The system SHALL NOT expose the scaffolded Sentry example debug page in production builds.

#### Scenario: Requesting the legacy example route
- **WHEN** a user navigates to `/sentry-example-page`
- **THEN** the route is not registered as an application page (handled by the catch-all 404 route)
