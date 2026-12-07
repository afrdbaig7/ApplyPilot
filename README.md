# ApplyPilot

ApplyPilot runs on Next.js, NextAuth, and PostgreSQL. Use Node 22 or newer and Bun. Create a dedicated PostgreSQL database before starting the app.

1. Set `DATABASE_URL`, `NEXTAUTH_URL`, and `NEXTAUTH_SECRET` in the environment or an ignored `.env.local` file. Use a PostgreSQL connection string, the site's canonical origin, and a randomly generated secret of at least 32 bytes. Use `http://localhost:3000` for local OAuth. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` to enable Google accounts.
2. Register the exact callback URL with the Google OAuth web application. For local development use `http://localhost:3000/api/auth/callback/google`. For production use the site's HTTPS origin followed by `/api/auth/callback/google`.
3. Run `bun install --frozen-lockfile`, `bun run db:generate`, and `bun run db:deploy`. Bun loads `.env.local`. Migrations target the configured PostgreSQL database.
4. Run `bun run dev` for development (this builds the extension bundle and starts Next.js). For production run `bun run build`, apply pending migrations as a release step, and run `bun run start` behind HTTPS. Supply secrets at runtime and keep `.env` files out of deployment artifacts.

## Testing and quality checks

- Unit tests: `bun run test:unit` (Vitest)
- Linting: `bun run lint`
- Formatting: `bun run format` (Prettier)
- End-to-end tests: `bun run test:e2e` against a running local app and PostgreSQL test database (`BROWSER_CHANNEL=msedge` or Playwright Chromium).

## Optional services and environment variables

- **Email delivery:** Configure `RESEND_API_KEY` (or `EMAIL_WEBHOOK_URL`) and `EMAIL_FROM` for email verification, password reset links, follow-up reminders, and support confirmations. In `NODE_ENV=production`, unverified password sign-in fails closed automatically even without extra flags.
- **Bot protection & proxy IP:** Set `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` to enable Cloudflare Turnstile on auth forms (fails closed in `NODE_ENV=production` if unset). Set `TRUSTED_PROXY_HEADER` if deployed behind a CDN/proxy with a dedicated client-IP header.
- **Optional model generation:** Set `MODEL_BASE_URL`, `MODEL_NAME`, and `MODEL_API_KEY` to enable consent-gated model rewrites and cover-letter generation. Use `MODEL_INPUT_MICROS_PER_1K`, `MODEL_OUTPUT_MICROS_PER_1K`, `MODEL_DAILY_BUDGET_MICROS`, and `MODEL_DISABLED=true` for token-based cost accounting, spend caps, and kill-switch control.
- **Billing:** Configure Razorpay Subscriptions (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_PLAN_ID`, `RAZORPAY_WEBHOOK_SECRET`) or Stripe (`STRIPE_SECRET_KEY`, `STRIPE_PRO_PRICE_ID`, `STRIPE_WEBHOOK_SECRET`) for Pro subscriptions.
- **Maintenance cron:** Schedule `POST /api/cron/maintenance` with `Authorization: Bearer $CRON_SECRET` to clean expired auth limits/tokens, expire lapsed Pro subscriptions, prune old webhook records, send due follow-up reminders, and optionally ingest curated ATS postings (`?jobs=1`).

## Resume, application, and extension workflows

In Resume studio, import a selectable-text PDF, DOCX, or TXT (up to 5 MB), edit in structured outline or plain text, and choose Classic or Modern. The editor autosaves to PostgreSQL and flags conflicts between tabs. Export filenames include the user and resume title.

Open a saved application from the tracker (list or Kanban board) to compare requirements against your resume and verified achievements, draft evidence-based letters, edit contacts/notes, and track stage history.

Load the unpacked Chrome extension from `extension/` (or extract the built `public/applypilot-form-filler.zip`) in `chrome://extensions` with Developer mode enabled. Sync with your signed-in workspace (or paste a personal API token from Account settings) to fill contact details, ATS presets, and persistent resume attachments across steps, draft open-ended questions, and capture `JobPosting` JSON-LD listings straight to your tracker.
