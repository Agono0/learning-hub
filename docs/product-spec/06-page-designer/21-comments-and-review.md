# 06.21 Page designer: comments and review

Repo checked at commit 37105ab. Template: `../00-entry-template.md`. Baseline read from the pages area (page permissions as described in DSG-403) and the block model in DSG-020. Everything below is our design unless a Sources line says otherwise.

### DSG-2100 Comment threads on blocks

- **Parent / sub-features:** child of DSG-020, children DSG-2100.1 (threads), DSG-2100.2 (anchor), DSG-2100.3 (resolution)
- **What it does:** A comment thread attaches to a block or a text range and stays anchored to it through edits, with a resolved state.
- **Rules and edge cases:**
  - 1. A thread has one anchor: a block, or a text range inside a block when the selection is short.
  - 2. Threads survive edits to the block; if the block is deleted, the thread moves to the nearest ancestor block and says so.
  - 3. A resolved thread collapses to a small marker and can be reopened.
  - 4. A thread shows its participants, the count and the last activity time in the margin.
  - 5. Unresolved threads are listed in a side panel with the page position of each.
  - 6. A thread never blocks saving or publishing.
  - 7. Deleting a thread is allowed to its author and the page owner, and the deletion is recorded.
- **Data:** `comment_thread` with anchor type, anchor id, state.
- **API and events:** events `comment.created`, `comment.resolved`.
- **UI:** margin markers and a thread panel.
- **Repo placement:** comments module, page renderer.
- **Dependencies:** DSG-020, PRM-003.
- **Acceptance:**
  - [ ] Anchor survives edits.
  - [ ] Deleted block reanchors with a note.
  - [ ] Resolve and reopen work.
  - [ ] Threads never block publish.
- **Test plan:** UI (edit around a thread, delete the anchored block), unit (anchor resolution).
- **Sources:** our design.
- **Baseline:** `[ ]` no comment model.
- **Arabic and RTL:** Markers sit on the end edge and mirror; comment text keeps its own direction.

### DSG-2101 Mentions and notifications

- **Parent / sub-features:** child of DSG-2100, children DSG-2101.1 (mentions), DSG-2101.2 (notify), DSG-2101.3 (quiet)
- **What it does:** A comment can mention a member, who gets one notification with a link to the thread, and no one is notified twice for the same thread.
- **Rules and edge cases:**
  - 1. Mentions only suggest members who can read the page.
  - 2. A mentioned member gets one notification per thread per day at most, and further mentions are batched into that day's notification.
  - 3. The notification names the page and the commenter, never the comment body in the notification text.
  - 4. A member who muted a page gets no notifications but still sees the thread in the panel.
  - 5. Notification settings can turn mentions off entirely, and the setting is respected across devices.
  - 6. A mention of someone who cannot read the page is refused with a reason and no notification is sent.
  - 7. Notifications never go to email unless the user turned email notifications on for comments specifically.
- **Data:** mention list, notification state.
- **API and events:** events `comment.mentioned`.
- **UI:** a mention picker and a notification settings section.
- **Repo placement:** comments module, notification service.
- **Dependencies:** DSG-2100.
- **Acceptance:**
  - [ ] Only readable members suggested.
  - [ ] One notification per thread per day.
  - [ ] No body text in notifications.
  - [ ] Mute respected.
- **Test plan:** handler (mention without access, batching), UI (mute a page).
- **Sources:** our design.
- **Baseline:** `[ ]` no mentions.
- **Arabic and RTL:** Notification text is translated; names keep their own direction.

### DSG-2102 Suggestions instead of edits

- **Parent / sub-features:** child of DSG-2100, children DSG-2102.1 (suggest), DSG-2102.2 (accept), DSG-2102.3 (limits)
- **What it does:** A reader without edit rights can propose a text change, and the owner accepts or rejects it in one action.
- **Rules and edge cases:**
  - 1. A suggestion stores the original text, the proposed text and the block id.
  - 2. The owner sees suggestions inline with a diff and two actions.
  - 3. Accepting applies the change and records the suggester as the author of the suggestion in the history.
  - 4. A suggestion whose original text has changed since is marked as outdated and cannot be applied blindly; the owner can view both versions.
  - 5. At most 20 open suggestions per page, and a new one over the limit is refused with the count.
  - 6. Suggestions never apply automatically and never notify more than once.
  - 7. A suggestion can be withdrawn by its author.
- **Data:** suggestion with original and proposed text.
- **API and events:** events `suggestion.created`, `suggestion.applied`.
- **UI:** inline diff with accept and reject.
- **Repo placement:** comments module, block editor.
- **Dependencies:** DSG-2100.
- **Acceptance:**
  - [ ] Diff shown.
  - [ ] Outdated suggestion cannot be applied blindly.
  - [ ] Limit enforced.
  - [ ] Withdraw works.
- **Test plan:** handler (outdated suggestion), UI (accept and reject).
- **Sources:** our design.
- **Baseline:** `[ ]` no suggestions.
- **Arabic and RTL:** The diff shows direction changes correctly; the accept and reject actions mirror.

### DSG-2103 Review requests

- **Parent / sub-features:** child of DSG-2100, children DSG-2103.1 (request), DSG-2103.2 (state), DSG-2103.3 (reminder)
- **What it does:** The owner can request a review from a member, who sees the page in a review mode with comment tools only.
- **Rules and edge cases:**
  - 1. A review request names a member and an optional due date.
  - 2. The reviewer sees the page with comment tools and no edit tools, even if they have edit rights, until the review is submitted.
  - 3. Submitting a review records the outcome as approved or changes requested, with an optional summary.
  - 4. A request with no response shows as pending in the owner's list and is never auto cancelled.
  - 5. One reminder is sent at the due date, and no more.
  - 6. The reviewer can decline, and the owner sees the decline with no further reminders.
  - 7. A review request never changes page permissions.
