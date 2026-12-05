# 07.36 Design marketplace: help and disputes for users

**Status:** reachable - `apps/web/src/lib/plugins.ts` exists and the import graph reaches it; `packages/core/tests/plugin-loader.test.ts` imports it; not driven in a browser.

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from `apps/web/src/lib/plugins.ts` and `packages/core/src/plugin.ts`. Everything below is our design unless a Sources line says otherwise.

### MKT-3500 Where a user gets help with an installed item

- **Parent / sub-features:** child of MKT-200, children MKT-3500.1 (entry point), MKT-3500.2 (contents), MKT-3500.3 (limits)
- **What it does:** Gives a user one obvious place to ask about an item, instead of guessing between the item page, the author and the app's support.
- **Rules and edge cases:**
  - 1. Every installed item's details page has a help section with one route: ask about this item.
  - 2. The route opens a form with a fixed subject list: it does not work, it looks wrong, it stopped working after an update, or something else with short text.
  - 3. The form is delivered to the marketplace, not to the author directly, so the author's contact details stay hidden (MKT-3301 rule 3).
  - 4. The marketplace forwards the report to the author with the reporter's account removed.
  - 5. The user is told what happens next in one line: it is read, the author is told, and the item may be paused.
  - 6. A user who reports the same item three times in a week is told once that earlier reports are still open, rather than being blocked.
  - 7. A test asserts the author never receives a reporter identifier or an email address.
- **Data:** support reports per item.
- **API and events:** report events.
- **UI:** a help section on item details.
- **Repo placement:** marketplace pages, support.
- **Dependencies:** MKT-200.
- **Acceptance:**
  - [ ] One route per item.
  - [ ] Four fixed subjects.
  - [ ] Delivered via the marketplace, author details hidden.
  - [ ] Next step stated in one line.
- **Test plan:** integration (submit each subject), unit (author payload has no identifier).
- **Sources:** our design.
- **Baseline:** `[ ]` no per item help route.
- **Arabic and RTL:** Form and subjects translated; free text follows its own direction.

### MKT-3501 The help page a user can read without an account

- **Parent / sub-features:** child of MKT-3500, children MKT-3501.1 (page), MKT-3501.2 (topics), MKT-3501.3 (limits)
- **What it does:** Answers the common questions about installing and removing items in a page that needs no sign in.
- **Rules and edge cases:**
  - 1. The page covers five topics: what an item is, how installing works, what an item can read, how to remove one, and what happens when an author withdraws an item.
  - 2. It states plainly that installing is free and that no payment exists anywhere in the marketplace.
  - 3. It states that an installed item keeps working if the author disappears, except a safety withdrawal (MKT-3102).
  - 4. It names the three data kinds an item can declare, using the same words as the install sheet (MKT-3000).
  - 5. The page is readable with no account, in the reader's language.
  - 6. Every topic is at most 120 words, so the page stays scannable.
  - 7. A test asserts the page contains no sign in requirement and no payment wording.
- **Data:** help page text.
- **API and events:** none.
- **UI:** a public help page.
- **Repo placement:** marketplace pages, strings.
- **Dependencies:** MKT-3500, MKT-3000.
- **Acceptance:**
  - [ ] Five topics.
  - [ ] Free and no payment stated.
  - [ ] Withdrawal behaviour stated.
  - [ ] No account needed.
- **Test plan:** copy review, unit (wording test).
- **Sources:** our design.
- **Baseline:** `[ ]` no help page.
- **Arabic and RTL:** Written per language, not machine translated.

### MKT-3502 Disagreeing with a removal

- **Parent / sub-features:** child of MKT-3500, children MKT-3502.1 (user route), MKT-3502.2 (response), MKT-3502.3 (limits)
- **What it does:** Handles the case where an item a user relies on is withdrawn and the user wants it back, without pretending that is possible.
- **Rules and edge cases:**
  - 1. The item page of a withdrawn item states why in one line: the author withdrew it, a rule was broken, or a safety check failed.
  - 2. There is no route for a user to appeal a withdrawal, because the decision belongs to the author and the rules, not to demand.
  - 3. A user can ask for the item to be considered again, and the request is counted with others but promises nothing.
  - 4. The page states that files already installed stay local except in the safety case (AMB-3803).
  - 5. The user is pointed at alternatives: items of the same kind that are available now, up to three.
  - 6. No copy says a withdrawn item will return.
  - 7. A test asserts the withdrawn item page has no appeal action.
- **Data:** withdrawal reason per item, request counts.
- **API and events:** none.
- **UI:** a reason line and up to three alternatives.
- **Repo placement:** marketplace pages.
- **Dependencies:** MKT-3500, MKT-3102.
- **Acceptance:**
  - [ ] Reason stated in one line.
  - [ ] No user appeal route.
  - [ ] Local files behaviour stated.
  - [ ] Up to three alternatives offered.
