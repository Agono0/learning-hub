# 17. Capture: web clipper, quick capture, share extension, email-in, OCR and voice

Baseline checked at commit 37105ab. `[x]` exists, `[~]` partial, `[ ]` not built, `[unverified]` not backed by research. Research input: `../research/gap5-templates-clipping-capture.md` (provisional and dated, Notion template sections overlap our Notion chunk, negatives are unknowns). Every entry is a test for our design. Competitor behavior is not asserted.

## 17.0 What the repo has today

- `apps/extension` exists. Read its manifest and entry points before changing it, since this spec does not describe its current behavior.
- `packages/core/src/ingest.ts` and `apps/web/app/ingest` exist for content ingestion. `sentence-mining.ts` and `reading.ts` exist. `html-scan.ts` scans HTML.
- Native share targets, email-in, OCR and voice capture are not built on main as far as the code search shows.

## Web clipper

- **CLP-001** The clipper saves the current page into a chosen destination: a page, a database or the inbox. The destination list is searchable and remembers the last choice.
- **CLP-002** Clip modes: full article (reader view), simplified text, selection only, screenshot of visible area, bookmark only (title, URL, description).
  - [ ] Each mode has a fixture page and an expected output stored in the test suite.
- **CLP-003** A clip into a database writes the source URL to a URL property, creating it if missing, and records clip date and site name. Clipping a local file adds no URL.
- **CLP-004** Tags and properties can be set at clip time. If a limit blocks that on a platform, the UI says so. `[unverified]` whether the platforms allow it.
- **CLP-005** Parsing fidelity varies by site. The clip preview shows what will be saved, and a failed parse falls back to bookmark only with a visible notice.
- **CLP-006** Clipped HTML is sanitized with the same scanner as imports (PRM-071). Scripts, forms and tracking pixels are removed, and images are fetched through the pinned fetch policy (INT-005) or stored by reference with a stated retention.
- **CLP-007** Duplicate detection: clipping a URL already saved asks whether to open, add a second clip or update. The URL is normalized (tracking parameters removed, fragment kept only if it matters).
- **CLP-008** Highlight and annotate on the live page, stored with a text anchor that survives small page changes (quote plus prefix and suffix). A page that changed too much marks the highlight "detached" but keeps its text.
- **CLP-009** Paywalled or login-only pages clip only what the user's browser already shows. The clipper never sends cookies to our servers.
- **CLP-010** Offline: a clip made offline is queued and sent when connected, with a visible queue.
- **CLP-011** The clipper requests the minimum permissions and lists them on install (PRM-061 style). Active-tab access is used by default instead of access to all sites. `[unverified]` per browser.
- **CLP-012** Clip into learning: a selection can become a flashcard draft, or a cloze, with the source URL on the card (LRN entries in `10-learning-integration`).

## Quick capture

- **QCP-001** A global shortcut and a persistent button open a capture box that saves to the inbox in under one second, even offline.
- **QCP-002** The box accepts text, a URL, a photo, a voice note or a file. Type is detected and shown before saving.
- **QCP-003** Inbox items are triaged later: move to a page, convert to a task, convert to a card, or archive. Triage supports keyboard-only flow.
- **QCP-004** Capture never loses text. Unsaved text survives a crash or reload and is restored in the box.
- **QCP-005** A voice note is recorded locally, transcribed on device where possible, and saved with the audio. Transcription via a provider is opt-in and says that audio leaves the device. Arabic transcription quality is unknown until tested.
- **QCP-006** The quick capture window works in RTL and mixed-direction text (LAN-003).

## Share extension and OS integration

- **SHR-001** Mobile share sheet accepts a page URL, text, an image or a file from any app. Items from other apps that provide only text are saved as text with the source app name when the OS gives it.
- **SHR-002** The extension asks for a destination only if the user wants one, otherwise it saves to the inbox with one tap.
- **SHR-003** The extension has its own small, bounded storage and hands off to the main app, so sharing works when the app is closed. `[unverified]` per platform.
- **SHR-004** An unsupported source (an app that shares nothing usable) shows a clear message and never fails silently.
- **SHR-005** Desktop: drag a file or link onto the window or tray icon to capture.

## Email-in

- **EML-001** Each user gets a private capture address that can be rotated. Mail from unknown senders is held, not saved, unless the user allows all senders.
- **EML-002** Subject becomes the title, body becomes the page body (sanitized as CLP-006), attachments are stored with size limits and the same type checks as uploads.
- **EML-003** Forwarded mail keeps the original sender and date in properties. No tracking pixels are loaded.
- **EML-004** A rate limit and a daily size limit protect the address, and the limits are shown in settings (PLN-003).
- **EML-005** Email content is untrusted. It never triggers an automation unless the user set that rule explicitly (AUT-001).

## Templates (capture side)

- **TPL-001** A template applies on capture: a clip, a quick capture or an email-in item can be created from a chosen template with variables for date, source URL, title and clipboard text.
- **TPL-002** Template variables are a closed list. Unknown variables render as written and are flagged in the template editor.
- **TPL-003** A database template with a default property set applies to rows created by forms and automation, and a changed template does not rewrite old rows unless asked.
- **TPL-004** Dynamic templates (a block that expands to current query results or the current date on insertion) record whether they expand once or stay live. Live expansion is labeled in the editor. Provisional idea only, the Logseq behavior is not a spec source here.
- **TPL-005** Template gallery: install, preview, update and remove templates without touching pages that already used them.

## OCR and camera

- **OCR-001** A photo or scan can be turned into text on device where the platform allows it. The original image stays attached.
- **OCR-002** Arabic, Latin and mixed text are tested with fixtures: printed, handwritten and vowelled. Results show a confidence note. Quality is unknown until tested.
- **OCR-003** Handwritten notes stay as images if recognition quality is below a threshold. `[unverified]` threshold.
- **OCR-004** Camera access follows PRM-061.
