# Platform Spec Entries - Extension and Worker Leftovers

Platform-specific entries for the platform-specific lane. Batch 166, file 1 of 3: leftover files from completed veins - extension block page and chrome types, worker ambient types, and the native shell assets. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1810 Extension blocked page contract

What it does: The Max Focus "Site Blocked" interstitial (blocked.html) - a self-contained dark page (inline CSS variables for bg, card, border, text) shown when the extension blocks a site during a focus session.

Repo placement: `apps/extension/src/blocked.html`.

Rules:

- Fully self-contained (inline styles, no external assets).
- Dark palette defined as CSS variables at :root.

Acceptance:

- [x] Self-contained blocked-site interstitial

Baseline: Implemented. Extension blocked page shipped.

Dependencies: extension service worker (the blocker that routes here); Max Focus tier entries PLAT-1800 family.

Notes: No network fetches on a block page: it must render when the site itself is unreachable by policy.

### PLAT-1811 Extension chrome types contract

What it does: Minimal ambient chrome.* type declarations for the extension's typecheck - runtime (onInstalled, onStartup, onMessage with sender and sendResponse) and the other APIs the service worker touches, declared by hand instead of pulling @types/chrome.

Repo placement: `apps/extension/src/chrome.d.ts`.

Rules:

- Hand-declared surface: only the APIs the extension actually uses.
- onMessage callback shape: (msg: unknown, sender, sendResponse).

Acceptance:

- [x] Minimal hand-declared chrome API surface

Baseline: Implemented. Extension chrome types shipped.

Dependencies: extension service worker entries (batch 161 vein).

Notes: Declaring only what is used keeps the type surface honest about the extension's real permissions.

### PLAT-1812 Worker ambient types contract

What it does: Ambient Cloudflare Worker and Durable Object types for local typecheck - DurableObjectStorage (get/put/delete) and the opaque Durable Object id that is only passed back to namespace.get.

Repo placement: `apps/worker/src/worker.d.ts`.

Rules:

- Typecheck-only ambient declarations; no runtime code.
- The DO id type is opaque: only passed back to namespace.get.

Acceptance:

- [x] Ambient DO types for local typecheck

Baseline: Implemented. Worker ambient types shipped.

Dependencies: worker entries PLAT-1613 family (the league-remote worker).

Notes: Opaque-by-declaration is the type-level version of "never construct an id yourself."

### PLAT-1813 Native shell assets contract

What it does: The native shell's packaging assets: apps/native/package.json (@learning-hub/native, private, "Learning HUB native shell (Tauri 2): Windows + Android from the single apps/web codebase") with tauri dev/build/android scripts and an icons script (`tauri icon icon.svg`), plus the source icon.svg and the generated icon set in src-tauri/icons (32/64/128/128@2x PNGs and the Windows Square logos).

Repo placement: `apps/native/package.json`, `apps/native/icon.svg`, `apps/native/src-tauri/icons/`.

Rules:

- Icons regenerate from the single icon.svg via `npm run icons`.
- The shell package is private; it publishes installers, not an npm package.

Acceptance:

- [x] Single-source icon generation
- [x] Recorded shell package scripts

Baseline: Implemented. Native shell assets shipped.

Dependencies: tauri.conf.json PLAT-1814 (the config these assets serve).

Notes: One SVG, every platform icon: no hand-maintained raster set.

---

_Batch 166, file 1 of 3. Entries PLAT-1810 through PLAT-1813. Sources: apps/extension/src (blocked.html, chrome.d.ts), apps/worker/src/worker.d.ts, apps/native/package.json and icons, 2026-11-29._
