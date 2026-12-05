# 16.53 Focus order and landmarks

**Status:** reachable - `apps/web/src/components/AppShell.tsx` exists and the import graph reaches it; `packages/core/tests/a11y-page-rules.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. These entries cover landmarks, headings, skip links and focus order rules. Core accessibility is 16.1.

### TRF-001 Landmarks per screen

- **Parent / sub-features:** TRF-000 focus order. Children TRF-002 to TRF-008.
- **What it does:** Landmarks per screen, from the real app shell. The shell is mostly right; the gaps are names and one shared header.
- **Rules and edge cases:**
  1. Verified in `AppShell.tsx`: one `<main id="main-content" tabIndex={-1}>` wraps all page content (the only `<main` in `apps/web/app` is not duplicated by pages: grep found 1), so every route has exactly one main landmark.
  2. Verified: three layouts exist and each is hidden by CSS classes at the other widths: the sidebar (`<aside>`, 240 px, large screens, with `<nav aria-label="Main">`), the rail (`<aside>`, 64 px, medium screens, with a second `<nav aria-label="Main">`) and the phone chrome (`<header>` below the medium breakpoint plus a fixed bottom `<nav aria-label="Primary">` with 5 items); a menu sheet has `<nav aria-label="All sections">`.
  3. Verified: two navigation landmarks share the name 'Main' (sidebar and rail); they are never visible together, so a screen reader sees one at a time (display none removes it), but the name is not unique in the source. Rule: keep the same name only while exactly one is rendered; a test asserts that at each width the visible navigation landmarks have distinct names.
  4. Verified: the phone `<header>` is a banner landmark only if it is a direct child of body; here it is inside a div, so it may not expose a banner role (browser rule; unverified on a real reader). Rule: add `role="banner"` explicitly or accept no banner; the desktop shells have no header element at all.
  5. Verified: no `<footer>` or contentinfo landmark in the shell; the offline banner, update prompt, storage warning and permission nudge sit inside main above the page, so a screen reader reads 4 status blocks before the page heading on a bad day. Rule: these live in a region `role="region" aria-label="Notices"` and the page `h1` stays first in main order when no notice is active.
  6. Rule: a bottom nav with 5 items (`grid-cols-5`) keeps `aria-current="page"` on the active item (the active test is `isActive(pathname, href)`; the attribute itself was not checked here, unverified).
  7. Rule: the number of landmarks of each kind on every route is checked by a test: exactly 1 main, at most 1 visible banner, navigation landmarks each with a distinct name.
- **Data:** No stored data; the navigation model `NAV` and `PRIMARY_NAV_ITEMS` in the shell.
- **API and events:** None.
- **UI:** Skip link, one main, named navigation landmarks, a Notices region.
- **Repo placement:** `packages/core/src/focus/landmarks.ts` (new), tests `packages/core/tests/landmarks.test.ts` (new)
- **Dependencies:** SDB-001
- **Acceptance:**
  - [ ] Every route has exactly 1 main landmark.
  - [ ] At each of 3 widths the visible navigation landmarks have distinct names.
  - [ ] The notices block is a named region and does not come between the skip link target and the page heading when empty.
  - [ ] The bottom navigation marks the current page with `aria-current`.
  - [ ] The count of main elements in `apps/web/app` stays 1.
- **Test plan:** Tests (new, `apps/web/tests/landmarks.test.tsx`; none by that name): `one_main_per_route` (render 5 sample pages with the shell), `main_has_id_main_content_and_tabindex_minus_1`, `visible_nav_names_distinct_at_390px` (Primary and All sections only), `visible_nav_names_distinct_at_768px` (Main), `visible_nav_names_distinct_at_1280px`, `banner_present_on_phone_header`, `notices_region_named`, `no_empty_notices_region_in_tree`, `aria_current_on_active_item`, `main_count_in_app_dir_is_1` (grep ratchet).
- **Sources:** `apps/web/src/components/AppShell.tsx` (the skip link at line 660, `main-content` at 675, `LiveAnnouncerProvider` at 655 and 688), `apps/web/app/globals.css` (lines 600 to 612), `apps/web/src/ui/PageHeader.tsx` (line 18) and grep counts over `apps/web/app` and `apps/web/src`.
- **Baseline:** `[~]` one main, named navigation landmarks and the skip target exist (verified by reading, not run); distinct names proof, banner, the notices region and `aria-current` proof are `[ ]`.
- **Arabic and RTL:** Landmark names ('Main', 'Primary', 'All sections') are English strings in the shell and need Arabic; in right to left the sidebar and rail sit on the right and the reading order stays main after navigation.

### TRF-002 Heading structure

- **Parent / sub-features:** TRF-001.
- **What it does:** Headings form a logical outline with no skipped levels.
- **Rules and edge cases:**
  1. One h1 per screen.
  2. Levels not skipped.
  3. Headings are real headings, not styled text.
  4. Document reader headings come from content.
  5. Lint rule.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/focus/headings.ts` (new), tests `packages/core/tests/headings.test.ts` (new)
