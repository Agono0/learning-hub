# 27.43 Using the vault without sight or with limited movement

**Baseline recheck, 2026-12-05, main 02520e002e:** 6 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

**Status:** reachable - `apps/web/playwright.a11y-dev.config.ts` exists and the import graph reaches it; `apps/web/tests/private-vault-controller.test.ts` imports it; not driven in a browser.

A lock screen is the hardest screen to make accessible, and it is the one a person must pass to reach anything. These entries set the rules for the vault's own surfaces.

### ENC-420 The unlock screen is usable with a screen reader

- **Parent / sub-features:** children ENC-421 (announcements), ENC-422 (motion), ENC-423 (touch targets), ENC-429 (limits)
- **What it does:** Every unlock path can be completed with a screen reader alone, on each supported platform.
- **Rules and edge cases:**
  - 1. The unlock screen's elements have labels that name the action, not the shape, so a button reads as unlock with a PIN rather than as a rounded box.
  - 2. The PIN entry announces each digit position as it is entered, by position only and never by value.
  - 3. The platform authentication path is the first element in the reading order, so a person who can use it does not have to pass the PIN pad.
  - 4. The focus order matches the visual order, and the vault test asserts it on each platform.
  - 5. An error after a wrong PIN is announced once, with the remaining attempt count and no shake animation as the only signal.
  - 6. The screen never requires a drag or a swipe as the only way to submit.
  - 7. The screen reader path is tested on the reference device with the platform's own screen reader, not only in a simulator.
- **Data:** none new.
- **API and events:** none.
- **UI:** The unlock screen with labels, focus order, and an announced error.
- **Repo placement:** `apps/web/src/components/vault/unlock.tsx` (new).
- **Dependencies:** ENC-050, ENC-421, ENC-423.
- **Acceptance:**
  - [ ] Every element has an action label.
  - [ ] Digits are announced by position only.
  - [ ] Platform authentication comes first.
  - [ ] Focus order matches visual order and is tested.
  - [ ] The error is announced with the attempt count.
  - [ ] No gesture is the only submit path.
  - [ ] A real screen reader test exists.
- **Test plan:** a screen reader walkthrough script per platform, an automated focus order test.
- **Sources:** our design.
- **Baseline:** `[~]` a vault unlock screen exists: `apps/web/src/components/PrivateVaultStudio.tsx` renders the unlock form at `:354`, labelled by `pv-unlock-h` at `:355`; `apps/web/src/components/vault/unlock.tsx` does not exist, and no screen-reader test of this screen exists.
- **Arabic and RTL:** Labels are written per language, and the PIN pad keeps digits left to right inside the Arabic layout.

### ENC-421 What gets announced and when

- **Parent / sub-features:** parent ENC-420
- **What it does:** State changes in the vault are announced politely, and content is never announced to someone who cannot see the screen is unlocked.
- **Rules and edge cases:**
  - 1. Lock and unlock are announced as status changes, not as alerts, so they do not interrupt what a person is doing.
  - 2. An item opening announces the title and the label, and then stops, so the body is read only when the person moves into it.
  - 3. A background lock announces that the vault locked and that the current item is closed.
  - 4. An item that fails to decrypt announces the failure and the retry action, and never the partial content.
  - 5. A save announces saved or failed, once, and the saved announcement is suppressed if the person is typing continuously and the save was automatic.
  - 6. No announcement ever includes item content, so a screen reader user in a public place is not exposed more than a sighted user.
  - 7. Announcement text lives in the app's language files, so a translation does not silently fall back to English.
- **Data:** none new.
- **API and events:** none.
- **UI:** The announcement calls per state change.
- **Repo placement:** `apps/web/src/lib/vault/announce.ts` (new).
- **Dependencies:** ENC-420, ENC-140.
- **Acceptance:**
  - [ ] Lock and unlock are polite status changes.
  - [ ] Opening announces title and label only.
  - [ ] A background lock is announced.
  - [ ] A decrypt failure is announced with the retry.
  - [ ] Automatic saves are not announced during typing.
  - [ ] No announcement carries content.
  - [ ] All text is in the language files.
- **Test plan:** an announcement spy test per state change, a translation coverage test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/vault-accessibility.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no announcement module (`apps/web/src/lib/vault/announce.ts` is absent); the screen relies on native form semantics and announces nothing about vault state changes.
- **Arabic and RTL:** Announcement strings are per language with the label name inserted as a proper noun.

### ENC-422 Motion and the vault

