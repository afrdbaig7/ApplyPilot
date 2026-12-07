# ApplyPilot Copilot — Permission Justifications

**Single purpose:** Assist job seekers by reviewing and user-initiating form fills, attaching their chosen resume, and saving job postings into their ApplyPilot tracker.

- `activeTab`: Reads and fills visible form fields in the active browser tab only when the user clicks Fill or opens the copilot panel.
- `scripting`: Injects form inspection and fill actions across frames of embedded ATS forms and user-authorized custom career pages.
- `storage`: Stores the user's saved profile fields, selected resume binary, options, and optional BYOK model key locally in `chrome.storage.local`.
- `sidePanel` (Chrome/Edge) / `sidebar_action` (Firefox): Displays the review-before-insert panel alongside application forms including iframe embeds.
- `host_permissions` (`https://applypilot.app/*`, `http://localhost:3000/*` in dev): Syncs saved resumes, answers bank, and job tracker actions with the user's ApplyPilot account.
- `content_scripts.matches` (Greenhouse, Lever, Ashby, Workday, SmartRecruiters, Workable): Enables automatic job-posting capture and copilot badge visibility only on supported ATS portals without broad access to unrelated websites.
- `optional_host_permissions` (`https://*/*`): Requested explicitly at runtime only when a user enables copilot access on a company's custom career portal or saves a custom BYOK AI endpoint host.
