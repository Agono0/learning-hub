# 14.30 A feedback widget on a published site

Header: repo read at branch head `76314cea` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the small door a visitor knocks on: an optional feedback control on a published site, where its messages go, and how it avoids becoming an abuse channel. Published sites are `04-public-sites-and-wikis.md` (SIT-001); the response inbox is `03-form-publishing-and-responses.md` (FRS-002); spam control is FRS-005; notifications are FRS-003.

Read in the tree before writing:

- No feedback or message table exists in `packages/db/src/schema.ts`, so every row here is `[ ]` new with a migration placeholder.
- SIT-001 owns publishing the site; the widget is a stated optional block on the published pages, and this file states what it adds to every page it appears on.
- FRS-005 owns spam and abuse control; the widget applies the same rules, stated here rather than duplicated.

### FDB-001 The widget is off by default, one small control, and states where messages go

- **Parent / sub-features:** root of 14.30. Children FDB-002 (the message), FDB-003 (abuse control).
- **What it does:** The owner can turn on a feedback control for a published site; visitors get one small stated control, and the control says who reads the messages before anything is typed.
- **Rules and edge cases:**
  - 1. The widget is off by default and on per site; when on, every published page carries the same small stated control in the same place, in the site's own language (SIT-004).
  - 2. The control's first screen says in one line who the messages go to, the site owner's team, and what happens to them, before any typing, because a visitor writing into a void they imagined was a conversation is the bad outcome this line prevents.
  - 3. The widget asks for the message and, optionally, a stated contact field; it never asks for anything else, and it never reads anything about the visitor beyond the page they were on.
  - 4. The page the visitor was on is recorded with the message, because "the pricing page is confusing" needs its page to mean anything.
  - 5. The widget renders inside the site's own page, subject to the site's own security headers; it adds no third-party anything, and the entry states that as a rule.
  - 6. A test publishes a site with the widget and asserts the control, its placement and its first-screen line.
  - 7. A test asserts the recorded page arrives with the message.
  - 8. A test inspects the page and asserts no third-party resource is loaded.
- **Data:** `site_feedback(id, site_id, page, message, contact nullable, created_at, state)` (`new`), migration number placeholder.
- **API and events:** `POST /api/sites/:id/feedback` (`new`). Events `site.feedback.received`.
- **UI:** the control and its first screen.
- **Repo placement:** core `packages/core/src/sites/feedback.ts` (`new`), tests (`new`).
- **Dependencies:** SIT-001, SIT-004.
- **Acceptance:**
  - [ ] Off by default; one stated control per page.
  - [ ] The first screen says who reads and what happens, before typing.
  -  [ ] Only message and optional contact are asked.
  - [ ] The page is recorded with the message.
  - [ ] No third-party anything, stated.
- **Test plan:** a placement test; a first-screen test; a page-record test; a no-third-party test.
- **Sources:** our design.
- **Baseline:** `[ ]` no widget exists.
- **Arabic and RTL:** The control is translated and mirrors with the site.

### FDB-002 Messages land in a stated inbox, with the owner notified on the existing path

- **Parent / sub-features:** FDB-001. Children FDB-002.1 (the inbox), FDB-002.2 (the notification).
- **What it does:** Feedback messages collect in one inbox per site, in arrival order, and the owner is told through the same notification path a form response uses.
- **Rules and edge cases:**
  - 1. Messages land in a per-site inbox, arrival order, unread first, with the message, the page, the contact when given, and the time; the inbox behaves like the response inbox (FRS-002) so the owner learns one surface.
  - 2. The owner is notified on the form-notification path (FRS-003) with the site named, and the notification follows the same per-owner settings, never a second bell to configure.
  - 3. Replying to a message is outside the widget: where a contact was left, the owner replies through their own mail, and the inbox says so, because the widget is a door knocker, not a helpdesk.
  - 4. A message can be marked handled and archived, with the states per owner as in the response inbox, and the states never change the message.
  - 5. Messages follow the site's own life: deleting the site deletes them (RET-001), and the retention rule for the inbox is stated on its screen.
  - 6. A test sends a message and asserts the inbox row with page, contact and time.
  - 7. A test asserts the notification arrives on the FRS-003 path with the site named.
  - 8. A test deletes the site and asserts the messages follow the retention rule.
- **Data:** the message rows (FDB-001).
- **API and events:** `GET /api/sites/:id/feedback`, `PATCH /api/sites/:id/feedback/:id` (`new`). Events `site.feedback.handled`.
- **UI:** the inbox.
- **Repo placement:** core `packages/core/src/sites/feedback.ts` (`new`), tests (`new`).
- **Dependencies:** FDB-001, FRS-002, FRS-003, RET-001.
- **Acceptance:**
  - [ ] One inbox per site, behaving like the response inbox.
  - [ ] Notifications ride the existing path with the site named.
  - [ ] Replies stay outside; the inbox says so.
  - [ ] Handled and archived states never change the message.
  - [ ] Retention follows the site and is stated.
- **Test plan:** an inbox test; a notification test; a lifecycle test.
- **Sources:** our design.
- **Baseline:** `[ ]` no inbox exists.
- **Arabic and RTL:** The inbox is translated; messages keep their own script and direction.

### FDB-003 The widget takes the same abuse rules as a form, and states its own limits

- **Parent / sub-features:** FDB-001. Children FDB-003.1 (the rules), FDB-003.2 (the off switch).
- **What it does:** The widget applies the same rate and abuse rules as a public form, and a site under abuse can turn the widget off without unpublishing anything.
- **Rules and edge cases:**
  - 1. The widget's send path applies FRS-005's rate and abuse rules with the same refusal shape, because a text box on the public internet is the same target whatever it is called.
  - 2. The widget adds its own stated limit: a small number of messages per visitor per day, stated on the control, because feedback has no legitimate burst.
  - 3. The owner can turn the widget off from the site settings in one action, and the control disappears on the next publish of any page, with the setting's state visible where the site's other states live (SIT-001).
  - 4. Turning the widget off keeps the inbox and its messages; the setting says so, because silencing the door must not shred what already came through it.
  - 5. The abuse rules' refusals are logged like form refusals, so a wave of junk is visible as a number, not a feeling.
  - 6. A test floods the widget and asserts the stated per-visitor limit and the logged refusals.
  - 7. A test turns the widget off and asserts the control is gone and the inbox intact.
  - 8. A test asserts the refusal shapes match FRS-005's.
- **Data:** the message rows and the site setting (FDB-001).
- **API and events:** part of the site settings route. No new events.
- **UI:** the off switch and the refusal counts.
- **Repo placement:** core `packages/core/src/sites/feedback.ts` (`new`), tests (`new`).
- **Dependencies:** FDB-001, FDB-002, FRS-005, SIT-001.
- **Acceptance:**
  - [ ] FRS-005's rules apply with the same shapes.
  - [ ] A stated per-visitor daily limit on the control.
  - [ ] Off in one action, control gone, inbox kept, stated.
  - [ ] Refusals are logged and counted.
- **Test plan:** a flood test; an off test; a refusal-shape test.
- **Sources:** our design.
- **Baseline:** `[ ]` no abuse handling exists for feedback.
- **Arabic and RTL:** The limit line and settings are translated.