- **Test plan:** integration (view a withdrawn item), unit (no appeal action).
- **Sources:** our design.
- **Baseline:** `[ ]` no withdrawn item page.
- **Arabic and RTL:** Reason lines translated; alternative names keep their own language.

### MKT-3503 Reporting an item that looks wrong

- **Parent / sub-features:** child of MKT-3500, children MKT-3503.1 (route), MKT-3503.2 (priority), MKT-3503.3 (limits)
- **What it does:** Separates a report about an item looking wrong from a report about it being unsafe, so the urgent ones are not queued behind the cosmetic ones.
- **Rules and edge cases:**
  - 1. The help form's subject list distinguishes looks wrong from unsafe, and the unsafe subject is labelled as urgent in one word.
  - 2. An unsafe report pauses the item immediately (MKT-3405 rule 6) and a looks wrong report does not.
  - 3. The user is told the difference in one line before submitting, so the urgent route is not used casually.
  - 4. Both routes accept one screenshot, up to 5 MB, and the screenshot is shown to the author with anything identifying the reporter removed.
  - 5. The screenshot is stored with the report for 90 days and then deleted.
  - 6. No route asks the user for a diagnosis, only what they saw.
  - 7. A test asserts an unsafe report pauses the item and a cosmetic one does not.
- **Data:** reports with a priority flag and optional screenshot.
- **API and events:** report events.
- **UI:** a subject list with one urgent option and a screenshot field.
- **Repo placement:** support, marketplace pages.
- **Dependencies:** MKT-3500, MKT-3405.
- **Acceptance:**
  - [ ] Unsafe distinguished from looks wrong.
  - [ ] Unsafe pauses immediately.
  - [ ] One screenshot up to 5 MB, deleted after 90 days.
  - [ ] No diagnosis requested.
- **Test plan:** integration (both routes), unit (retention job).
- **Sources:** our design.
- **Baseline:** `[ ]` no priority split.
- **Arabic and RTL:** Labels translated; screenshots are shown as they are.

### MKT-3504 When an item stops working after an app update

- **Parent / sub-features:** child of MKT-3500, children MKT-3504.1 (detection), MKT-3504.2 (message), MKT-3504.3 (limits)
- **What it does:** Tells a user why an item broke after an app update, instead of leaving them to guess whether it was them.
- **Rules and edge cases:**
  - 1. When an item fails to load after an app update, its details page states that it needs a newer version than the author has published.
  - 2. The page names the version the item declares and the version the app now has, so the gap is visible.
  - 3. The user is told the author has been notified, and that is only said when the notification was actually sent.
  - 4. The item stays installed and disabled rather than removed, so it returns when the author publishes a compatible version.
  - 5. Nothing about the failure is blamed on the user, and no copy asks them to reinstall first.
  - 6. The page offers the help form with the subject already set to stopped working after an update.
  - 7. A test asserts a disabled item is not removed by any automatic path.
- **Data:** declared version, app version, notification state.
- **API and events:** author notification.
- **UI:** a version gap line on item details.
- **Repo placement:** pack loader, marketplace pages.
- **Dependencies:** MKT-3500.
- **Acceptance:**
  - [ ] Version gap stated with both versions.
  - [ ] Notification claimed only when sent.
  - [ ] Item disabled, not removed.
  - [ ] Help form prefilled with the right subject.
- **Test plan:** integration (simulate an incompatible item), unit (notification flag).
- **Sources:** our design.
- **Baseline:** `[ ]` no failure explanation.
- **Arabic and RTL:** Version numbers stay ASCII; the line is translated.

### MKT-3505 What help does not promise

- **Parent / sub-features:** child of MKT-3500, children MKT-3505.1 (response time), MKT-3505.2 (outcome), MKT-3505.3 (limits)
- **What it does:** Keeps the help pages from promising response times or outcomes the marketplace cannot keep.
- **Rules and edge cases:**
  - 1. No copy promises a reply, a response time or a fix.
  - 2. No copy promises that a report leads to a removal or a change.
  - 3. The help page says reports are read and that the author is told, and stops there.
  - 4. No copy offers a refund, credit or compensation of any kind, since nothing is paid for.
  - 5. No copy says support is available around the clock or in every language.
  - 6. Wording is checked by the prohibited terms test used in this folder.
  - 7. A test asserts no help string contains a time commitment.
- **Data:** help text.
- **API and events:** none.
- **UI:** the help page and form copy.
- **Repo placement:** strings, support.
- **Dependencies:** MKT-3500.
- **Acceptance:**
  - [ ] No reply or response time promise.
  - [ ] No outcome promise.
  - [ ] No refund or credit wording.
  - [ ] No round the clock claim.
- **Test plan:** copy review, unit (string test).
- **Sources:** our design.
- **Baseline:** `[ ]` no statement.
- **Arabic and RTL:** Translated with the same limits.
