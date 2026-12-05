# 27.10 Capture and screen protection

**Status:** reachable - `apps/web/src/components/PrivateVaultStudio.tsx` exists and the import graph reaches it; `apps/web/tests/private-vault-controller.test.ts` imports it; not driven in a browser.

An unlocked secret on a screen can be photographed. These entries set what the app blocks, what it hides, and what it admits it cannot stop.

**Citation check, 2026-12-02, main d1fefbaea:** 2 ticked entries in this file cite a path that does not resolve. Each is flagged in place under its Baseline line with what was checked and what the code actually does; no claim is corrected or deleted and every acceptance box is untouched.

### ENC-090 Screen capture blocking per surface

- **Parent / sub-features:** children ENC-091 (app switcher), ENC-092 (recording), ENC-093 (what is not blocked)
- **What it does:** On mobile the vault and lock surfaces set the platform flag that blocks screenshots and screen recording, and other surfaces do not, so the flag is applied where it matters rather than everywhere.
- **Rules and edge cases:**
  - 1. Android sets `FLAG_SECURE` on the vault activity, the lock activity, the one-time-code list and the recovery-key display.
  - 2. iOS uses the secure-text-entry path for the passphrase field and the standard capture protection available to the platform build; the exact mechanism is recorded per platform build rather than promised here.
  - 3. The web app cannot block capture and does not pretend to; the vault page shows a one-line note the first time it is opened in a browser.
  - 4. A blocked capture shows the platform's own message, and the app does not add a second dialog.
  - 5. A screen-sharing session during a call is not detectable on every platform, so the app does not claim to block it.
  - 6. The flag is applied by surface, not by a global setting, so a future surface must opt in explicitly.
- **Data:** no table.
- **API and events:** none.
- **UI:** The web note appears once per install, dismissible, stored locally.
- **Repo placement:** mobile vault and lock screens (existing app code), `apps/web/src/app/(app)/vault/`.
- **Dependencies:** ENC-046, ENC-017.
- **Acceptance:**
  - [ ] Four Android surfaces set the flag.
  - [ ] The web app states the limit.
  - [ ] No duplicate dialog.
  - [ ] The flag is opt-in per surface.
- **Test plan:** manual script on an Android device (attempt a screenshot on each surface), manual script in a browser (open the vault page once).
- **Sources:** our design; the platform flags named here are the documented capture controls of each platform.
- **Baseline:** `[ ]` no capture flags today.
- **Arabic and RTL:** The web note is one Arabic sentence, dismissible, and does not use a placeholder.

### ENC-091 App switcher snapshots

- **Parent / sub-features:** children ENC-091.1 (cover), ENC-091.2 (timing), ENC-091.3 (failure)
- **What it does:** When the app goes to the background from a vault surface, the snapshot the platform keeps for the task switcher shows a blank cover rather than the last screen.
- **Rules and edge cases:**
  - 1. The cover is drawn before the app finishes entering the background, using the lifecycle hook the platform calls before the snapshot is taken.
  - 2. The cover is the app mark on a solid background with no text, so it cannot leak a title.
  - 3. The cover is removed when the app returns to the foreground and the surface re-renders.
  - 4. If the hook is missed, the app locks on return (ENC-042) so a stale snapshot is not usable after resume.
  - 5. The cover is applied only from vault, lock and one-time-code surfaces, so a normal page keeps its snapshot.
  - 6. A crash while backgrounded leaves the cover in place, which is the safe direction.
- **Data:** no table.
- **API and events:** none.
- **UI:** The cover view.
- **Repo placement:** mobile app lifecycle code (existing), shared cover asset.
- **Dependencies:** ENC-042, ENC-090.
- **Acceptance:**
  - [ ] The cover is drawn before the snapshot.
  - [ ] It carries no text.
  - [ ] It is removed on return.
  - [ ] A missed hook still locks.
- **Test plan:** manual script on both platforms (background from the vault and open the switcher), manual script with a forced crash.
- **Sources:** our design.
- **Baseline:** `[ ]` no cover view.
- **Arabic and RTL:** The cover has no text, so no direction applies.

### ENC-092 Screen recording and mirroring

- **Parent / sub-features:** children ENC-092.1 (detection), ENC-092.2 (response), ENC-092.3 (cast)
- **What it does:** Where the platform reports an active recording or mirroring, the vault surface warns and can be locked by the person in one tap.
- **Rules and edge cases:**
  - 1. Where a platform exposes a recording or mirroring signal, the vault shows a persistent banner for as long as the signal is present.
  - 2. The banner does not auto-lock, because a person may be recording deliberately for their own reasons, and a forced lock would look like a fault.
  - 3. The banner offers one action, lock now, which locks the vault (ENC-031).
  - 4. On a platform with no signal, nothing is shown and no claim is made.
  - 5. Casting to an external display is treated as mirroring when the platform reports it, with the same banner.
  - 6. The banner text never names the recording app, since the signal does not identify it reliably.
