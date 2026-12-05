# 06.408 Page designer: the top of the Today page, two answers to up next and a fresh start by two clocks

**Status:** reachable - `apps/web/app/page.tsx` exists and the import graph reaches it; `packages/core/tests/agenda.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. The page is `apps/web/app/page.tsx` (header at line 200, the bento block at line 219, the banner at line 228 and the nudge at line 160). The hero and the stat tiles are `apps/web/src/components/dashboard/TodayHero.tsx` (161 lines), the next up card is `apps/web/src/components/dashboard/NextUpCard.tsx` (90 lines), and the fresh start maths is `packages/core/src/freshStart.ts` and the handler in `apps/web/src/server/handlers/dashboard/route.ts` (line 90). The widgets under the top block are `403` to `407` in this folder, and the agenda ordering is `405` (DSG-40500). All claims are a reading of the code and nothing was run.

### DSG-40800 Two blocks that both say what to do next and can disagree

- **Parent / sub-features:** child of DSG-40700, children DSG-40800.1 (the hero), DSG-40800.2 (the card), DSG-40800.3 (the rule)
- **What it does:** Sets which single answer the page gives to "what should I do now".
- **Rules and edge cases:**
  - 1. The hero tile calls `nextAction`: due cards first, then the lowest priority agenda row, then the first open loop, then a calm default. The next up card, lower on the page, shows `data.agenda[0]`.
  - 2. In the agenda, exams have priority 0 and due cards priority 1 (DSG-40500). So a learner with an exam in three days and 12 cards due sees the hero say "12 cards are ready to review" and the next up card say "Prepare" with the exam. Two blocks with the same purpose give two different answers.
  - 3. The hero's "calm default" (nothing is waiting) is reached only when the agenda is empty and there is no open loop. The agenda also holds a focus row, a quest row and a journal row (each until its own task is done today), so the calm default shows on few days.
  - 4. The hero's detail line for a due card says "You can stop any time". The next up card has no such line.
  - 5. The next up card shows a count "N more after this" and the three progress dots. The hero shows none of these.
  - 6. One function decides the answer and both blocks read it, or the page keeps one of the blocks. The spec's choice is one block, the hero, with the card's dots and "N more" folded in (a proposal that the owner of the page must confirm).
  - 7. A test builds a dashboard with an exam and due cards and expects one answer on the page.
- **Data:** none.
- **API and events:** none.
- **UI:** the hero tile and the next up card.
- **Repo placement:** `apps/web/src/components/dashboard/TodayHero.tsx`, `apps/web/src/components/dashboard/NextUpCard.tsx`, `apps/web/app/page.tsx`.
- **Dependencies:** DSG-40700, DSG-40500.
- **Acceptance:**
  - [ ] The page gives one answer.
  - [ ] Exams and due cards are ranked once.
  - [ ] The dots and the count are kept.
  - [ ] The calm default rule is stated.
  - [ ] A test covers an exam with due cards.
- **Test plan:** component test (the page with an exam and due cards), manual script (add an exam and leave cards due).
- **Sources:** `apps/web/src/components/dashboard/TodayHero.tsx`, `apps/web/src/components/dashboard/NextUpCard.tsx`, `packages/core/src/agenda.ts`.
- **Baseline:** `[x]` the two ranking rules, the exam priority 0 and the two mounted blocks as read; `[ ]` one rule. The disagreement is a reading of the two functions, not seen on screen.
- **Arabic and RTL:** The arrow icons in the buttons flip in RTL. The titles are translated.

### DSG-40801 The same four facts shown up to four times

- **Parent / sub-features:** child of DSG-40800, children DSG-40801.1 (the list), DSG-40801.2 (the numbers), DSG-40801.3 (the plan)
- **What it does:** Lists where each fact of the day is shown.
- **Rules and edge cases:**
  - 1. The due count appears in the hero (when above 0), in the quick review strip, in the Stats card ("Due now"), in the review loop widget (403) and in the agenda row. The streak appears in the hero stat tile and the Stats card. Total and today's XP appear in the page subtitle, the level tile and the Stats card. The focus minutes appear in the focus tile, the next up dots and the agenda row.
  - 2. The copies are not alike. The tile says "Best 9d" and the Stats card says "4 / 9d". The tile writes "1 freeze saved" with a plural rule, and the Stats card writes "1 freezes" (DSG-40601). The level tile shows today's XP as the big number, and the Stats card shows the total.
  - 3. The two stat sets are separate code in two files, with their own formats and their own count-up component (`CountUp` in `TodayHero.tsx` and `CountUpValue` in `widgets.tsx`). A fix to one does not reach the other.
  - 4. The registry puts the Stats widget in the page by default, so a first time visitor sees the streak and the XP twice on one screen.
  - 5. The quick review strip (`QuickReviewWidget`) is outside the registry, and the person cannot move or hide it.
  - 6. The plan: each fact has one home. The hero block keeps the streak, level and focus tiles, and the Stats widget is removed from the default order and stays available as an optional card (a proposal that needs the owner's decision).
  - 7. Shared formatting helpers (streak text, freeze plural, level percent) live in one place and both files import them.
- **Data:** none.
- **API and events:** none.
- **UI:** the top of the page and the widget rows.
- **Repo placement:** `apps/web/src/components/dashboard/TodayHero.tsx`, `apps/web/src/components/dashboard/widgets.tsx`.
- **Dependencies:** DSG-40800.
- **Acceptance:**
  - [ ] Each fact has one default home.
  - [ ] Formats are shared.
  - [ ] The plural rule is used everywhere.
  - [ ] The Stats widget is optional.
  - [ ] A test lists where each fact is rendered.
- **Test plan:** component test (render the page and count the nodes that show the streak), manual script (a fresh account, read the first screen).
- **Sources:** `apps/web/src/components/dashboard/TodayHero.tsx`, `apps/web/src/components/dashboard/widgets.tsx`, `apps/web/app/page.tsx`.
- **Baseline:** `[x]` the repeated facts, the two formats, the two count-up components and the default Stats widget as read; `[ ]` one home per fact and shared helpers. Nothing was rendered.
- **Arabic and RTL:** Numbers use locale digits in all copies. "Best 9d" needs a translated unit with the number first.

### DSG-40802 A fresh start decided by the server's UTC day and worded from the browser's day

- **Parent / sub-features:** child of DSG-40800, children DSG-40802.1 (the flag), DSG-40802.2 (the words), DSG-40802.3 (the two copies)
- **What it does:** Sets when the "Fresh start" banner shows and what it says.
- **Rules and edge cases:**
  - 1. The dashboard handler sets `freshStart` with its own function: true when the UTC weekday is Monday or the UTC date is the 1st. The page shows the banner when it is true.
  - 2. The banner text is built from `new Date()` in the browser with the `en-US` locale: "Fresh start, Monday, November 30. Today is a perfect day to begin again." The date in the text is the browser's day, and the flag is the server's UTC day.
  - 3. For a person in Cairo (UTC+2 in winter) the banner starts at 02:00 local on Monday and ends at 02:00 on Tuesday, and so is missing for the first two hours of Monday. For a person in New York on Sunday at 19:30 the UTC day is already Monday, so the banner shows on Sunday evening and reads "Fresh start, Sunday". The text and the flag disagree for that person (a reading of the two clocks, not run).
  - 4. The language is fixed to `en-US` for the date, so an Arabic interface shows an English date in a translated page. The sentence is also fixed English text in the page.
  - 5. There are two functions called `isFreshStartMoment`. The core one (in the motivation module) returns an object with a reason (new year, new month, new week) and is used by the motivation page. The handler's own copy returns a plain boolean and drops the New Year case, so the dashboard cannot say "new year".
  - 6. The page asks the core function and shows the reason: "New year", "New month" or "New week", in the person's language and with the person's local date.
  - 7. A test runs the flag for 23:30 Sunday UTC and 00:30 Monday UTC and expects both to match the banner's date.
- **Data:** none.
- **API and events:** the `freshStart` field of the dashboard response.
- **UI:** the banner.
- **Repo placement:** `apps/web/src/server/handlers/dashboard/route.ts`, `apps/web/app/page.tsx`, `packages/core/src/motivation.ts`.
- **Dependencies:** DSG-40801.
- **Acceptance:**
  - [ ] The banner date and the flag use one day.
  - [ ] The reason is shown.
  - [ ] The date follows the person's locale.
  - [ ] One `isFreshStartMoment` exists.
  - [ ] A test covers a day boundary.
- **Test plan:** unit (the flag at two instants around midnight UTC), manual script (set the device to a western time zone on a Sunday evening).
- **Sources:** `apps/web/src/server/handlers/dashboard/route.ts`, `apps/web/app/page.tsx`, `packages/core/src/motivation.ts`, `packages/core/src/freshStart.ts`.
- **Baseline:** `[x]` the handler's boolean copy, the core object version, the `en-US` date and the UTC day as read; `[ ]` one day source, a reason and a locale date. The time zone cases are a reading of the code.
- **Arabic and RTL:** The sentence and the date are translated and use the locale calendar. The banner icon sits at the start side.

### DSG-40803 The nudge that names a Monday it may not be pointing at

- **Parent / sub-features:** child of DSG-40802, children DSG-40803.1 (the gap), DSG-40803.2 (the label), DSG-40803.3 (the days)
- **What it does:** Sets the quieter "Fresh start" line after a streak breaks.
- **Rules and edge cases:**
  - 1. The nudge shows when the banner flag is off and `streakBrokeWithinDays` is true. That function returns true when the last active day is 2 to 7 days before today (UTC keys). A streak that ended yesterday is still alive, and one that broke 8 days ago gets nothing.
  - 2. The text is "Fresh start: " plus a label from `nextFreshStart`. The label does not carry a date. It reads "Monday, a good day to reset the streak", "the 1st, a clean slate for the month" or "January 1, a whole new year to begin again".
  - 3. The label names the landmark and gives no date. A person reading "Monday" on a Friday does not know it is three days away, and "the 1st" can be 25 days away. The function does return the date, and the page does not show it.
  - 4. The landmark is chosen by the earliest of the three candidates, so on most days it is the next Monday or the 1st within a week. The New Year candidate wins only when it is the nearest.
  - 5. The first sentence of the label for a Monday says "a good day to reset the streak". A streak that is not broken is not "reset", and the nudge shows only for broken ones, so the wording fits.
  - 6. The line shows the date next to the label, in the person's locale ("Monday, Nov 30").
  - 7. A person can dismiss the line for a week (a proposal, kept in local storage). There is no control for it now.
- **Data:** none stored (a dismiss date as a proposal).
- **API and events:** none.
- **UI:** a one line panel under the banner slot.
- **Repo placement:** `apps/web/app/page.tsx`, `packages/core/src/freshStart.ts`.
- **Dependencies:** DSG-40802.
- **Acceptance:**
  - [ ] The nudge shows a date.
  - [ ] The date follows the locale.
  - [ ] The line can be dismissed.
  - [ ] The range of days is stated in the spec.
  - [ ] A test covers 2 and 8 days since the last active day.
- **Test plan:** unit (`streakBrokeWithinDays` at 1, 2, 7 and 8 days), manual script (set the last active date back by 4 days).
- **Sources:** `packages/core/src/freshStart.ts`, `apps/web/app/page.tsx`.
- **Baseline:** `[x]` the 2 to 7 day range, the three labels without dates and the earliest candidate rule as read; `[ ]` a date, a dismiss and a locale. The date field exists in the return value and the page does not use it.
- **Arabic and RTL:** The label text is translated, and the date uses the locale calendar. The plant icon sits at the start side.

### DSG-40804 Greeting, subtitle and tiles that each read their own clock

- **Parent / sub-features:** child of DSG-40802, children DSG-40804.1 (the greeting), DSG-40804.2 (the subtitle), DSG-40804.3 (the tiles)
- **What it does:** Sets the small texts at the top of the page and how they read the day.
- **Rules and edge cases:**
  - 1. The next up card says "Good morning", "Good afternoon", "Good evening" or "Still up" from the browser's local hour (before 5, before 12, before 18). The subtitle of the page shows `dateKey`, which is the server's UTC day, with the level and "N XP earned today". Between midnight and 02:00 in Cairo the greeting says "Still up" and the subtitle shows yesterday's date.
  - 2. "XP earned today" and the XP today numbers use the UTC day (the handler builds the day key once with `dayKey(now)` and reuses it for the agenda), so a late night session counts for the next day for up to two hours of local morning in winter and three in summer.
  - 3. The focus tile fills a ring with minutes divided by 25 (`FOCUS_TARGET_MINUTES`), capped at 1, and says "of 25 min goal". The goal is not a setting. The next up card's "Focus" dot is done after one minute (`focusMinutesToday > 0`), so the card says done while the tile says 1 of 25.
  - 4. The level tile shows "N% to level L+1" with a rounded percent, and at the level cap it reads a percent toward a level 51 that does not exist (DSG-40600).
  - 5. The streak tile writes "1 day" or "N days" with a plural rule, and the freeze text has one too. These are correct, and the Stats card does not follow them (DSG-40801).
  - 6. The reset button at the top has the label "Reset layout" and a hint that the order is saved on this device. With no plugins no widget can be moved (DSG-40700), so the reset does nothing the person can see.
  - 7. Every text at the top reads one day source (the person's local day, sent with the request) and one hour source.
- **Data:** none.
- **API and events:** none new.
- **UI:** the header, the greeting, the focus ring and the level tile.
- **Repo placement:** `apps/web/app/page.tsx`, `apps/web/src/components/dashboard/NextUpCard.tsx`, `apps/web/src/components/dashboard/TodayHero.tsx`.
- **Dependencies:** DSG-40803, DSG-40600.
- **Acceptance:**
  - [ ] Greeting, subtitle and counts use one day.
  - [ ] The focus dot uses the goal.
  - [ ] The goal is a setting.
  - [ ] The level text handles the cap.
  - [ ] A test covers 00:30 local time.
- **Test plan:** component test (the page at 00:30 and 13:00 local time with a fixed server day), manual script (open the page just after midnight local time).
- **Sources:** `apps/web/app/page.tsx`, `apps/web/src/components/dashboard/NextUpCard.tsx`, `apps/web/src/components/dashboard/TodayHero.tsx`.
- **Baseline:** `[x]` the four greeting bands, the UTC `dateKey` subtitle, the 25 minute ring, the one minute dot and the plural rules as read; `[ ]` one day source, a goal setting and a cap text. The midnight case is a reading, not run.
- **Arabic and RTL:** The greeting words are translated, with the "Still up" tone kept calm. The ring fills clockwise in all locales, and the progress bar fills from the start side.
