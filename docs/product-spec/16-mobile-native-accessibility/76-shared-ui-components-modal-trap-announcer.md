# 16.76 Shared UI components: modal, focus trap, announcer, banner

**Status:** reachable - `apps/web/src/lib/control-a11y.ts` exists and the import graph reaches it; `apps/web/tests/control-a11y.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries record how the shared web components behave today and the gaps against the accessibility rules, grounded in `apps/web/src/ui/Modal.tsx`, `FocusTrap.tsx`, `LiveAnnouncer.tsx` and `OfflineBanner.tsx` (all read in full). Core accessibility is 16.1.

### UIC-001 Modal dialog behavior

- **Parent / sub-features:** UIC-000 shared interface components. Children UIC-002, UIC-003.
- **What it does:** The shared modal already has most dialog semantics; this entry records them and lists the gaps against the destructive action pattern.
- **Rules and edge cases:**
  1. Verified in `apps/web/src/ui/Modal.tsx`: renders nothing when `open` is false; panel has `role` 'dialog' or 'alertdialog' (prop, default dialog), `aria-modal="true"`, `aria-labelledby` the title id, and `aria-describedby` only when a description exists; ids come from `useId`.
  2. Verified: the header has an `h2` title and an icon button labelled 'Close dialog' (44 pixel target per the component comment); the body scroll is locked by setting `document.body.style.overflow = 'hidden'` and restored on close.
  3. Verified: a backdrop click calls `onClose`; the backdrop is `aria-hidden`.
  4. Verified: Escape calls `onClose` through `FocusTrap` (UIC-002).
  5. Filled, not a gap: initial focus is caller-controlled. `initialFocusRef` is a prop (`apps/web/src/ui/Modal.tsx:37`) and is passed to the trap at `:105`, defaulting to the Close button when the caller supplies nothing, so an alertdialog can start on Cancel.
  6. Filled: the Close label is caller-supplied. `closeLabel` is a prop (`apps/web/src/ui/Modal.tsx:31`), defaults to 'Close dialog' at `:71`, and reaches the icon button at `:135`.
  7. Filled: a backdrop click does not dismiss an alertdialog unless the caller opts in. `dismissOnBackdrop` (`apps/web/src/ui/Modal.tsx:39`) is applied at `:97` through `backdropDismisses` (`apps/web/src/lib/control-a11y.ts:49-54`), which returns false for an alertdialog unless the prop says otherwise.
  8. Still a gap: the rest of the page is not made inert, so a screen-reader virtual cursor can leave the dialog on some platforms. Nothing in `apps/web/src/ui/Modal.tsx` sets `inert`; `apps/web/src/ui/FocusTrap.tsx:23` only filters elements that are already inside an inert or hidden ancestor.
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
- **Test plan:** Tests exist. `apps/web/tests/overlay-accessibility.test.ts:51` covers the modal name, the localized close label and RTL; `apps/web/tests/modal-dialog.test.ts` covers dialog and alertdialog roles, `aria-modal`, a description only when one exists, the close label, nothing rendered while closed, and the backdrop refusal (mutation-verified: removing the alertdialog branch fails the suite). Still unpinned: initial focus on Cancel, the inert root, and the scroll-lock restore.
- **Sources:** `apps/web/src/ui/Modal.tsx` (read in full).
- **Baseline:** `[x]` dialog semantics, title and description wiring, scroll lock, Escape and backdrop close exist (`apps/web/src/ui/Modal.tsx`, verified). Of the four recorded gaps, three are filled and were never gaps on this tree - initial focus (`:37`, `:105`), close label (`:31`, `:71`, `:135`) and the alertdialog backdrop refusal (`:39`, `:97`, `apps/web/src/lib/control-a11y.ts:49-54`). One remains: `[ ]` the app root is not inert while the dialog is open.
- **Arabic and RTL:** The panel mirrors in RTL; the Close button sits at the inline end (it uses `justify-between` and negative margin on the right side, which needs logical margins in RTL; unverified).

### UIC-002 Focus trap rules

- **Parent / sub-features:** UIC-001.
- **What it does:** The focus trap already wraps Tab at the edges and restores focus; this entry records its exact behavior and a few risks.
- **Rules and edge cases:**
  1. Verified in `apps/web/src/ui/FocusTrap.tsx`: while `active`, a capture phase `keydown` listener on `document` handles Escape (calls `onEscape`, stops propagation) and Tab (wraps from last to first and from first to last with Shift).
  2. Verified: the focusable list uses a selector of links with href, area, enabled inputs except hidden, select, textarea, button, iframe, object, embed, `[contenteditable]` and `[tabindex]` not equal to -1; elements with `offsetParent === null` (hidden) or a `disabled` attribute are filtered out.
  3. Verified: initial focus is set after 16 ms to `initialFocusRef` or the first focusable, else the container gets `tabindex=-1` and focus; with no focusables a Tab press is prevented.
  4. Verified: on cleanup the previously active element is focused again when `restoreFocus` is true (default).
  5. Filled: the listener is on `document`, but a trap stack decides who acts. Each trap registers with `ownFocusTrap(doc)` and every handler returns early unless `owner.isTop()` (`apps/web/src/ui/FocusTrap.tsx:59`, `:62`, `:90`, `:97`), so with two traps open only the top one wraps focus. Covered by `apps/web/tests/overlay-accessibility.test.ts:20`.
  6. Filled: the focusable filter no longer uses `offsetParent`. It tests `element.getClientRects().length > 0` and a computed `visibility` of anything but hidden (`apps/web/src/ui/FocusTrap.tsx:24-25`), so a fixed-positioned button inside the trap is reachable.
  7. Filled: Tab is captured when focus is outside the container, on the container itself, or on the first or last element - the condition at `apps/web/src/ui/FocusTrap.tsx:85-88` covers all three and focuses the first or last candidate. A `focusin` listener (`:92-94`) also pulls focus back inside while the trap is top.
  8. Filled: callers do not need to memoize. The effect depends only on `[active]` (`apps/web/src/ui/FocusTrap.tsx:108`); callbacks are read through a `latest` ref updated on every render (`:40-41`), so a new `onEscape` does not restart the trap or replay initial focus.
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
- **Baseline:** `[x]` the trap with wrapping, Escape and focus restore exists (`apps/web/src/ui/FocusTrap.tsx`, verified). All four recorded risks are already fixed on this tree - the trap stack (`:59`, `:62`, `:90`, `:97`), `getClientRects()` instead of `offsetParent` (`:24`), Tab capture when focus is outside or on the container (`:85-88`), and callbacks through a `latest` ref with `[active]` as the only dependency (`:40-41`, `:108`). The entry's four `[ ]` items were stale.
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
