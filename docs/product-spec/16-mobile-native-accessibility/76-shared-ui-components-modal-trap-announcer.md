# 16.76 Shared UI components: modal, focus trap, announcer, banner

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries record how the shared web components behave today and the gaps against the accessibility rules, grounded in `apps/web/src/ui/Modal.tsx`, `FocusTrap.tsx`, `LiveAnnouncer.tsx` and `OfflineBanner.tsx` (all read in full). Core accessibility is 16.1.

### UIC-001 Modal dialog behavior

- **Parent / sub-features:** UIC-000 shared interface components. Children UIC-002, UIC-003.
- **What it does:** The shared modal already has most dialog semantics; this entry records them and lists the gaps against the destructive action pattern.
- **Rules and edge cases:**
  1. Verified in `apps/web/src/ui/Modal.tsx`: renders nothing when `open` is false; panel has `role` 'dialog' or 'alertdialog' (prop, default dialog), `aria-modal="true"`, `aria-labelledby` the title id, and `aria-describedby` only when a description exists; ids come from `useId`.
  2. Verified: the header has an `h2` title and an icon button labelled 'Close dialog' (44 pixel target per the component comment); the body scroll is locked by setting `document.body.style.overflow = 'hidden'` and restored on close.
  3. Verified: a backdrop click calls `onClose`; the backdrop is `aria-hidden`.
  4. Verified: Escape calls `onClose` through `FocusTrap` (UIC-002).
  5. Gap 1: initial focus always goes to the Close button (`initialFocusRef={closeButtonRef}`), so an alertdialog for a permanent delete starts focus on Close, not on Cancel; the destructive pattern (CNF-001) needs focus on Cancel. Proposal: new prop `initialFocus` ref passed through.
  6. Gap 2: the Close label is English only; new prop `closeLabel` with the translated text.
  7. Gap 3: a backdrop click on an alertdialog should not close it, because a stray click would dismiss a confirm; proposal: ignore backdrop clicks when `role` is alertdialog.
  8. Gap 4: the rest of the page is not made inert, so a screen reader virtual cursor can leave the dialog on some platforms; proposal: set `inert` on the app root while open.
- **Data:** No data. Props (verified): `open, onClose, title, description?, children, footer?, size (sm md lg xl), role, className`.
- **API and events:** No API. Proposed new props: `initialFocus`, `closeLabel`, `dismissOnBackdrop`.
- **UI:** A centered panel with title, optional description, body, optional footer; sizes max-w-md, lg, 2xl, 4xl.
- **Repo placement:** apps/web/src/ui/Modal.tsx (exists)
- **Dependencies:** UIC-002
- **Acceptance:**
  - [ ] An alertdialog for permanent delete opens with focus on Cancel.
  - [ ] A click on the backdrop of an alertdialog does not close it.
  - [ ] The Close label shows the translated text in Arabic.
  - [ ] While open the app root is inert and the body does not scroll.
  - [ ] Closing returns focus to the opener.
- **Test plan:** No test file for this component was found in `apps/web/tests` (searched by name). New component tests: `modal_has_dialog_semantics`, `modal_alertdialog_role_prop`, `modal_describedby_only_with_description`, `alertdialog_initial_focus_cancel`, `alertdialog_backdrop_click_ignored`, `modal_body_scroll_locked_and_restored`, `modal_close_label_translated`.
- **Sources:** `apps/web/src/ui/Modal.tsx` (read in full).
- **Baseline:** `[~]` dialog semantics, title and description wiring, scroll lock, Escape and backdrop close exist (`apps/web/src/ui/Modal.tsx`, verified). The four gaps are `[ ]`.
- **Arabic and RTL:** The panel mirrors in RTL; the Close button sits at the inline end (it uses `justify-between` and negative margin on the right side, which needs logical margins in RTL; unverified).

### UIC-002 Focus trap rules

- **Parent / sub-features:** UIC-001.
- **What it does:** The focus trap already wraps Tab at the edges and restores focus; this entry records its exact behavior and a few risks.
- **Rules and edge cases:**
  1. Verified in `apps/web/src/ui/FocusTrap.tsx`: while `active`, a capture phase `keydown` listener on `document` handles Escape (calls `onEscape`, stops propagation) and Tab (wraps from last to first and from first to last with Shift).
  2. Verified: the focusable list uses a selector of links with href, area, enabled inputs except hidden, select, textarea, button, iframe, object, embed, `[contenteditable]` and `[tabindex]` not equal to -1; elements with `offsetParent === null` (hidden) or a `disabled` attribute are filtered out.
  3. Verified: initial focus is set after 16 ms to `initialFocusRef` or the first focusable, else the container gets `tabindex=-1` and focus; with no focusables a Tab press is prevented.
  4. Verified: on cleanup the previously active element is focused again when `restoreFocus` is true (default).
  5. Risk 1: the listener is on `document`, so with two traps open (a modal over a modal) both handle Tab; proposal: a stack so only the top trap acts.
  6. Risk 2: `offsetParent` is null for `position: fixed` elements, so a fixed positioned button inside the trap is skipped; proposal: also test `getClientRects().length`.
  7. Risk 3: Tab wrap only runs when focus is on the first or last element; if focus is on the container itself or outside, Tab is not captured; proposal: if `document.activeElement` is outside the container, move focus to the first element.
  8. Risk 4: `onEscape` is in the effect dependency list, so a new function on every render restarts the trap and refocuses; callers must memoize it (`useCallback`).
