# ApplyPilot Copilot — Store Submission Checklist

## Metadata
- **Name:** ApplyPilot Copilot
- **Single purpose:** Review-first form filling, resume attachment, grounded Q&A drafting, and job posting capture on supported ATS career sites.
- **Privacy Policy URL:** `https://applypilot.app/privacy`
- **Production Origin Build:** Run `APPLYPILOT_EXTENSION_ORIGIN=https://applypilot.app bun run build:extension`

## Store Packages
- **Chrome Web Store & Microsoft Edge Add-ons:** `public/applypilot-form-filler.zip` (MV3 service worker + `sidePanel`)
- **Firefox Add-ons (AMO):** `public/applypilot-copilot-firefox.zip` (MV3 `background.scripts` + `sidebar_action` + `browser_specific_settings.gecko.id`)

## Required Screenshots before Store Submission
1. Side panel reviewing proposed fields with source badges (`profile`, `answer_bank`) on a Greenhouse/Lever application.
2. Side panel drafting an open-ended question with user editing prior to click-to-fill.
3. Options screen showing BYOK toggle and optional custom-site permission grant.
4. ApplyPilot workspace tracker showing captured posting stage and resume link.

## Permission Justifications
See `extension/PERMISSIONS.md` for copy-ready justification text for every requested permission and optional host pattern.