- **Dependencies:** TRF-001
- **Acceptance:**
  - [ ] Lint passes.
  - [ ] Outline matches.
- **Test plan:** Lint and manual.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TRF-003 Skip links and shortcuts to regions

- **Parent / sub-features:** TRF-001.
- **What it does:** Skip links and region shortcuts. One skip link exists; there is no skip to the page's own sections.
- **Rules and edge cases:**
  1. Verified in `AppShell.tsx`: the first element in the shell is an anchor 'Skip to content' with `href="#main-content"`; it is visually hidden until focused (`sr-only` and a focus-visible style that shows it fixed at 16 px from the top left with a z-index of 50).
  2. Verified: the target is `<main id="main-content" tabIndex={-1}>`, so following the link moves focus into main (a hash jump to a non focusable element would not); no script is needed.
  3. Verified: only one skip link exists; the sidebar has a long list (the `NAV` sections), so a keyboard user passes through every item to reach the main controls again on each page after leaving main; there is no 'Skip to navigation' or 'Skip to page actions'.
  4. Verified: the skip link text is English only and the left position is physical (`left-4`), so in right to left it appears on the left, away from the start edge (proposal: use `start-4`).
  5. Rule: add a second link 'Skip to navigation' shown in the same way that targets the active nav landmark (id `main-nav`), so users can reach the menu from the page without going back through the browser start.
  6. Rule: on a route change the app moves focus to the page `h1` (tabindex -1) and announces its text, so a keyboard user is not left on a link that no longer exists; check this for client side navigation (not verified; the shell reads `usePathname` twice but no focus call was found in the shell, `grep focus()` found none).
  7. Rule: long pages with a table of contents or tabs offer a 'Skip to <section>' link that is the first stop inside the page.
  8. Rule: the skip link must be visible at 3 to 1 contrast against any page background (it has its own surface; the exact colors were not measured).
- **Data:** No stored data.
- **API and events:** None.
- **UI:** Skip link at the very start; second link for navigation; focus on the page heading after navigation.
- **Repo placement:** `packages/core/src/focus/skip.ts` (new), tests `packages/core/tests/skip.test.ts` (new)
- **Dependencies:** KYB-001
- **Acceptance:**
  - [ ] The first Tab stop on any page is 'Skip to content' and Enter moves focus into main.
  - [ ] A second link reaches the navigation landmark.
  - [ ] After navigating by link, focus is on the page h1 and its text is announced.
  - [ ] In right to left the link appears at the right.
  - [ ] The link is visible only when focused.
- **Test plan:** Tests (new): `skip_link_is_first_tabbable`, `skip_link_target_has_tabindex_minus_1`, `skip_link_hidden_until_focus` (computed style), `enter_on_skip_moves_focus_to_main`, `skip_to_nav_exists_after_change`, `route_change_focuses_h1` (fails today, none found), `route_change_announces_title`, `skip_link_position_start_in_rtl`, `skip_link_text_translated`.
- **Sources:** `apps/web/src/components/AppShell.tsx` (the skip link at line 660, `main-content` at 675, `LiveAnnouncerProvider` at 655 and 688), `apps/web/app/globals.css` (lines 600 to 612), `apps/web/src/ui/PageHeader.tsx` (line 18) and grep counts over `apps/web/app` and `apps/web/src`.
- **Baseline:** `[~]` the skip link and focusable main exist (verified); the navigation skip link, route change focus and right to left placement are `[ ]` (no focus move on route change was found by grep, so treat it as a gap, not proven).
- **Arabic and RTL:** Skip link text needs Arabic; it uses a logical start position in right to left.

### TRF-004 Tab order rules

