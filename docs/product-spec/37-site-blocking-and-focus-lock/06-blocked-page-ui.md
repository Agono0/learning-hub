# 37.06 Blocked page and popup UI

Repo read on branch `docs/product-spec-1`. Template: `../00-entry-template.md`. Two extension surfaces exist: the blocked page and the toolbar popup. Both are plain HTML with no framework.

### LOK-601 Blocked page layout and return link

- **Parent / sub-features:** related LOK-501
- **What it does:** A centered dark card on a full-height page, 460 px wide at most and 90 percent of the viewport on small screens. It holds the badge, title, paragraph, one full-width button and a footnote. The button returns the user to the app focus page.
- **Rules and edge cases:**
  1. The button is a fixed link to `http://localhost:3000/focus`. When the app runs on another port, or the desktop shell uses another origin, the link goes nowhere.
  2. The page has no script, so it does not read the `reason` query value that the settings redirect adds (LOK-302).
  3. It is exposed as a web accessible resource for all URLs, which is required for the redirect to work from any site.
  4. The page does not show the blocked address. The redirect rule does not pass it on, and the page has no script to look it up.
  5. The page does not show time left. That needs the cached lock from storage and a script.
  6. Colors are fixed dark values; the page has no light variant and no reduced motion concern since only a hover color change exists.
  7. The button is a link, so it is keyboard reachable. Text sizes are fixed pixel values, so browser text scaling is not honored by the body copy.
- **Data:** none.
- **API and events:** none.
- **UI:** states: only one. No empty, loading, error or offline variants exist.
- **Repo placement:** `apps/extension/src/blocked.html`, `apps/extension/src/manifest.json` (`web_accessible_resources`).
- **Dependencies:** LOK-101, LOK-501.
- **Acceptance:**
  - [ ] The return link reaches the app on the port the user actually runs (currently only the dev port).
  - [ ] The page shows the end time of the lock (not built).
  - [ ] Body text follows browser font scaling (not built).
- **Test plan:** visual check at 320 px and 1280 px widths; manual: block a site, press the button; keyboard-only pass.
- **Sources:** `apps/extension/src/blocked.html`, `apps/extension/src/manifest.json` (read, verified).
- **Baseline:** [~] `apps/extension/src/blocked.html` renders; link is hard-coded and nothing is dynamic.
- **Arabic and RTL:** no `dir` support. For Arabic the card is symmetric and would mirror cleanly, but the footnote and text alignment are centered, so only `lang` and `dir` need to be set.

### LOK-602 Popup status and pairing form

- **Parent / sub-features:** related LOK-405
- **What it does:** The toolbar popup shows whether a lock is active, when it ends, and a form for the pairing token and loopback port. It reads only stored state and never calls the network.
- **Rules and edge cases:**
  1. The status badge reads "Active Lockdown" while `isLockActive` holds, else "Idle".
  2. The row labelled "Friction capture" shows "active" in green during a lock and "off" otherwise. It reflects the lock state, not a separate capture setting, and capture cannot be turned off by the user.
  3. The end time uses `toLocaleTimeString()` with no date, so a lock that ends tomorrow shows only a clock time. The cap is 4 hours, so this is rare but possible near midnight.
  4. Saving writes the trimmed token and a normalized port. An invalid port is replaced by 47615 and shown back in the field.
  5. The saved message shows for 2 seconds and says "Saved & connected!" even though the save does not test the connection.
  6. The popup does not trigger a sync after saving. The new token takes effect on the next poll tick (up to 30 seconds).
  7. The popup shows the last cached lock. After the app ends a lock early, the popup may still say Active until the next sync.
- **Data:** reads and writes `pairingToken`, `loopbackPort` in `chrome.storage.local`.
- **API and events:** none.
- **UI:** status row, friction row, ends-at row (hidden when idle), form with two inputs, a saved message. Empty state: Idle with no token. No error state exists for a failed connection.
- **Repo placement:** `apps/extension/src/popup.ts`, `apps/extension/src/popup.html`, `apps/extension/src/state.ts`.
- **Dependencies:** LOK-401, LOK-405.
- **Acceptance:**
  - [ ] Saving an invalid port stores 47615 and shows it back.
  - [ ] The ends-at row is hidden when idle.
  - [ ] Saving triggers a sync and reports whether the app answered (not built).
- **Test plan:** DOM test over `popup.ts` with a mocked `chrome.storage`; manual: paste a token, watch status change within a poll.
- **Sources:** `apps/extension/src/popup.ts`, `apps/extension/src/popup.html`, `apps/extension/src/state.ts` (read, verified).
- **Baseline:** [~] `apps/extension/src/popup.ts` works; the saved message overstates and no connection check exists.
- **Arabic and RTL:** popup is English and left to right. The token and port inputs should stay left to right even in an Arabic layout; labels would mirror.