- **Parent / sub-features:** parent ENC-420
- **What it does:** Nothing in the vault depends on motion, and a person who asks the platform to reduce motion gets a still vault.
- **Rules and edge cases:**
  - 1. Every animation has a still equivalent, and the reduced motion setting replaces it rather than removing the state change.
  - 2. A wrong PIN produces text and an announcement, not a shake as the only signal.
  - 3. The unlock transition does not blur or fade content behind it, so a reduced motion user sees a plain swap.
  - 4. Auto playing media is never started by the vault, because sound can disclose content in a room.
  - 5. The item open transition is under 200 ms with motion and instant with reduced motion.
  - 6. A loading state uses a static indicator with a text label when motion is reduced.
  - 7. The reduced motion setting is read from the platform on each start, not stored once, so a change takes effect without a reinstall.
- **Data:** none new.
- **API and events:** none.
- **UI:** The still variants per animation.
- **Repo placement:** `apps/web/src/components/vault/motion.ts` (new).
- **Dependencies:** ENC-420, ENC-100.
- **Acceptance:**
  - [ ] Every animation has a still equivalent.
  - [ ] A wrong PIN has a text signal.
  - [ ] No blur or fade behind the unlock.
  - [ ] No autoplaying media.
  - [ ] The 200 ms transition rule is enforced.
  - [ ] Loading has a static indicator with a label.
  - [ ] The setting is read on each start.
- **Test plan:** a reduced motion test per component, a media autoplay test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/vault-accessibility.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no reduced-motion rule for the vault, and `apps/web/src/components/vault/motion.ts` is absent.
- **Arabic and RTL:** Static labels are per language and the layout does not depend on animation direction.

### ENC-423 Touch targets and reach

- **Parent / sub-features:** parent ENC-420
- **What it does:** Every vault control meets the platform's minimum touch size and can be reached one handed.
- **Rules and edge cases:**
  - 1. Every control is at least 44 by 44 points on iOS and 48 by 48 density independent pixels on Android.
  - 2. The unlock and the primary action sit in the lower third of the screen, within one handed reach.
  - 3. The PIN pad's keys are at least 56 points wide with 8 points between them, so a person with a tremor can hit them.
  - 4. No control requires a long press as its only route, and a long press always has a menu equivalent.
  - 5. A destructive control, such as remove device, is not adjacent to a common control and needs a confirmation.
  - 6. The layout passes at the largest platform text size without clipping, and the PIN pad scales its keys rather than its gaps.
  - 7. The sizes are checked by an automated test that reads the layout constants, not by eye.
- **Data:** layout constants with the minimum sizes.
- **API and events:** none.
- **UI:** The unlock and item controls.
- **Repo placement:** `apps/web/src/components/vault/targets.ts` (new).
- **Dependencies:** ENC-420, ENC-390.
- **Acceptance:**
  - [ ] The two platform minimums are met.
  - [ ] Primary actions are in the lower third.
  - [ ] PIN keys are 56 points with 8 point gaps.
  - [ ] No long press only route.
  - [ ] Destructive controls are separated and confirmed.
  - [ ] The largest text size does not clip.
  - [ ] An automated constants test exists.
- **Test plan:** a layout constants test, a largest text size render test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/vault-accessibility.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no touch target or reach rule for the vault.
- **Arabic and RTL:** The layout mirrors for right to left and the digit keys keep their order.

### ENC-424 Keyboard only use

- **Parent / sub-features:** parent ENC-420
- **What it does:** The web client is fully usable from the keyboard, including unlock and every confirmation.
- **Rules and edge cases:**
  - 1. Every action is reachable by tab, and the focus is visible with a contrast of at least 3 to 1 against its background.
  - 2. The PIN field accepts typed digits and Enter submits, so a person does not need the on screen pad.
  - 3. Focus is trapped inside a modal and returns to the element that opened it when the modal closes.
  - 4. The escape key closes a non destructive modal and never closes a destructive confirmation without a choice.
  - 5. The vault's shortcuts are listed on a help panel reachable by keyboard, and none of them conflicts with the platform's own.
  - 6. A skip link at the top of the vault page moves focus to the item list, so a person does not tab through the chrome each time.
  - 7. An automated test walks the unlock flow with keyboard events only and asserts the focus order.
- **Data:** none new.
- **API and events:** none.
- **UI:** Focus styles, the help panel, and the skip link.
- **Repo placement:** `apps/web/src/components/vault/keyboard.ts` (new).
- **Dependencies:** ENC-420, ENC-395.
- **Acceptance:**
  - [ ] Every action is tab reachable.
  - [ ] Focus contrast is at least 3 to 1.
  - [ ] Typed digits and Enter work.
  - [ ] Focus is trapped and restored.
  - [ ] Escape never closes a destructive confirmation without a choice.
  - [ ] Shortcuts are listed and do not conflict.
  - [ ] The skip link exists and the keyboard test runs.
