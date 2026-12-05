# 06.313 Page designer: a page shared for a fixed number of days

**Status:** reachable - `packages/core/src/design-tokens/index.ts` exists and the import graph reaches it; `packages/db/tests/canvas-views.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. A page whose guest link the user copies again is DSG-26800, a page the user takes back from readers is DSG-29900, and block data lives in `packages/db/src/repos/canvas.ts`.

### DSG-31300 A page shared for a fixed number of days

- **Parent / sub-features:** child of DSG-29900, children DSG-31300.1 (the days), DSG-31300.2 (the reader), DSG-31300.3 (limits)
- **What it does:** Lets the user set how many days a guest link works, and never leaves it open longer than the user chose.
- **Rules and edge cases:**
  - 1. A guest link can be set to work for a number of days the user picks, on the rule in DSG-29900.
  - 2. The app never leaves a link open past the days the user chose, on the rule in DSG-31304.
  - 3. A user who sets days sees the day it ends in plain words, on the rule in DSG-31300.
  - 4. The app never picks a number of days for the user, on the rule in DSG-31300.
  - 5. A reader who opens the link before it ends sees the page as any other, on the rule in DSG-31302.
  - 6. The app never counts a link's own end as a deleted page, on the rule in DSG-31304.
  - 7. A user who ends the share early sees the link stop at once, on the rule in DSG-31301.
- **Data:** the guest link's own end day.
- **API and events:** none.
- **UI:** the share settings; states: days set.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own share.
- **Dependencies:** DSG-29900.
- **Acceptance:**
  - [ ] Days settable.
  - [ ] Link stops on time.
  - [ ] End day in words.
  - [ ] Nothing picked for them.
  - [ ] Early end works.
- **Test plan:** unit (days path), manual script (share for one day and open the link the next day).
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/db/src/repos/canvas.ts` holds the page's own share at commit 37105ab and no rule covers a link with a fixed number of days.
- **Arabic and RTL:** The end day reads in the user's own direction.

### DSG-31301 A link that ends while a reader has the page open

- **Parent / sub-features:** child of DSG-31300, children DSG-31301.1 (the open page), DSG-31301.2 (the reader), DSG-31301.3 (limits)
- **What it does:** Says plainly to a reader whose page has ended, and never takes the words off their screen mid read.
- **Rules and edge cases:**
  - 1. A reader whose link ends while the page is open sees one plain line on the next load, on the rule in DSG-31300.
  - 2. The app never takes the words off a reader's screen mid read, on the rule in DSG-31304.
  - 3. A reader who reloads after the end sees the line, not the page, on the rule in DSG-31301.
  - 4. The app never keeps the link working for a reader who reloads, on the rule in DSG-31301.
  - 5. A user who extends the days sees the page open again for that reader, on the rule in DSG-31300.
  - 6. The app never counts an ended link as a broken page, on the rule in DSG-31304.
  - 7. A reader who prints before the end keeps their own copy, on the rule in DSG-31301.
- **Data:** the guest link's own end day.
- **API and events:** none.
- **UI:** the page for a reader; states: link ended.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own share.
- **Dependencies:** DSG-31300.
- **Acceptance:**
  - [ ] Line on the next load.
  - [ ] Nothing taken mid read.
  - [ ] Reload shows the line.
  - [ ] Extension reopens it.
  - [ ] Printed copy kept.
- **Test plan:** unit (end path), manual script (open a page, let the link end, reload).
- **Sources:** our design.
- **Baseline:** no rule covers a link that ends while a reader has the page open at commit 37105ab.
- **Arabic and RTL:** The line reads in the reader's own direction.

### DSG-31302 A page a reader asks to keep longer

- **Parent / sub-features:** child of DSG-31300, children DSG-31302.1 (the ask), DSG-31302.2 (the reader), DSG-31302.3 (limits)
- **What it does:** Lets a reader ask the user for more days, and never extends the link without the user's own yes.
- **Rules and edge cases:**
  - 1. A reader can ask the user for more days in one step from the ended page, on the rule in DSG-31300.
  - 2. The app never extends a link without the user's own yes, on the rule in DSG-31304.
  - 3. A reader who asks sees their own ask reach the user, on the rule in DSG-31302.
  - 4. The app never shows a reader the user's own answer time, on the rule in DSG-31302.
  - 5. A user who extends sees the new end day in plain words, on the rule in DSG-31300.
  - 6. The app never counts an ask as an extension, on the rule in DSG-31304.
  - 7. A reader who is extended sees the page on the next load, on the rule in DSG-31302.
