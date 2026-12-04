# ApplyPilot

ApplyPilot runs on Next.js, NextAuth and PostgreSQL. Use Node 22 or newer and Bun. Create a dedicated PostgreSQL database before starting the app.

1. Set DATABASE_URL, NEXTAUTH_URL and NEXTAUTH_SECRET in the environment or an ignored .env.local file. Use a PostgreSQL connection string, the site's canonical origin, and a randomly generated secret of at least 32 bytes. Use localhost:3000 for local OAuth. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to enable Google accounts.
2. Register the exact callback URL with the Google OAuth web application. For local development use http://localhost:3000/api/auth/callback/google. For production use the site's HTTPS origin followed by /api/auth/callback/google.
3. Run `bun install --frozen-lockfile`, `bun run db:generate`, and `bun run db:deploy`. Bun loads .env.local. Migrations target the configured PostgreSQL database. The old SQLite fixture is not imported.
4. Run `bun run dev` for development. For production run `bun run build`, apply pending migrations as a release step and run `bun run start` behind HTTPS. Supply secrets at runtime and keep .env files out of deployment artifacts. Configure database backups and validate restore procedures on your host.

The Windows development database created for this checkout is in the ignored local-postgres directory. If it is stopped after reboot, run the installed PostgreSQL 18 pg_ctl with `-D local-postgres restart` from the project root. It uses the last saved server options.

The workspace stores resume versions and tracked application stages per account. The job feed reads public Spotify, Palantir, Zoox and Wealthsimple postings from Lever, caches successful responses for 15 minutes, and shows employer-disclosed salaries where available. Each employer handles final application submission. The optional unpacked Chrome extension in extension/ fills contact fields when the user requests it. Load that directory from Chrome's extensions page in developer mode.

Use `bun run test:e2e` against a running local app and test database. The test creates temporary accounts and removes its own fixtures. Set BROWSER_CHANNEL to a locally installed Chromium channel such as msedge or install Playwright Chromium.


## Resume and application workflows

In Resume studio, import a selectable-text PDF, DOCX or TXT (up to 5 MB), correct the extracted text and choose Classic or Modern. The editor autosaves to PostgreSQL and flags conflicts between tabs. Save a named version before exporting. The PDF and Word downloads rebuild the content in the selected template. Scanned PDFs require OCR first.

Open a saved application from the tracker to compare a resume with its posting, review suggested edits, and save a separate tailored version. The same page stores the application's letter, practice answers, follow-up date and stage history. Dates for pre-existing stages start at the migration baseline. Listing checks use individual Lever postings on supported boards; manual links can be checked on the employer site.

The local evidence-based drafts and writing checks work without an external model. To enable optional generation, set MODEL_BASE_URL to your trusted OpenAI-compatible API base (including its version path), MODEL_NAME to its deployed model, and MODEL_API_KEY if required. Restart the server. Selecting a model-assisted action sends the selected material to that provider. Provider failures allow retry and leave saved documents intact.

To install Google credentials from a downloaded Web application OAuth client JSON, run `node scripts/google-setup.mjs "path/to/client.json"` in the project directory and restart the app. For a Google app in Testing mode, add the intended Google accounts as test users.

## Original designs, skill matching and application assistance

Resume studio can organize pasted career notes or LinkedIn profile text into an editable draft. The original-design editor works on a local DOCX copy. Edit its paragraphs or apply text from a saved version with corresponding paragraphs. Download the resulting Word file and use Word's PDF export for the original layout. Imported PDFs in the standard resume studio are text imports.

Google Docs import uses Google Identity Services, Drive and Google Picker. Enable the Drive and Picker APIs in your Google Cloud project, authorize the website origin on its web OAuth client, and configure GOOGLE_CLIENT_ID, GOOGLE_PICKER_API_KEY and GOOGLE_PROJECT_NUMBER. Restrict the browser API key to your website and Picker API. Restart the server. Import prompts for a selected document and export creates a new document in Drive using the drive.file scope. Google controls Word-to-Docs conversion.

The feed ranks the currently loaded employer postings by recognized skill coverage in the latest saved resume. Expand the percentage to see which skills were found or missing. It is a vocabulary-based comparison. The ATS writing check is a separate local heuristic. New tailored versions record the application and source resume; the application timeline can compare the two texts.

Download the updated extension ZIP from the workspace. Review any imported contact details before saving. Each Fill action targets empty fields on the current step, including supported selects, custom answers and a resume upload when a local file is selected. The applicant advances the form and submits it on the employer site.