- **Data:** No data. Props (verified): `children, active, onEscape, initialFocusRef, restoreFocus, className, as`.
- **API and events:** No API.
- **UI:** No visible UI; behavior only.
- **Repo placement:** apps/web/src/ui/FocusTrap.tsx (exists)
- **Dependencies:** LNS-001
- **Acceptance:**
  - [ ] Tab on the last element goes to the first; Shift+Tab on the first goes to the last.
  - [ ] Escape calls `onEscape` once and does not reach other handlers.
  - [ ] A fixed positioned button inside the trap is reachable.
  - [ ] With a nested trap only the top one wraps focus.
  - [ ] Focus returns to the opener on close.
- **Test plan:** No test file for this component was found in `apps/web/tests` (searched by name). New: `tab_wraps_last_to_first`, `shift_tab_wraps_first_to_last`, `escape_calls_once_stops_propagation`, `no_focusables_tab_prevented`, `container_focused_when_empty`, `fixed_button_included_after_fix`, `nested_traps_only_top_acts_after_fix`, `unmemoized_onEscape_does_not_refocus_after_fix`, `restore_focus_on_unmount`.
- **Sources:** `apps/web/src/ui/FocusTrap.tsx` (read in full).
- **Baseline:** `[x]` the trap with wrapping, Escape and focus restore exists (`apps/web/src/ui/FocusTrap.tsx`, verified). The four risks are `[ ]` fixes.
- **Arabic and RTL:** Tab order follows DOM order so it is the same in RTL.

### UIC-003 Live announcer and offline banner

- **Parent / sub-features:** UIC-001.
- **What it does:** Two existing shared pieces tell users about changes: the live announcer for spoken messages and the offline banner for connection state.
- **Rules and edge cases:**
  1. Verified in `apps/web/src/ui/LiveAnnouncer.tsx`: `LiveAnnouncerProvider` renders two hidden regions, `#a11y-live-polite` with role status and `aria-live=polite`, and `#a11y-live-assertive` with role alert; both are `aria-atomic=true`; `announce(message, priority = 'polite')` trims the text, ignores empty text, clears the region and sets the text 20 ms later so the same message twice is read twice.
  2. Verified: `useAnnounce()` outside the provider falls back to a single `#a11y-live-fallback` polite element added to the body; `LiveRegion` announces its `message` on change.
  3. Closed: the provider announces through the core queue in `packages/core/src/a11y/wcag.ts` with the numbers spec 16/52 rules 2 to 4 name (dedupe window 1500 ms, max queue 20, history 50), so the rules are the same on every surface. `apps/web/src/ui/live-announcer-queue.ts` is the seam and `apps/web/tests/live-announcer-queue.test.ts` pins the numbers.
  4. Verified in `apps/web/src/ui/OfflineBanner.tsx`: renders nothing online; offline shows a `role="status"` banner with the text 'You're offline. Saved data still works, changes that need the server will show an error until you reconnect.' and a 44 pixel dismiss button labelled 'Dismiss offline notice'; dismissal lasts until the next online transition.
  5. Verified: it follows `navigator.onLine` plus the `online` and `offline` events and mounts after hydration.
  6. Gap: the text is English only and hard coded; `navigator.onLine` can be true on a network without internet, so the banner is shown only for the offline state and API failures still need PWS-004.
  7. Rule: when the banner appears it also calls `announce` once with its message (proposal), so users of screen readers who are not on that part of the page hear it.
- **Data:** No data. Hidden regions with ids above (verified).
- **API and events:** `announce`, `useAnnounce`, `LiveRegion`; events `online`, `offline` (verified).
- **UI:** A hidden live region pair and a calm banner with icon, text and dismiss.
- **Repo placement:** apps/web/src/ui/LiveAnnouncer.tsx, apps/web/src/ui/OfflineBanner.tsx (exist)
- **Dependencies:** PWS-004, LNS-001
- **Acceptance:**
  - [ ] The same text sent twice inside the dedupe window is spoken once, and again after the window. If a repeat must reach the user inside the window, the message has to differ or the queue has to escalate it; silently speaking it twice is not the mechanism.
  - [ ] Empty or space only text is ignored.
  - [ ] Going offline shows the banner and one announcement; dismissing hides it until the next drop.
  - [ ] Coming online hides the banner and resets dismissal.
  - [ ] The banner and dismiss label show in Arabic.
- **Test plan:** No test file for this component was found in `apps/web/tests` (searched by name). New: `announce_same_text_twice_clears_first`, `announce_empty_ignored`, `polite_region_role_status`, `assertive_region_role_alert`, `fallback_region_created_outside_provider`, `banner_hidden_online`, `banner_shown_offline_and_dismissed`, `banner_returns_after_new_drop`, `banner_announces_once_after_fix`.
- **Sources:** `apps/web/src/ui/LiveAnnouncer.tsx` and `apps/web/src/ui/OfflineBanner.tsx` (read in full).
- **Baseline:** `[x]` announcer and banner exist (`apps/web/src/ui/LiveAnnouncer.tsx`, `apps/web/src/ui/OfflineBanner.tsx`, verified). Queue rules, translation and the banner announcement are `[ ]`.
- **Arabic and RTL:** Both texts need Arabic versions; the banner row mirrors in RTL.