- **Parent / sub-features:** TRF-001.
- **What it does:** Composite widgets use one tab stop with arrow key movement (roving tabindex), no positive tabindex anywhere, and focus never gets trapped except in a modal.
- **Rules and edge cases:**
  1. Toolbars, tab lists, menus and radio groups use `createRovingTabindexState(items, {orientation, loop})` and `handleRovingKey` from `packages/core/src/a11y/wcag.ts` (verified).
  2. Disabled items are skipped by next and previous, and Home and End go to the first and last enabled item.
  3. `loop` is true for toolbars and menus, false for tab lists with a visible end.
  4. Horizontal widgets answer Left and Right; vertical ones Up and Down; `both` answers all four. In RTL the horizontal pair swaps.
  5. No element has `tabindex` greater than 0. A lint rule fails the build on it.
  6. Offscreen and hidden items are removed from the tab order (`display:none` or `inert`).
  7. A modal traps Tab inside and returns focus to the trigger on close; this is the only trap allowed (WCAG 2.1.2).
- **Data:** No table. Widget state `{items, focusedIndex, orientation, loop}` in memory.
- **API and events:** Client: `createRovingTabindexState`, `moveRovingIndex`, `handleRovingKey` (verified).
- **UI:** Focus ring on the active item (see TRF-005). The first tab into the widget lands on the last focused item.
- **Repo placement:** `packages/core/src/focus/tab.ts` (new), tests `packages/core/tests/tab.test.ts` (new)
- **Dependencies:** TRF-001
- **Acceptance:**
  - [ ] With items [A, B(disabled), C] focus on A and Next goes to C.
  - [ ] With loop on, Next at C goes to A; with loop off it stays on C.
  - [ ] Home goes to the first enabled item and End to the last enabled item.
  - [ ] In an RTL toolbar Right Arrow moves to the previous item in DOM order.
  - [ ] Lint fails on `tabindex="1"`.
  - [ ] Tab from inside a modal never leaves it; Escape closes it and returns focus to the trigger.
- **Test plan:** Existing tests cover 'skips disabled items', 'loops around boundary', 'clamps at boundary', 'navigates to first and last enabled items on Home/End' (verified in `packages/core/tests/a11y-wcag.test.ts`). New cases: `rtl_horizontal_swaps_arrows`, `hidden_item_not_in_order`, `lint_rejects_positive_tabindex`, `modal_trap_and_return_focus` in `apps/web/tests/focus.test.ts`.
- **Sources:** our design
- **Baseline:** `[~]` the roving tabindex state machine exists and is tested (`packages/core/src/a11y/wcag.ts`, verified). RTL swap, the lint rule and the modal trap are `[ ]`.
- **Arabic and RTL:** no direction-specific behavior.

### TRF-005 Focus visibility

- **Parent / sub-features:** TRF-001.
- **What it does:** Focus visibility. One global rule draws the ring; the risk is the 112 places that remove outlines.
- **Rules and edge cases:**
  1. Verified in `globals.css` (line 606): one rule covers links, buttons, `role=button`, inputs, selects, textareas, summaries and any `[tabindex]`: `outline: 2px solid var(--ac-text)` with `outline-offset: 2px`; the comment says the ring clears 3 to 1 against light and dark surfaces (a claim; not measured here, unverified).
  2. Verified: the rule uses `:where(...)` so it has zero specificity; any later class that sets `outline` or `outline-none` wins, so one stray class removes the ring.
  3. Measured by grep (2026-12-02), the earlier figure of 112 in this entry was stale: 197 lines in `apps/web/src` and `apps/web/app` contain `outline-none` or `outline-0`. Of those, 41 carried no ring on the same line and removed the ring with nothing replacing it; the other 156 replace it with a `focus-visible:ring` or a `focus:ring`.
     The 41 were fixed in the same change: 36 took `focus-visible:ring-2 focus-visible:ring-(--ac-text)` with a 2 px offset, and 5 are documented exceptions, each a panel or a canvas that hosts a focus trap or draws its own focus, so the container never takes `:focus-visible` itself: `Sheet.tsx:57`, `dialog.tsx:283`, `dropdown-menu.tsx:88`, `alert-dialog.tsx:337` (`panel-elevated` / `sheet-panel`) and `WorldCanvas.tsx:225`. One further removal sits outside that grep, in the `@apply` base rule at `globals.css:710`; the inputs that inherit it carry their own ring at the call site.
  4. Rule: a test renders each interactive primitive (`Button`, `IconButton`, `Field` inputs, `Menu` items, `Tabs`) and checks that the focused element has either the global outline of 2 px or a ring of at least 2 px with 3 to 1 contrast.
  5. Rule: the 197 lines are split into 'replaced by ring' and 'no replacement'; the second group is listed and fixed; the count of the second group is a ratchet that must reach 0. Ratchet at this change: 41, down to 5 documented exceptions as listed in rule 3. The 36 fixed sites were changed at the call site and not yet rendered individually, so the visual pass over them is open; the panel exceptions are by design, not pending.
  6. Rule: a focused element is never fully hidden by a sticky header or the bottom navigation: the scroll padding top equals the header height and the bottom padding equals the bottom nav height plus the safe area (the main area already has bottom padding of 4.5 rem plus the inset on phones, verified in `AppShell.tsx`).
  7. Rule: in the e-ink theme and forced colors mode the outline is 3 px and black or the system color (proposal).