- **Data:** the guest link's own end day.
- **API and events:** none.
- **UI:** the ended page; states: ask sent.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own share.
- **Dependencies:** DSG-31300.
- **Acceptance:**
  - [ ] Ask available.
  - [ ] Nothing extended alone.
  - [ ] Ask reaches the user.
  - [ ] New end day shown.
  - [ ] Page back after extending.
- **Test plan:** unit (ask path), manual script (ask for more days and extend as the user).
- **Sources:** our design.
- **Baseline:** no rule covers a page a reader asks to keep longer at commit 37105ab.
- **Arabic and RTL:** The ask reads in the reader's own direction.

### DSG-31303 Days the user sets in another time zone

- **Parent / sub-features:** child of DSG-31300, children DSG-31303.1 (the zone), DSG-31303.2 (the reader), DSG-31303.3 (limits)
- **What it does:** Ends a link at the user's own end day whatever zone a reader is in, and never gives a reader an extra day through a zone.
- **Rules and edge cases:**
  - 1. A link's own end day is counted in the user's own time zone, on the rule in DSG-31300.
  - 2. The app never gives a reader an extra day through their own zone, on the rule in DSG-31304.
  - 3. A user who sets three days sees the end day in their own zone, on the rule in DSG-31303.
  - 4. The app never shows two end days for one link, on the rule in DSG-31303.
  - 5. A reader in another zone sees the page until the user's own end, on the rule in DSG-31300.
  - 6. The app never counts a zone as an extension, on the rule in DSG-31304.
  - 7. A user who changes their own zone sees the end day stay as set, on the rule in DSG-31303.
- **Data:** the guest link's own end day.
- **API and events:** none.
- **UI:** the share settings; states: end day set.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own share.
- **Dependencies:** DSG-31300.
- **Acceptance:**
  - [ ] User's zone used.
  - [ ] No extra day.
  - [ ] One end day.
  - [ ] Reader kept until then.
  - [ ] End day stable.
- **Test plan:** unit (zone path), manual script (set one day and open the link from another zone).
- **Sources:** our design.
- **Baseline:** no rule covers days set in another time zone at commit 37105ab.
- **Arabic and RTL:** The end day reads in the user's own direction.

### DSG-31304 What a fixed number of days never changes

- **Parent / sub-features:** child of DSG-31300, children DSG-31304.1 (the limits), DSG-31304.2 (the reader), DSG-31304.3 (limits)
- **What it does:** Keeps a day count a rule about one link, and never a change to the page, its blocks or a reader's own copy.
- **Rules and edge cases:**
  - 1. A day count never changes the page's own blocks, on the rule in DSG-31304.
  - 2. A day count never changes the page's own words, on the rule in DSG-31304.
  - 3. A day count never changes another link to the same page, on the rule in DSG-26800.
  - 4. A day count never changes a reader's own printed copy, on the rule in DSG-9500.
  - 5. A day count never changes what a search finds about the page, on the rule in DSG-27900.
  - 6. A day count never changes the page's own style, on the rule in `packages/core/src/design-tokens/index.ts`.
  - 7. A day count never changes what the app stores about a reader, on the rule in DSG-31304.
- **Data:** none.
- **API and events:** none.
- **UI:** the page; states: any day count.
- **Repo placement:** `packages/db/src/repos/canvas.ts` for the page's own share.
- **Dependencies:** DSG-31300.
- **Acceptance:**
  - [ ] Blocks kept.
  - [ ] Words kept.
  - [ ] Other links kept.
  - [ ] Printed copies kept.
  - [ ] Style kept.
- **Test plan:** unit (no stored change), manual script (set days and compare the page).
- **Sources:** our design.
- **Baseline:** no rule covers what a fixed number of days never changes at commit 37105ab.
- **Arabic and RTL:** Direction independent.