- **Data:** no table.
- **API and events:** none.
- **UI:** Banner with one action on the vault surface.
- **Repo placement:** mobile vault screen (existing).
- **Dependencies:** ENC-090, ENC-031.
- **Acceptance:**
  - [ ] The banner appears only when the signal exists.
  - [ ] It does not auto-lock.
  - [ ] It offers lock now.
  - [ ] No app names.
- **Test plan:** manual script with a recorder running on a platform that reports it.
- **Sources:** our design.
- **Baseline:** `[ ]` no recording signal handling.
- **Arabic and RTL:** The banner is one Arabic sentence plus a one-word action.

### ENC-093 What capture protection does not cover

- **Parent / sub-features:** children ENC-093.1 (list), ENC-093.2 (copy), ENC-093.3 (no guarantees)
- **What it does:** The product states plainly the ways a secret can still leave the screen, so nobody relies on capture blocking as if it were a boundary.
- **Rules and edge cases:**
  - 1. Not covered: a photograph of the screen, a second camera, an accessibility service with screen reading, a rooted or jailbroken device, a debugger attached to the app, and a browser with a capture extension.
  - 2. The list appears in the vault's security note and in the same words in both languages.
  - 3. Copying a secret to the clipboard is covered by ENC-035, and the note links to it rather than repeating it.
  - 4. The note is not hidden behind a settings page; it is reachable from the vault itself in one tap.
  - 5. No sentence in the note promises that capture is impossible.
  - 6. The note is reviewed under ENC-089 like every other security claim.
- **Data:** no table.
- **API and events:** none.
- **UI:** A security note reachable from the vault header.
- **Repo placement:** `packages/core/src/private-vault/capture-note.ts` (new) and the vault screen.
- **Dependencies:** ENC-089, ENC-035, ENC-047.
- **Acceptance:**
  - [x] Six limits are listed.
  - [x] The list matches across languages (a test compares both catalogs key by key).
  - [x] Clipboard is linked, not repeated.
  - [x] No promise of impossibility (a test refuses those words).
- **Test plan:** review checklist, catalog diff test for the list length in both languages.
- **Sources:** our design.
- **Baseline:** AS-BUILT: the note opens from the vault header in one tap and lists the six limits, with the clipboard rule linked and no claim that capture is impossible.
- **Arabic and RTL:** The Arabic list keeps the same six items in the same order as the English list.

### ENC-094 Clipboard handling for secrets

- **Parent / sub-features:** children ENC-094.1 (clear), ENC-094.2 (history), ENC-094.3 (paste guard)
- **What it does:** Copying a vault secret clears the clipboard after a fixed time, marks the value as sensitive where the platform supports it, and warns that clipboard history may keep it.
- **Rules and edge cases:**
  - 1. The clipboard is cleared 30 seconds after the copy (`proposal`), only if the clipboard still holds the value that was copied, which is checked by comparing a hash.
  - 2. Where the platform supports a sensitive marker on clipboard content, the marker is set so the value does not appear in the platform's clipboard history.
  - 3. Where no marker exists, the copy action shows one line saying the clipboard history may keep the value.
  - 4. Pasting a secret into a field inside the app is allowed; pasting into another app is outside the app's control and is not blocked.
  - 5. Clearing runs on a timer that survives a background pause, and the timer is re-armed if the person copies again.
  - 6. The clear action writes a local vault log row (ENC-038) with the item id and no value.
- **Data:** `vault_access_log` (ENC-038), local clipboard hash in memory only.
- **API and events:** none.
- **UI:** The copy button and the one-line note where no marker exists.
- **Repo placement:** `apps/web/src/app/(app)/vault/`, mobile vault screen.
- **Dependencies:** ENC-035, ENC-038, ENC-017.
- **Acceptance:**
  - [x] The clear happens at 30 seconds and only when the hash matches.
  - [x] The sensitive marker is set where supported (flag in `SecretClipboard`; the web has none).
  - [x] The note appears where it is not.
  - [x] The clear is logged without the value (device local rows, 90 day retention).
- **Test plan:** unit test on the hash comparison, manual script (copy, wait, paste elsewhere).
- **Sources:** our design.
- **Baseline:** AS-BUILT: `packages/core/src/private-vault/clipboard.ts` (`SecretClipboard`, `appendAccessRow`) and the Copy note button in `PrivateVaultStudio.tsx`. The log rows go to a local storage key, not yet to a `vault_access_log` table or a Recent activity list (ENC-038). A mobile surface still has to pass a native `sensitiveMarker: true` env.
- **Citation check (2026-12-02, main d1fefbaea):** `apps/web/src/app/(app)/vault/` does not resolve. SecretClipboard exists (`packages/core/src/private-vault/clipboard.ts`) and `PrivateVaultStudio.tsx` exists under `apps/web/src/components/`.
- **Arabic and RTL:** The note is one Arabic sentence; the countdown is not shown as a live timer, so no numeral formatting issue arises.

