# 07.112 Design marketplace: reporting a listing

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Content checks in the repo are `filterContentSafety` in `packages/core/src/online/index.ts`. Nothing sends a report from a listing today, so the rules here are new.

### MKT-11200 Reporting a listing from its page

- **Parent / sub-features:** child of MKT-2000, children MKT-11200.1 (the action), MKT-11200.2 (the words), MKT-11200.3 (limits)
- **What it does:** Gives a reader one plain way to say a listing is wrong, without asking them to write an essay.
- **Rules and edge cases:**
  - 1. A report action sits at the end of the listing page and the app never puts it above the install action.
  - 2. The action opens a short list of reasons and the app never asks for free text.
  - 3. The reasons are the app's own words and cover a wrong description, a copied design and content that does not belong.
  - 4. The app never shows the reporter's name and never asks for one.
  - 5. The app never asks for an email address and never offers to follow the report up.
  - 6. A report sends once and the app never sends a second for the same listing from the same device.
  - 7. The app never blocks a listing from a report and never hides one while it is looked at.
- **Data:** reports.
- **API and events:** report sent.
- **UI:** the listing page.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-2000.
- **Acceptance:**
  - [ ] Action at the end.
  - [ ] Reasons only.
  - [ ] No name asked.
  - [ ] No email asked.
  - [ ] Listing stays visible.
- **Test plan:** unit (one report per listing per device), visual check of the reason list.
- **Sources:** our design.
- **Baseline:** `[ ]` `packages/core/src/online/index.ts` checks text with `filterContentSafety` and carries no report path at commit 37105ab.
- **Arabic and RTL:** The reason list is translated.

### MKT-11201 What a report says back

- **Parent / sub-features:** child of MKT-11200, children MKT-11201.1 (the line), MKT-11201.2 (the outcome), MKT-11201.3 (limits)
- **What it does:** Confirms a report without promising anything about what happens next.
- **Rules and edge cases:**
  - 1. A sent report shows one line saying it was received and the app never shows a second.
  - 2. The line never promises that the listing will be removed and never gives a time.
  - 3. The app never shows a case number and never asks the user to keep one.
  - 4. The app never tells the user the outcome later and never sends a message about it.
  - 5. A report that cannot be sent shows one line saying so and the app never keeps it to try later.
  - 6. The app never asks the user to try again and never retries on its own.
  - 7. The app never counts reports and never shows a count on a listing.
- **Data:** reports.
- **API and events:** report sent.
- **UI:** the listing page.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-11200.
- **Acceptance:**
  - [ ] One line.
  - [ ] No promise.
  - [ ] No case number.
  - [ ] No follow-up message.
  - [ ] Failure said plainly.
- **Test plan:** copy review, check a failed send.
- **Sources:** our design.
- **Baseline:** `[ ]` no report path exists at commit 37105ab.
- **Arabic and RTL:** The line is translated.

### MKT-11202 A listing reported by several people

- **Parent / sub-features:** child of MKT-11200, children MKT-11202.1 (the listing), MKT-11202.2 (the reader), MKT-11202.3 (limits)
- **What it does:** Keeps a reported listing usable for everyone else until someone decides about it.
- **Rules and edge cases:**
  - 1. A listing with reports still installs and still shows its page, and the app never hides it.
  - 2. The app never shows a warning banner on a reported listing.
  - 3. The app never marks a reported listing in search results.
  - 4. The app never shows how many reports a listing has.
  - 5. The app never counts a device's report twice, on the rule in MKT-11200.
  - 6. A reader who reported a listing sees it as everyone else does and the app says nothing to them.
  - 7. The app never puts a reported listing lower in search order.
- **Data:** reports, listings.
- **API and events:** none.
- **UI:** the listing page, search results.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-11200.
- **Acceptance:**
  - [ ] Still installs.
  - [ ] No banner.
  - [ ] Not marked in search.
  - [ ] No count shown.
  - [ ] Order unchanged.
- **Test plan:** unit (search order with a reported listing), visual check of the page.
- **Sources:** our design.
- **Baseline:** `[ ]` no report path exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-11203 Reporting a design already on the device

- **Parent / sub-features:** child of MKT-11200, children MKT-11203.1 (the report), MKT-11203.2 (the installed copy), MKT-11203.3 (limits)
- **What it does:** Lets a user report a design they installed without the report touching the copy on their device.
- **Rules and edge cases:**
  - 1. A report about an installed design goes through the listing page, on the rule in MKT-11200.
  - 2. The app never removes an installed design because of a report and never disables one.
  - 3. The installed list shows the design as it was and the app says nothing about the report.
  - 4. The app never sends the user's pages or their settings with a report.
  - 5. The app never sends the installed copy's file or its name with a report.
  - 6. The app never asks the user to say which page uses the design.
  - 7. A user who removes the design after reporting does so by the rule in MKT-11100.
- **Data:** reports, installed designs.
- **API and events:** report sent.
- **UI:** the listing page.
- **Repo placement:** marketplace.
- **Dependencies:** MKT-11200.
- **Acceptance:**
  - [ ] Report from the listing.
  - [ ] Installed copy untouched.
  - [ ] No pages sent.
  - [ ] No file sent.
  - [ ] Removal is a separate act.
- **Test plan:** check the report's payload carries no page data.
- **Sources:** our design.
- **Baseline:** `[ ]` no report path exists at commit 37105ab.
- **Arabic and RTL:** Direction independent.

### MKT-11204 What a report is not

- **Parent / sub-features:** child of MKT-11200, children MKT-11204.1 (no reply), MKT-11204.2 (no identity), MKT-11204.3 (limits)
- **What it does:** Keeps a report a one-way note and never a conversation.
- **Rules and edge cases:**
  - 1. The app never opens a thread with a publisher from a report.
  - 2. The app never sends the reporter's device name, its address or its account with a report.
  - 3. The app never asks the user to prove they own a design they report.
  - 4. The app never shows a publisher's name or contact details on the report screen.
  - 5. The app never offers a report action to a publisher on their own listing.
  - 6. The app never lets a user report a listing they have not opened.
  - 7. The help states in one sentence that a report is a note to the app and not a message to a publisher.
- **Data:** help text.
- **API and events:** none.
- **UI:** one sentence in help.
- **Repo placement:** strings.
- **Dependencies:** MKT-11200.
- **Acceptance:**
  - [ ] No thread.
  - [ ] No device details sent.
  - [ ] No proof asked.
  - [ ] No publisher contact shown.
  - [ ] Behaviour stated.
- **Test plan:** copy review, check the report screen's fields.
- **Sources:** our design.
- **Baseline:** `[ ]` no report path exists at commit 37105ab.
- **Arabic and RTL:** The sentence is translated.