- **Data:** No stored data; CSS variable `--ac-text`.
- **API and events:** None.
- **UI:** A 2 px ring with a 2 px gap on every focusable element.
- **Repo placement:** Real: focus-visible styling in `apps/web/src/ui/Tabs.tsx`, `apps/web/src/ui/Toggle.tsx` and `apps/web/src/ui/SkipLink.tsx`. Not built: a core ring module; nothing in `packages/core/src/a11y/page-rules.ts` is about focus.
- **Dependencies:** CLR-001
- **Acceptance:**
  - [ ] Every primitive shows a visible 2 px ring on keyboard focus.
  - [ ] The count of controls with outline removed and no ring is 0.
  - [ ] A focused field under the sticky header is scrolled into view.
  - [ ] The ring is visible in dark, light, e-ink and forced colors.
  - [ ] Mouse clicks do not show the ring (focus-visible only).
- **Test plan:** Tests (new): `button_focus_has_2px_outline`, `icon_button_focus_ring`, `field_input_focus_ring`, `menu_item_focus_ring`, `tab_focus_ring`, `outline_none_without_ring_count_is_0` (static scan, baseline unknown, to be measured from the 112), `ring_contrast_3_to_1_light`, `ring_contrast_3_to_1_dark`, `scroll_padding_clears_sticky_header` (focus the 20th field), `mouse_click_no_ring`, `forced_colors_outline_visible` (manual).
- **Sources:** `apps/web/src/components/AppShell.tsx` (the skip link at line 660, `main-content` at 675, `LiveAnnouncerProvider` at 655 and 688), `apps/web/app/globals.css` (lines 600 to 612), `apps/web/src/ui/PageHeader.tsx` (line 18) and grep counts over `apps/web/app` and `apps/web/src`.
- **Baseline:** `[x]` the global focus rule exists (verified); `[ ]` the audit of the 112 outline removals, contrast values, e-ink and forced colors, and the scroll padding proof; the count is by line and does not say how many are real violations.
- **Arabic and RTL:** No direction specific behavior; the ring is the same in right to left.

### TRF-006 Dialogs, sheets and popovers

- **Parent / sub-features:** TRF-001.
- **What it does:** Dialogs set the label, trap focus and return it on close.
- **Rules and edge cases:**
  1. Role dialog and label.
  2. Escape closes unless unsaved.
  3. Unsaved asks first.
  4. Sheets on mobile follow same rules.
  5. Stacked dialogs avoided.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/focus/dialogs.ts` (new), tests `packages/core/tests/dialogs.test.ts` (new)
- **Dependencies:** TRF-004
- **Acceptance:**
  - [ ] Focus returns.
  - [ ] Escape rule holds.
- **Test plan:** UI test.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TRF-007 Lists, tables and grids

- **Parent / sub-features:** TRF-001.
- **What it does:** Collections use the right roles and announce position and count.
- **Rules and edge cases:**
  1. Lists use list roles.
  2. Tables have headers.
  3. Grids only for 2D navigation.
  4. Position and count in labels.
  5. Virtual lists announce total.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/focus/lists.ts` (new), tests `packages/core/tests/lists.test.ts` (new)
- **Dependencies:** TRF-001
- **Acceptance:**
  - [ ] Roles correct.
  - [ ] Count announced.
- **Test plan:** Audit.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.

### TRF-008 Focus order test plan

- **Parent / sub-features:** TRF-001.
- **What it does:** A test plan covers each screen with a screen reader and keyboard.
- **Rules and edge cases:**
  1. Per screen checklist.
  2. Twice per release.
  3. Defects tagged.
  4. Results saved.
  5. Owner per area.
- **Data:** none.
- **API and events:** none.
- **UI:** a screen or setting.
- **Repo placement:** `packages/core/src/focus/plan.ts` (new), tests `packages/core/tests/plan.test.ts` (new)
- **Dependencies:** TRF-001
- **Acceptance:**
  - [ ] Checklist exists for every screen.
- **Test plan:** Process review.
- **Sources:** our design
- **Baseline:** `[ ]` nothing exists for this yet.
- **Arabic and RTL:** no direction-specific behavior.