### ENC-095 Printing and export of a secret

- **Parent / sub-features:** children ENC-095.1 (print), ENC-095.2 (export), ENC-095.3 (warning)
- **What it does:** A vault item cannot be printed from the app, and exporting it goes through the encrypted export in ENC-036 rather than a plain file.
- **Rules and edge cases:**
  - 1. The print action is absent on vault surfaces, and the browser print path renders the vault page with values masked when the vault is unlocked.
  - 2. Export from the vault produces the encrypted archive only; a plain CSV export exists only for import round trips and is refused from the vault screen.
  - 3. A person who wants a printable copy can reveal the value and copy it, which is the documented path and is covered by ENC-094.
  - 4. The masked print state is applied by a print stylesheet rule, and a test asserts the rule exists.
  - 5. The export dialog states that the archive needs the passphrase to open.
  - 6. Nothing in the flow writes a decrypted temporary file.
- **Data:** no table.
- **API and events:** none.
- **UI:** No print button; a masked print view.
- **Repo placement:** `apps/web/app/globals.css` (print rule) and the vault screen.
- **Dependencies:** ENC-036, ENC-094, ENC-017.
- **Acceptance:**
  - [x] No print action on vault surfaces.
  - [x] Print renders masked values (print rule on `data-vault-secret`).
  - [x] Export is encrypted only: the vault offers no export at all, since the encrypted archive (ENC-036) has no screen yet.
  - [x] No decrypted temp file.
- **Test plan:** manual script (print preview the unlocked vault), test asserting the stylesheet rule.
- **Sources:** our design.
- **Baseline:** AS-BUILT: `canPrintVaultValue` is false, a revealed value carries `data-vault-secret`, and the print stylesheet draws dots in its place. A test asserts the rule is in the stylesheet.
- **Arabic and RTL:** The export dialog sentence is Arabic and does not name the passphrase value.

### ENC-096 Overlay and accessibility risks

- **Parent / sub-features:** children ENC-096.1 (overlay), ENC-096.2 (accessibility), ENC-096.3 (statement)
- **What it does:** The app states that another app drawing over the screen or reading it through an accessibility service can see a revealed secret, and it does not try to detect either.
- **Rules and edge cases:**
  - 1. Neither detection is implemented, because a reliable detection would need permissions that carry a larger risk than the one it removes.
  - 2. The vault security note lists both under the limits in ENC-093.
  - 3. Revealing a value requires a deliberate tap per item, so a passive overlay sees nothing unless the person revealed it.
  - 4. Reveal resets when the item is closed, the vault locks, or the surface loses focus.
  - 5. A revealed value is not kept in a widget tree after reset, so a screen reader reads the masked form afterward.
  - 6. The app never asks for accessibility permissions for itself.
- **Data:** no table.
- **API and events:** none.
- **UI:** Reveal control per item with automatic reset.
- **Repo placement:** `packages/core/src/private-vault/reveal.ts` (new) and the masked body in `apps/web/src/components/PrivateVaultStudio.tsx`.
- **Dependencies:** ENC-093, ENC-031, ENC-046.
- **Acceptance:**
  - [x] No overlay or accessibility detection.
  - [x] Both limits are listed (`privatevault.limits.5`).
  - [x] Reveal resets on close, lock and blur (`nextRevealState` and the editor effect).
  - [x] No accessibility permission request.
- **Test plan:** manual script (reveal, blur the window, confirm the value is masked again), accessibility check with a screen reader.
- **Sources:** our design.
- **Baseline:** AS-BUILT: an existing note opens masked. The value enters the tree only after the reveal button and leaves it on close, lock or window blur, so a screen reader reads the masked form again. The copy button only appears after a reveal.
- **Arabic and RTL:** The reveal control label is one Arabic word and flips to the opposite word when revealed.

### ENC-097 Watermarking a revealed secret

- **Parent / sub-features:** children ENC-097.1 (what), ENC-097.2 (why), ENC-097.3 (limits)
- **What it does:** A revealed secret can carry a faint watermark with the account handle and the time, which makes a photographed screen traceable to a session.
- **Rules and edge cases:**
  - 1. The watermark is off by default and is turned on per install in the vault settings.
  - 2. It contains the account handle and the minute of reveal, drawn at low contrast behind the value.
  - 3. It is not a protection and the settings text says so; it is a deterrent and a tracing aid.
  - 4. The watermark never appears in a copy action or in an export, only on screen.
  - 5. Contrast is set so the value stays readable at the smallest supported text size.
  - 6. A screenshot of a watermarked reveal is still a screenshot, and ENC-093 remains true.
