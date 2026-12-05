# 06.406 Page designer: the four stat cards and a level that stops at fifty

**Status:** reachable - `apps/web/src/components/dashboard/widgets.tsx` exists and the import graph reaches it; `packages/core/tests/elo-xp-journal.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The cards are `StatsWidget` and `CountUpValue` in `apps/web/src/components/dashboard/widgets.tsx` (lines 138 to 251). The level maths is `packages/core/src/xp.ts`. The data comes from `apps/web/src/server/handlers/dashboard/route.ts`. The agenda, quote, activity and insights widgets are `405-the-agenda-quote-and-activity-widgets-and-what-they-say.md`, and the review and exam widgets are `403` and `404` in this folder. All claims are a reading of the code. The level numbers below were computed by hand from the formula in `xp.ts` and nothing was run in the app.

### DSG-40600 A level bar that points at a level which does not exist

- **Parent / sub-features:** child of DSG-40500, children DSG-40600.1 (the cap), DSG-40600.2 (the bar), DSG-40600.3 (the curve)
- **What it does:** Sets what the "Total XP" card says about the level.
- **Rules and edge cases:**
  - 1. `levelFromXp` stops at `maxLevel = 50`. XP needed for level 50 is 101,333 by the formula, and for a level 51 it is 111,945. The doc comment above `xpForLevel` says "level 1 at 0 XP, about 99 at 13M", so the cap and the comment describe different games.
  - 2. At 101,333 XP and above the level stays 50. `levelProgress` does not clamp to the cap. It reads the XP needed for 51 and shows the fraction toward it, so the card says "Level 50 to 51" for a level that cannot be reached, with a bar that fills up to 111,945 and then stays full.
  - 3. Past 111,945 XP the bar is full and the label is the same forever. The card gives no sign that the person has reached the top.
  - 4. A person at 0 XP is at level 1, and the first step is 83 XP. The steps grow: level 5 at 388, level 10 at 1,154 and level 20 at 4,470. At the review reward of 2 XP, level 2 is about 42 reviews away. The numbers come from the formula and are not shown in the card.
  - 5. The card shows the bar and the label only. It does not show the XP still needed, so the goal-gradient bar has no number to aim at.
  - 6. At the cap the label reads "Level 50 (max)" and the bar is full, and XP keeps counting in the big number.
  - 7. The label shows "N XP to level L" while below the cap. The arrow in the label is a typed arrow character (it is replaced in this spec by the word "to").
- **Data:** none stored. `xpTotal` is the sum of the XP ledger.
- **API and events:** the `xpTotal` field of the dashboard response.
- **UI:** the third card, with a count-up number and a labelled bar.
- **Repo placement:** `packages/core/src/xp.ts`, `apps/web/src/components/dashboard/widgets.tsx`.
- **Dependencies:** DSG-40500, DSG-010.
- **Acceptance:**
  - [ ] The cap is stated on the card.
  - [ ] The bar at the cap is full with a "max" label.
  - [ ] The XP still needed is shown.
  - [ ] The doc comment matches the cap.
  - [ ] A test covers 101,333 and 111,946 XP.
- **Test plan:** unit (`levelProgress` at the cap and above), component test (the label at 100,000 and at 120,000 XP).
- **Sources:** `packages/core/src/xp.ts`, `apps/web/src/components/dashboard/widgets.tsx`, `apps/web/src/server/handlers/dashboard/route.ts`.
- **Baseline:** `[x]` the cap of 50, the progress read of level 51 and the label text as read, and the XP numbers computed from the formula; `[ ]` a max state, an XP needed line and a corrected comment.
- **Arabic and RTL:** The arrow in the label flips in RTL, and level numbers use locale digits. A bar fills from the start side.

### DSG-40601 A streak card with two freezes that nothing here explains

- **Parent / sub-features:** child of DSG-40600, children DSG-40601.1 (the count), DSG-40601.2 (the freezes), DSG-40601.3 (the amulet)
- **What it does:** Sets what the "Streak" card shows.
- **Rules and edge cases:**
  - 1. The big number is the current streak, followed by "/ best d" (for example "4 / 9d"). With no streak row the handler returns a default of 0, 0, two freezes and no amulet.
  - 2. The default of two freezes is written in the handler. A person who has a streak row may have another number. The card shows "N freezes" with no singular form, so one freeze reads "1 freezes".
  - 3. The hint has an eye icon and the word "amulet" when the weekend amulet is on, with no sentence about what either does. The meaning is learned elsewhere (the motivation page, not read here).
  - 4. The badge "Active" pulses while the current streak is above 0. A streak that ended yesterday and has not yet been reset by the next activity may still show as active, since the card reads the stored number. How the row updates at midnight was not read (unverified).
  - 5. The streak day is the UTC day key that the handler uses. For a person in Cairo, activity between midnight and 02:00 local time (winter) counts for the day before, so a streak can break or hold on the wrong day. The same day key is used by the agenda (405).
  - 6. The card uses a plural rule for freezes.
  - 7. The card links to the page that explains freezes and the amulet, and the hint says what a freeze does in a few words (for example "protects one missed day").
- **Data:** the `streaks` row (current, best, freezes, weekend amulet, last active date).
- **API and events:** the `streak` field of the dashboard response.
- **UI:** the second card with a badge and an icon hint.
- **Repo placement:** `apps/web/src/components/dashboard/widgets.tsx`, `apps/web/src/server/handlers/dashboard/route.ts`.
- **Dependencies:** DSG-40600.
- **Acceptance:**
  - [ ] The freeze count uses a plural rule.
  - [ ] The card explains a freeze and the amulet.
  - [ ] A lapsed streak does not show "Active".
  - [ ] The local day decides the streak.
  - [ ] A test covers one freeze and zero.
- **Test plan:** component test (freezes 0, 1 and 2, amulet on and off), manual script (log activity at 00:30 local and check the day).
- **Sources:** `apps/web/src/components/dashboard/widgets.tsx`, `apps/web/src/server/handlers/dashboard/route.ts`.
- **Baseline:** `[x]` the best-after-slash format, the default of two freezes, the unconditional plural and the badge rule as read; `[ ]` a plural rule, an explanation and the lapsed case. Midnight behavior is a reading, not run.
- **Arabic and RTL:** "4 / 9d" mixes a slash and a letter, so it needs a translated unit and a fixed number order. The Arabic plural for freezes has six forms.

### DSG-40602 A daily quest card that shows three words and a placeholder title

- **Parent / sub-features:** child of DSG-40600, children DSG-40602.1 (the state), DSG-40602.2 (the title), DSG-40602.3 (the link)
- **What it does:** Sets what the "Daily quest" card shows.
- **Rules and edge cases:**
  - 1. The card has three states: "Done" when the quest is completed, "In progress" when a quest row exists, and "Not started" when it does not. "In progress" is chosen by the existence of the row, so a quest that was generated and not touched shows "In progress" and a pulsing "Live" badge.
  - 2. The card never shows what the quest is. It links to the motivation page with "view quests".
  - 3. The handler passes the quest to the agenda with the fixed title `'daily quest'`, whatever the quest is. The agenda row therefore reads "Daily quest: daily quest" (405, DSG-40500). The real title was not read from the row here (unverified, since the row's own fields were not opened).
  - 4. The "Done" word shows twice when complete: once as the value and once as a badge.
  - 5. A quest rewards 50 XP (the `quest` entry of `XP_REWARDS`), and the card does not say so.
  - 6. The agenda row shows the real title. If the quest has none, it shows its kind.
  - 7. The card shows the reward in XP and the title in one line, and drops the second "Done".
- **Data:** the `quests` row for today.
- **API and events:** the `quest` field of the dashboard response.
- **UI:** the fourth card with a badge and a link.
- **Repo placement:** `apps/web/src/server/handlers/dashboard/route.ts`, `apps/web/src/components/dashboard/widgets.tsx`.
- **Dependencies:** DSG-40600, DSG-40500.
- **Acceptance:**
  - [ ] The agenda row has the real title.
  - [ ] The card shows the title and the reward.
  - [ ] "Done" shows once.
  - [ ] "In progress" needs a started quest.
  - [ ] A test covers the placeholder title.
- **Test plan:** unit (the dashboard handler with a quest row, check the agenda title), component test (the three states).
- **Sources:** `apps/web/src/server/handlers/dashboard/route.ts`, `apps/web/src/components/dashboard/widgets.tsx`, `packages/core/src/xp.ts`.
- **Baseline:** `[x]` the three states, the fixed title string in the handler, the doubled "Done" and the XP reward of 50 as read; `[ ]` a real title, a reward line and a started rule. The quest row's fields were not opened.
- **Arabic and RTL:** The three state words and the link are translated. The arrow in the link flips in RTL.

### DSG-40603 A "Due now" card that says Clean and Ready

- **Parent / sub-features:** child of DSG-40600, children DSG-40603.1 (the count), DSG-40603.2 (the badges), DSG-40603.3 (the link)
- **What it does:** Sets what the first card says about due cards.
- **Rules and edge cases:**
  - 1. The value is the count of cards due now, and the card has no link. The review widget (403) is the one that opens the queue. A person who taps the card gets nothing.
  - 2. The badge reads "Ready" with a pulse when the count is above 0, and "Clean" when it is 0. The two words do not share a meaning with anything else in the app. "Clean" next to "All caught up for now" says the same thing twice.
  - 3. The count comes from `getDueCardCount({ now })`. It is the count at the moment of the request, and the dashboard does not refresh on a timer here (unverified, the page's query settings were not read). A card that becomes due at 09:00 will not show until the page reloads or the window refocuses.
  - 4. The value is a plain number. It does not use the count-up (only Total XP does), so one card animates and three do not.
  - 5. The four cards sit in two columns on a phone and four on a wider screen, with equal width. The streak card's "4 / 9d" value is the widest and may wrap on two columns.
  - 6. The card is a link to the review page and shows the count only. The badge words are plain ("Due" and "Done").
  - 7. A count of zero with a first time person (no cards at all) says "All caught up", and a new person is not caught up. The state is told from "no cards yet" (a proposal that reuses the check in DSG-40403).
- **Data:** none.
- **API and events:** the `dueCount` field.
- **UI:** the first card.
- **Repo placement:** `apps/web/src/components/dashboard/widgets.tsx`.
- **Dependencies:** DSG-40600, DSG-40403.
- **Acceptance:**
  - [ ] The card opens the review page.
  - [ ] Badge words are plain.
  - [ ] A new person sees a different hint.
  - [ ] The count refreshes on focus.
  - [ ] A test covers 0, 1 and no cards.
- **Test plan:** component test (the three counts), manual script (a card that becomes due while the page is open).
- **Sources:** `apps/web/src/components/dashboard/widgets.tsx`, `apps/web/src/server/handlers/dashboard/route.ts`.
- **Baseline:** `[x]` the badge words, the hint text, the missing link and the plain number as read; `[ ]` a link, a new person hint and a refresh. Page query settings were not read.
- **Arabic and RTL:** The badge words are translated with their meaning kept. The card order flips in RTL.

### DSG-40604 Limits that apply to all four cards

- **Parent / sub-features:** child of DSG-40603, children DSG-40604.1 (the data), DSG-40604.2 (the grid), DSG-40604.3 (the count)
- **What it does:** Holds the limits that apply to the four cards together.
- **Rules and edge cases:**
  - 1. The widget is one block with four cards, and the registry places it as one. A person cannot remove only the streak card or reorder the cards.
  - 2. The XP made today (`xpToday`) is in the response and no card shows it. A person sees only the total.
  - 3. The count-up on Total XP formats with `toLocaleString`, and the final text is the same number. A screen reader reads the number it finds at that moment, which may be the counting value (not tested).
  - 4. The cards use `variant="elevated"` and four accents, and the accent of the quest card is `neutral` until done.
  - 5. The cards have no error or loading state of their own. They get `d` from the page, which shows its own skeleton, so they never render with partial data.
  - 6. The widget would be split into four registered widgets so each can be hidden, and the layout keeps the same grid when all four are on (a proposal that follows the registry rules in the layout spec).
  - 7. Today's XP shows as a small line on the XP card.
- **Data:** none.
- **API and events:** none new.
- **UI:** the grid of four cards.
- **Repo placement:** `apps/web/src/components/dashboard/widgets.tsx`.
- **Dependencies:** DSG-40603.
- **Acceptance:**
  - [ ] Each card can be hidden alone.
  - [ ] Today's XP is shown.
  - [ ] The count-up has a stable accessible name.
  - [ ] Four cards fit a narrow phone.
  - [ ] A test covers one hidden card.
- **Test plan:** component test (the registry with one card off), manual script (a screen reader pass on the XP card).
- **Sources:** `apps/web/src/components/dashboard/widgets.tsx`, `apps/web/src/server/handlers/dashboard/route.ts`.
- **Baseline:** `[x]` the single block, the unused `xpToday`, the accents and the plain `toLocaleString` text as read; `[ ]` four widgets, a today's XP line and an accessible count-up. The screen reader behavior was not tested.
- **Arabic and RTL:** The grid flips in RTL, and the numbers use locale digits, including inside the count-up.