- **Data:** `review_request` with reviewer, due date, state.
- **API and events:** events `review.requested`, `review.submitted`.
- **UI:** a review mode banner and a submit dialog.
- **Repo placement:** comments module, page permissions.
- **Dependencies:** DSG-2100, PRM-003.
- **Acceptance:**
  - [ ] Review mode is comment only.
  - [ ] One reminder only.
  - [ ] Decline ends reminders.
  - [ ] Permissions unchanged.
- **Test plan:** UI (review mode, submit, decline), handler (reminder count).
- **Sources:** our design.
- **Baseline:** `[ ]` no review requests.
- **Arabic and RTL:** The banner and dialog are translated and mirror.

### DSG-2104 Comment view in the margin

- **Parent / sub-features:** child of DSG-2100, children DSG-2104.1 (layout), DSG-2104.2 (narrow), DSG-2104.3 (filter)
- **What it does:** Comments appear in a margin column beside the content on wide screens and as a list below on narrow ones, without covering the page.
- **Rules and edge cases:**
  - 1. The margin column is at least 280 px and never takes more than 35 percent of the width.
  - 2. Below 1024 px the column becomes a panel that opens from the side on demand.
  - 3. A comment marker aligns to the vertical position of its anchor within 2 px at default zoom.
  - 4. Scrolling keeps markers aligned during the scroll, including while virtualized blocks are measured.
  - 5. The panel can filter to unresolved, mentions of me, or my threads.
  - 6. Opening a thread never scrolls the content unless the user clicks the thread in the panel.
  - 7. The comment column is hidden in the live page view and in print.
- **Data:** none new.
- **API and events:** none.
- **UI:** a margin column and a panel with filters.
- **Repo placement:** page renderer, comments module.
- **Dependencies:** DSG-2100, DSG-1401.
- **Acceptance:**
  - [ ] Column width bounds respected.
  - [ ] Markers stay aligned while scrolling.
  - [ ] Filters work.
  - [ ] Hidden in live view and print.
- **Test plan:** visual (alignment at three widths), UI (filters), manual script (scroll a long commented page).
- **Sources:** our design.
- **Baseline:** `[ ]` no comment column.
- **Arabic and RTL:** The column sits on the end edge and mirrors; markers align the same way.

### DSG-2105 Comments in the activity history

- **Parent / sub-features:** child of DSG-2100, children DSG-2105.1 (history), DSG-2105.2 (scope), DSG-2105.3 (retention)
- **What it does:** Comment activity appears in the page history beside edits, so a reviewer can see the conversation around a change.
- **Rules and edge cases:**
  - 1. History entries for comments show created, resolved, reopened and deleted, with the author.
  - 2. Comment bodies are not stored in the history entry; the thread is the record.
  - 3. A deleted thread leaves a history entry with its author and time but no body.
  - 4. History respects page permissions and block audiences (DSG-2001), so a restricted thread is not shown to outsiders.
  - 5. Comment history entries are kept for as long as the page exists.
  - 6. The history view can filter to edits only, comments only or both.
  - 7. Restoring an old page version never restores deleted comments.
- **Data:** history entries for comment events.
- **API and events:** none.
- **UI:** a filter in the history view.
- **Repo placement:** page history module.
- **Dependencies:** DSG-2100, DSG-2001.
- **Acceptance:**
  - [ ] No bodies in history entries.
  - [ ] Restricted threads hidden.
  - [ ] Filters work.
  - [ ] Version restore leaves comments alone.
- **Test plan:** handler (permissions in history), UI (filters), manual script (restore an old version).
- **Sources:** our design.
- **Baseline:** `[ ]` no comment history.
- **Arabic and RTL:** History entries are translated; names keep their own direction.

### DSG-2106 Comment hygiene

- **Parent / sub-features:** child of DSG-2100, children DSG-2106.1 (limits), DSG-2106.2 (spam), DSG-2106.3 (cleanup)
- **What it does:** Caps comment volume and gives the owner a way to clean up resolved threads without losing the record.
- **Rules and edge cases:**
  - 1. Limits: 500 open threads per page and 50 comments per thread, both with clear messages.
  - 2. The same member posting more than 10 comments in a minute is rate limited for that page only.
  - 3. The owner can archive resolved threads, which hides them from the margin but keeps them in the panel under archived.
  - 4. Archived threads can be restored, and archiving is undoable for 10 seconds.
  - 5. A page over 2000 total threads suggests archiving and shows the count, without forcing it.
  - 6. Comment text is plain text with no attachments in the first version, so nothing needs scanning for malware.
  - 7. Bulk archive works on a filter result with a count confirmation.
- **Data:** archive state per thread.
- **API and events:** events `comment.archived`.
- **UI:** archive actions and an archived filter.
- **Repo placement:** comments module.
- **Dependencies:** DSG-2100.
- **Acceptance:**
  - [ ] Limits enforced.
  - [ ] Rate limit is per page.
  - [ ] Archive is reversible.
  - [ ] Bulk archive confirms the count.
- **Test plan:** handler (rate limit, limits), UI (archive and undo).
- **Sources:** our design.
- **Baseline:** `[ ]` no comment limits.
- **Arabic and RTL:** Messages are translated; counts use locale digits.