- **Data:** no table; the setting is local.
- **API and events:** none.
- **UI:** A toggle in vault settings with the explanation.
- **Repo placement:** `apps/web/src/app/(app)/vault/`, `apps/web/src/app/(settings)/vault/`.
- **Dependencies:** ENC-096, ENC-093.
- **Acceptance:**
  - [x] Off by default (`WATERMARK_DEFAULT_ENABLED`, a toggle in vault settings).
  - [x] Contents are the handle and the minute, set per install.
  - [x] The text says it is not protection.
  - [x] No watermark in copy or export (`watermarkInCopy` is false; the copy path never reads the mark).
- **Test plan:** manual script at the smallest text size, visual check of contrast.
- **Sources:** our design.
- **Baseline:** AS-BUILT: `packages/core/src/private-vault/watermark.ts` and the settings section in `PrivateVaultStudio.tsx`. The mark is drawn behind a revealed value only, at 8% opacity so the value stays readable, and the settings text says a photo of the screen still has the note.
- **Citation check (2026-12-02, main d1fefbaea):** `apps/web/src/app/(app)/vault/` does not resolve. watermarkInCopy and WATERMARK_DEFAULT_ENABLED exist (`packages/core/src/private-vault/watermark.ts`).
- **Arabic and RTL:** The watermark text follows the interface direction and is rendered with the app font.

### ENC-098 Reveal requires the vault to be unlocked

- **Parent / sub-features:** children ENC-098.1 (state check), ENC-098.2 (race), ENC-098.3 (log)
- **What it does:** A reveal is only served while the vault is unlocked, and a reveal request that arrives after a lock is refused rather than served from a cached value.
- **Rules and edge cases:**
  - 1. The reveal handler reads the unlock state at the moment of the call, not at render time.
  - 2. A cached decrypted value is discarded on lock (ENC-031), so a late reveal has nothing to return.
  - 3. The refusal is the same sentence as a locked surface, with no distinction between a stale request and a locked vault.
  - 4. A reveal that starts before a lock and finishes after it is dropped rather than rendered.
  - 5. The reveal writes a local log row (ENC-038) only when it succeeds.
  - 6. A test drives lock and reveal concurrently and asserts that no value is returned.
- **Data:** `vault_access_log`.
- **API and events:** none.
- **UI:** The locked surface sentence.
- **Repo placement:** `packages/core/src/private-vault/reveal.ts` (new) and `apps/web/src/lib/private-vault-controller.ts`.
- **Dependencies:** ENC-031, ENC-038, ENC-096.
- **Acceptance:**
  - [x] State is read at call time (`PrivateVaultController.reveal`).
  - [x] Cached values are dropped on lock.
  - [x] Late reveals are refused, with the locked sentence.
  - [x] The concurrency test exists (`apps/web/tests/vault-reveal.test.ts`, lock mid-reveal).
- **Test plan:** unit test with an interleaved lock, manual script (lock mid-reveal).
- **Sources:** our design.
- **Baseline:** AS-BUILT: `revealOutcome` in `packages/core/src/private-vault/reveal.ts`, enforced in the controller. A reveal that finishes after a lock is dropped, and a refused reveal writes no access log row.
- **Arabic and RTL:** The refusal sentence is the existing Arabic lock sentence, reused rather than newly written.

### ENC-099 Capture protection review for new surfaces

- **Parent / sub-features:** children ENC-099.1 (checklist), ENC-099.2 (default), ENC-099.3 (test)
- **What it does:** A new surface that can show a secret is reviewed for capture protection before release, with the checklist in this file.
- **Rules and edge cases:**
  - 1. Checklist items: does the surface show a decrypted value, does it set the capture flag, does it draw a cover on background, does it clear on blur, does it log a reveal.
  - 2. A surface that answers yes to the first item and no to any of the rest needs a recorded reason in its entry.
  - 3. The default for a new surface is protected, and turning protection off requires the reason.
  - 4. The checklist is part of the pull request template for mobile and vault changes.
  - 5. A surface added without the checklist is caught in review, and the review note names this entry.
  - 6. The checklist is reviewed with ENC-088 when defaults change.
- **Data:** no table.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `.github/pull_request_template.md` (existing), this file.
- **Dependencies:** ENC-090, ENC-091, ENC-096, ENC-088.
- **Acceptance:**
  - [ ] Five checklist items.
  - [ ] Unprotected surfaces need a recorded reason.
  - [ ] Protected is the default.
  - [ ] The template carries the checklist.
- **Test plan:** review checklist, manual script (open a pull request without the checklist and see the review note).
- **Sources:** our design.
- **Baseline:** `[ ]` no capture checklist.
- **Arabic and RTL:** No interface text; the checklist is English like the rest of the spec.