- **Test plan:** a keyboard walkthrough test, a focus contrast test.
- **Sources:** our design.
- **Baseline:** `[~]` a web vault client exists (`apps/web/src/lib/private-vault-controller.ts`) and `apps/web/src/components/vault/keyboard.ts` does not. The studio's own header says it keeps keyboard and screen reader paths; no test pins keyboard-only use of the vault.
- **Arabic and RTL:** Focus order follows the visual order in both directions.

### ENC-425 Errors a person can act on

- **Parent / sub-features:** parent ENC-420; children ENC-130
- **What it does:** Vault errors say what happened and what to do, and the wording is the same for the screen reader and the screen.
- **Rules and edge cases:**
  - 1. Every vault error has a short title, one sentence of what happened, and one action.
  - 2. The error is announced and shown in the same words, so two people discussing a problem are reading the same text.
  - 3. The error never shows a raw exception, a stack trace, or a bare code as its main text.
  - 4. A code is available in a details line for support, and the details line is reachable by keyboard.
  - 5. The action is a real route, such as retry or make room, and never a dead end.
  - 6. An error that repeats shows the count and one action, rather than a new dialog per occurrence.
  - 7. The error text is in the language files and reviewed as copy, not written inline at the call site.
- **Data:** an error copy table keyed by code.
- **API and events:** the vault error codes map to copy entries.
- **UI:** The error component with the details line.
- **Repo placement:** `packages/core/src/vault/error-copy.ts` (new).
- **Dependencies:** ENC-130, ENC-421.
- **Acceptance:**
  - [ ] Every error has the three parts.
  - [ ] Announced and shown text match.
  - [ ] No raw exception or bare code as main text.
  - [ ] The details line is keyboard reachable.
  - [ ] The action is a real route.
  - [ ] Repeats show a count.
  - [ ] Copy lives in the language files.
- **Test plan:** a copy table test over every code, an announcement match test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/vault-accessibility.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: no vault error copy table exists: `packages/core/src/vault/error-copy.ts` is absent. The vault copy that does exist lives in `packages/core/src/i18n/catalogs/lanes/l5-security-vault.ts`, keyed for the screens, not as an actionable error table.
- **Arabic and RTL:** Each part is a separate sentence so the order survives translation.

### ENC-426 Large text and zoom

- **Parent / sub-features:** parent ENC-420
- **What it does:** The vault works at the largest platform text size and at 200 percent browser zoom without losing a control.
- **Rules and edge cases:**
  - 1. The item view reflows at 200 percent zoom with no horizontal scrolling for text content.
  - 2. The unlock screen keeps every control visible at the largest text size, and the PIN pad scrolls as a unit rather than clipping.
  - 3. Text is never rendered inside an image, so it scales with the platform setting.
  - 4. The minimum body text size is the platform's default, and no vault text is smaller than the platform's smallest caption size.
  - 5. A table in an item scrolls horizontally as a whole with a visible scrollbar, rather than breaking its cells.
  - 6. The layout test renders at 200 percent and at the largest text size and asserts no clipped control.
  - 7. An icon that carries meaning has a text label next to it, so a person at large text does not have to infer from a glyph.
- **Data:** none new.
- **API and events:** none.
- **UI:** The reflow rules and the labelled icons.
- **Repo placement:** `apps/web/src/components/vault/layout.ts` (new).
- **Dependencies:** ENC-423, ENC-420.
- **Acceptance:**
  - [ ] Reflow at 200 percent with no horizontal scroll for text.
  - [ ] The unlock screen keeps all controls.
  - [ ] No text in images.
  - [ ] No text below the smallest caption size.
  - [ ] Tables scroll as a whole.
  - [ ] The layout test runs at both sizes.
  - [ ] Meaningful icons have labels.
- **Test plan:** a render test at both sizes, a scroll behaviour test for tables.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/vault-accessibility.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no large text or zoom rule for the vault.
- **Arabic and RTL:** The reflow rules apply the same way in right to left, with scrollbars mirrored.

### ENC-427 Screen protection and assistive technology

- **Parent / sub-features:** parent ENC-420; children ENC-100
- **What it does:** Screen protection must not lock out the assistive tools a person depends on, and where it does, the person is told before they choose it.
- **Rules and edge cases:**
  - 1. The screen protection setting states which assistive features it affects on each platform, in the settings text and not only in a help page.
  - 2. A person using a screen reader gets a warning before enabling a setting that would block it, with the choice to keep the vault usable instead.
  - 3. The vault never blocks the platform's screen reader outright; where the platform ties blocking to a secure flag, the vault uses the flag and the warning covers it.
  - 4. A person can turn protection off for the current session only, and the choice reverts at the next unlock.
  - 5. The settings page lists the current protection state per platform with one line each.
  - 6. The vault's own text is available to the screen reader in the settings page, so a person can read about the tradeoff before deciding.
  - 7. The default is protection on, with the warning shown once at first run.
