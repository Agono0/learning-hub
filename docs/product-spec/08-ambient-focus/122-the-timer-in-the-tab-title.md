# 08.122 Ambient focus: the timer in the tab's title

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The app's shell is `apps/web/app/layout.tsx`. A session's time is AMB-11700 and the browser tab's own title is DSG-11004.

### AMB-12200 A running session's time in the tab

- **Parent / sub-features:** child of AMB-5000, children AMB-12200.1 (the figure), AMB-12200.2 (the app's name), AMB-12200.3 (limits)
- **What it does:** Puts a running session's time where a user can see it from another tab, without changing the app's name.
- **Rules and edge cases:**
  - 1. A running session shows its time in the tab's title and the app never shows the figure twice in one title.
  - 2. The app's own name stays in the title beside the time and the app never replaces it.
  - 3. The figure follows the rule in AMB-11700 and the app never shows a figure behind the clock.
  - 4. The app never shows the scene's name in the title, on the rule in AMB-11401.
  - 5. The title never carries a mark for a paused session, since a session is never paused, on the rule in AMB-11500.
  - 6. A session that ends leaves the app's own name alone in the title and the app never shows a zero.
  - 7. The app never shows a break's time in the title.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the tab.
- **Repo placement:** app shell.
- **Dependencies:** AMB-5000.
- **Acceptance:**
  - [ ] Time in the title.
  - [ ] App name kept.
  - [ ] Figure from the clock.
  - [ ] No zero after the end.
  - [ ] Break not shown.
- **Test plan:** unit (title text during and after a session), visual check of the tab.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/app/layout.tsx` sets the app's own title at commit 37105ab and nothing writes a session's time into it.
- **Arabic and RTL:** The title follows the device's direction.

### AMB-12201 A title on a narrow tab

- **Parent / sub-features:** child of AMB-12200, children AMB-12201.1 (the cut), AMB-12201.2 (the order), AMB-12201.3 (limits)
- **What it does:** Keeps the time readable when the tab is too narrow for the whole title.
- **Rules and edge cases:**
  - 1. A narrow tab cuts the app's own name and keeps the time, and the app never cuts the figure.
  - 2. The time sits after the app's name and the app never puts it first.
  - 3. A tab too narrow for the figure still shows the app's own name and the app never shows a partial figure.
  - 4. The app never shortens a figure to fit and never rounds it.
  - 5. A title in Arabic cuts at the same end and keeps the figure where the language puts it.
  - 6. The app never adds a mark of its own to the title.
  - 7. The app never shows two figures in one title, on the rule in AMB-12200.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the tab.
- **Repo placement:** app shell.
- **Dependencies:** AMB-12200.
- **Acceptance:**
  - [ ] Name cut before the figure.
  - [ ] Figure after the name.
  - [ ] Never partial.
  - [ ] No rounding.
  - [ ] One figure only.
- **Test plan:** visual check with a narrow tab and an Arabic title.
- **Sources:** our design.
- **Baseline:** `[ ]` no title rule exists at commit 37105ab.
- **Arabic and RTL:** This entry covers the direction case.

### AMB-12202 A title while the session screen is closed

- **Parent / sub-features:** child of AMB-12200, children AMB-12202.1 (the tab), AMB-12202.2 (returning), AMB-12202.3 (limits)
- **What it does:** Keeps the time in the title while a user works on another screen of the app.
- **Rules and edge cases:**
  - 1. A user on another screen of the app still sees the session's time in the title.
  - 2. The app never shows the figure on a screen that has nothing to do with the session.
  - 3. Returning to the session screen shows the same figure as the title, on the rule in AMB-11700.
  - 4. The app never resets the title when a user moves between screens.
  - 5. A session ended on another screen clears the title at once.
  - 6. The app never keeps a title from a session that is over.
  - 7. The app never shows the figure in a second place on the screen itself.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the tab.
- **Repo placement:** app shell.
- **Dependencies:** AMB-12200.
- **Acceptance:**
  - [ ] Figure on every screen while running.
  - [ ] Same figure as the session screen.
  - [ ] Title not reset.
  - [ ] Cleared at once.
  - [ ] Not shown twice.
- **Test plan:** unit (title across screens), visual check.
- **Sources:** our design.
- **Baseline:** `[ ]` `apps/web/app/layout.tsx` sets one title for the app at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-12203 A title on a phone's own tab strip

- **Parent / sub-features:** child of AMB-12200, children AMB-12203.1 (the strip), AMB-12203.2 (the words), AMB-12203.3 (limits)
- **What it does:** Keeps the figure out of a phone's tab strip where it would be cut to nothing.
- **Rules and edge cases:**
  - 1. A phone's tab strip shows the app's own name and the app never relies on the figure being visible there.
  - 2. The app never puts the figure alone in the title and never drops the name to make room.
  - 3. The app never shows the figure in a phone's own notification.
  - 4. The app never asks the phone for a badge with the figure.
  - 5. A phone that shows no tab strip leaves the session screen as the only place for the figure, on the rule in AMB-11401.
  - 6. The app never changes the phone's own display of a tab.
  - 7. The app never counts how often the figure was seen.
- **Data:** sessions.
- **API and events:** none.
- **UI:** the tab, phone.
- **Repo placement:** app shell.
- **Dependencies:** AMB-12200.
- **Acceptance:**
  - [ ] Name kept in the strip.
  - [ ] Figure never alone.
  - [ ] No notification.
  - [ ] No badge.
  - [ ] No counts.
- **Test plan:** visual check on a phone, check no badge call.
- **Sources:** our design.
- **Baseline:** `[ ]` no badge or notification path exists for a session at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### AMB-12204 What the title never becomes

- **Parent / sub-features:** child of AMB-12200, children AMB-12204.1 (no counts), AMB-12204.2 (no scene), AMB-12204.3 (limits)
- **What it does:** Keeps the title a quiet figure and not a place for the app's own messages.
- **Rules and edge cases:**
  - 1. The title never carries a message and never flashes.
  - 2. The title never carries a count of sessions or of days.
  - 3. The title never carries a scene's name or a volume.
  - 4. The app never animates the title.
  - 5. The app never changes the title for a habit or a page.
  - 6. The app never puts the title in a shared page's own title, on the rule in DSG-11004.
  - 7. The help states in one sentence that a running session's time shows in the tab.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** AMB-12200.
- **Acceptance:**
  - [ ] No messages.
  - [ ] No counts.
  - [ ] No scene name.
  - [ ] No animation.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check the title text in three states.
- **Sources:** our design.
- **Baseline:** `[ ]` no title rule exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