- **Data:** a per device protection setting and a session only flag.
- **API and events:** none.
- **UI:** The protection setting with the platform lines and the first run warning.
- **Repo placement:** `apps/web/src/app/settings/vault-protection.tsx` (new).
- **Dependencies:** ENC-100, ENC-420, ENC-110.
- **Acceptance:**
  - [ ] The settings text names affected assistive features per platform.
  - [ ] The warning comes before enabling.
  - [ ] No outright screen reader block beyond the platform flag.
  - [ ] Session only off exists and reverts.
  - [ ] The current state is listed per platform.
  - [ ] The settings text is readable by the screen reader.
  - [ ] Protection is on by default with a first run warning.
- **Test plan:** a settings text review, a first run warning test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/vault-accessibility.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no settings page for vault protection; `apps/web/app/settings/` holds deletions, developer, devices, log-redaction and platform-intake.
- **Arabic and RTL:** The settings lines are per language and the platform names stay in Latin script.

### ENC-428 Testing with people who use the tools

- **Parent / sub-features:** parent ENC-420
- **What it does:** The vault's accessibility claims are checked with people who use screen readers and switch access, on a schedule, and the results are recorded.
- **Rules and edge cases:**
  - 1. Each release candidate gets a session with at least two external testers, one screen reader user and one switch or keyboard only user.
  - 2. The session covers unlock, open an item, save, make room, and sign out, which are the five flows the vault cannot avoid.
  - 3. Findings are recorded with the flow, the platform, the tool, and a severity, in the repo rather than a private document.
  - 4. A blocking finding, one that stops a flow entirely, blocks the release.
  - 5. The session notes never include real item content, and testers use a generated vault.
  - 6. The testers are paid for their time, and the payment is recorded as a normal cost rather than a favour.
  - 7. The findings list is reviewed at the same time as the evidence library review, so the claims and the checks stay in step (PRM-499).
- **Data:** a findings list in the repo with the four fields.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `docs/product-spec/27-encryption-private-vault/accessibility-findings.md` (new).
- **Dependencies:** ENC-420, PRM-499.
- **Acceptance:**
  - [ ] Two external testers per release candidate.
  - [ ] The five flows are covered.
  - [ ] Findings carry the four fields and live in the repo.
  - [ ] A blocking finding blocks the release.
  - [ ] No real content is used.
  - [ ] Testers are paid and it is recorded.
  - [ ] The findings are reviewed with the evidence library.
- **Test plan:** a release checklist item, a findings fixture review.
- **Sources:** our design.
- **Baseline:** `[~]` an accessibility test area exists and holds nothing about the vault: `apps/web/playwright.a11y-dev.config.ts`, and accessibility tests in `apps/web/tests/` (`a11y-compliance.test.ts`, `a11y-contract.test.ts`, `a11y/static-rules.test.ts`); there is no findings record for vault testing with assistive technology.
- **Arabic and RTL:** Findings are recorded in English and the tester's own words are quoted as given.

### ENC-429 What these rules cannot promise

- **Parent / sub-features:** parent ENC-420
- **What it does:** The limits of the vault's accessibility work are stated, because a lock screen is a constrained place.
- **Rules and edge cases:**
  - 1. The vault cannot make a platform's own authentication dialog accessible; that is the platform's surface and its responsibility.
  - 2. The vault cannot guarantee a screen reader reads a page the platform has marked secure, and the protection setting warns about that trade.
  - 3. The vault cannot promise the same experience on an old platform version that lacks the accessibility APIs, and the supported versions are listed.
  - 4. The vault cannot test every screen reader and switch device, so the supported set is named and others are best effort.
  - 5. The vault cannot make an encrypted item readable to a tool that requires plaintext in a place the vault does not control.
  - 6. The vault cannot compensate for a device setting that disables announcements system wide.
  - 7. No accessibility change weakens encryption or screen protection, and a conflict between access and a security rule resolves for the security rule with a recorded decision and the warning text updated.
- **Data:** a supported platform and tool list.
- **API and events:** none.
- **UI:** The supported list in the settings help.
- **Repo placement:** `apps/web/src/app/settings/vault-protection.tsx` (new).
- **Dependencies:** ENC-420, ENC-427, ENC-428.
- **Acceptance:**
  - [ ] The platform dialog limit is stated.
  - [ ] The secure page limit is stated with the warning.
  - [ ] Old platform versions are named as unsupported.
  - [ ] The supported tool set is listed.
  - [ ] The plaintext tool limit is stated.
  - [ ] The system wide setting case is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a supported list test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no rule is shipped, so none is qualified.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
