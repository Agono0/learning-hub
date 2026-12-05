# 11.48 Comments and mentions

A comment is a small write with a large reach, because a mention pushes a notification to a person. These entries set who may comment, who may be mentioned, and what a mention reveals.

### PRM-520 Who can comment

- **Parent / sub-features:** children PRM-521 (mentions), PRM-522 (edits), PRM-523 (deletes), PRM-529 (limits)
- **What it does:** Commenting needs read access plus a comment permission, and the two are separate so a workspace can allow reading without allowing discussion.
- **Rules and edge cases:**
  - 1. The comment permission is `comment_on_items`, granted to the member role by default and removable per role.
  - 2. A person with read but not comment sees the comment thread and no composer, and the absence is explained in one line rather than left as a mystery.
  - 3. A guest can comment on an item they were invited to when the guest role has the permission, and the default for guests is on.
  - 4. A person with no read access cannot comment, and the refusal is the item denial, not a comment specific message (PRM-420).
  - 5. A comment by a person whose access ended stays visible to those who can read the item, attributed to a former member.
  - 6. A machine identity cannot comment, because a comment implies a person's opinion.
  - 7. A workspace can turn comments off for an item, which hides the composer for everyone and keeps existing comments readable.
- **Data:** the permission id and a per item comments on flag.
- **API and events:** the comment endpoint checks both read and the permission.
- **UI:** The thread with the composer or the one line explanation.
- **Repo placement:** `packages/core/src/permissions/comments.ts` (new).
- **Dependencies:** PRM-050, PRM-420, PRM-441.
- **Acceptance:**
  - [ ] The permission exists and is role assignable.
  - [ ] Read without comment shows the thread and the line.
  - [ ] Guests default to allowed.
  - [ ] No read means the item denial.
  - [ ] Former member comments stay.
  - [ ] Machine identities cannot comment.
  - [ ] The per item off switch works.
- **Test plan:** a permission matrix test per role, a former member fixture test.
- **Sources:** our design.
- **Baseline:** `[ ]` no comment permission exists in `packages/core/src/permissions/index.ts`.
- **Arabic and RTL:** The one line is a single Arabic sentence.

### PRM-521 Mentions and who can be mentioned

- **Parent / sub-features:** parent PRM-520
- **What it does:** A mention notifies a person who can read the item, and never becomes a way to reach someone who cannot.
- **Rules and edge cases:**
  - 1. The mention picker lists people who can read the item, and no one else.
  - 2. A mention of a person who cannot read the item is not offered, and text that looks like a mention of them is plain text.
  - 3. A mention of a person who has blocked the author is not notified, per the block rules (PRM-480), and the mention shows as plain text to the author with no error.
  - 4. A mention notifies once per person per item per hour, so a busy thread does not become a stream.
  - 5. A mention of a group notifies each member who can read the item, with the same hourly cap.
  - 6. The notification names the item and the author, and carries no comment text on the locked screen (ENC-402).
  - 7. A mention never grants access, and the notification link opens the item denial if the person lost access in the meantime.
- **Data:** a mention record per comment with the mentioned person ids.
- **API and events:** a `mention.created` event and the notification path.
- **UI:** The mention picker limited to readers and the hourly cap notice.
- **Repo placement:** `packages/core/src/permissions/mentions.ts` (new).
- **Dependencies:** PRM-520, PRM-480, ENC-402.
- **Acceptance:**
  - [ ] The picker lists readers only.
  - [ ] A non reader mention stays plain text.
  - [ ] A block suppresses the notification without an error.
  - [ ] The hourly cap applies per person per item.
  - [ ] Group mentions respect the cap.
  - [ ] The locked screen carries no comment text.
  - [ ] A mention never grants access.
- **Test plan:** a mention fixture test per case, a cap test with a fake clock.
- **Sources:** our design.
- **Baseline:** `[ ]` no mentions module exists.
- **Arabic and RTL:** The notification names the item as stored and the mention marker keeps its own direction.

### PRM-522 Editing a comment

- **Parent / sub-features:** parent PRM-520
- **What it does:** A comment can be edited for 15 minutes, and after that an edit is a new comment, so a thread cannot be rewritten.
- **Rules and edge cases:**
  - 1. The author can edit within 15 minutes, and the edited mark shows with the edit time.
  - 2. After 15 minutes the edit action is not offered, and the author can add a new comment that quotes the old one.
  - 3. An owner can hide a comment, which keeps it visible to owners only, with a reason shown to the author.
  - 4. An edit never changes who was mentioned, and a mention added by an edit does not notify, to prevent a late mention reaching someone.
  - 5. The previous text of an edited comment is kept in the audit log for owners, not shown in the thread.
  - 6. An edited comment keeps its original position in the thread, so replies still read in order.
  - 7. A person who lost the comment permission keeps the edit right on their own past comments for the 15 minutes.
- **Data:** an edited at time and a previous text field for the audit.
- **API and events:** `comment.edited` with the previous text in the audit row only.
- **UI:** The edited mark and the hide action for owners.
- **Repo placement:** `packages/core/src/permissions/comments.ts` (new).
- **Dependencies:** PRM-520, PRM-100.
- **Acceptance:**
  - [ ] The 15 minute window is enforced.
  - [ ] No edit after the window, with a quote path.
  - [ ] Owners can hide with a reason.
  - [ ] Edits never add a mention notification.
  - [ ] Previous text is in the audit log only.
  - [ ] Thread order is preserved.
  - [ ] The lost permission case keeps the window.
- **Test plan:** a fake clock edit window test, a mention edit test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The edited mark is a short Arabic word with the time in the reader's timezone.

### PRM-523 Deleting a comment

- **Parent / sub-features:** parent PRM-520
- **What it does:** Deleting a comment leaves a marker in the thread, so replies keep their meaning and nobody can erase a conversation.
- **Rules and edge cases:**
  - 1. The author can delete their own comment, and the thread shows a deleted marker in its place.
  - 2. An owner can delete any comment, and the marker records that an owner removed it, without the owner's name in the thread.
  - 3. The deleted text stays in the audit log for owners, with the deleting person and the time.
  - 4. A comment under legal hold cannot be deleted, and the thread says so when the author tries.
  - 5. A deleted comment's mentions stop notifying immediately.
  - 6. A reply to a deleted comment keeps its own text and shows the marker as its parent.
  - 7. The audit log keeps the text for the workspace retention period, and the thread keeps only the marker.
- **Data:** a deleted at time and a deleted by kind on the comment row.
- **API and events:** `comment.deleted` with the text in the audit row.
- **UI:** The deleted marker and the hold refusal.
- **Repo placement:** `packages/core/src/permissions/comments.ts` (new).
- **Dependencies:** PRM-520, PRM-370, PRM-100.
- **Acceptance:**
  - [ ] The author can delete with a marker.
  - [ ] An owner deletion is marked without a name.
  - [ ] The text is in the audit log.
  - [ ] A hold blocks deletion.
  - [ ] Mentions stop notifying.
  - [ ] Replies keep their text.
  - [ ] Thread keeps only the marker.
- **Test plan:** handler tests per case, a hold test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The marker is one Arabic word and reads as a complete sentence with the parent reply.

### PRM-524 Comments on items a person can no longer read

- **Parent / sub-features:** parent PRM-520; children PRM-481
- **What it does:** Losing read access to an item removes its thread from the person's view, including their own comments.
- **Rules and edge cases:**
  - 1. The thread disappears at the next check, and a notification link opens the item denial.
  - 2. The person's own comments stay in the thread for those who can read it, attributed to them.
  - 3. The person cannot delete their own comments after losing access, and the audit log keeps them.
  - 4. A data export for that person includes the text of their own comments, because it is their writing.
  - 5. A mention of them in a thread they cannot read does not notify, and the picker would not have offered them anyway.
  - 6. Re-granted access brings the thread back with everything that happened while they were away.
  - 7. The thread's history does not record the person's absence, because that would reveal an access change to readers.
- **Data:** none new.
- **API and events:** the comment read path uses the item permission check.
- **UI:** The thread and the denial on a link.
- **Repo placement:** `packages/core/src/permissions/comments.ts` (new).
- **Dependencies:** PRM-520, PRM-481, PRM-100.
- **Acceptance:**
  - [ ] The thread disappears at the next check.
  - [ ] Their comments stay attributed.
  - [ ] No delete after losing access.
  - [ ] A personal export includes their own text.
  - [ ] Mentions do not notify.
  - [ ] Re-grant restores the thread.
  - [ ] No absence record in the thread.
- **Test plan:** an access change fixture test, an export test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The thread rows read right to left and quoted text keeps its own direction.

### PRM-525 Comments and the audit log

- **Parent / sub-features:** parent PRM-520; children PRM-100
- **What it does:** Comment activity is recorded in a form that answers who said what and when, without turning the audit log into a second copy of every thread.
- **Rules and edge cases:**
  - 1. Creating a comment writes a row with the item id, the author, and the time, and not the text.
  - 2. Editing and deleting write rows that do carry the previous text, because the thread no longer shows it.
  - 3. Hiding a comment writes a row with the owner and the reason.
  - 4. The audit view filters by comment activity per item, and the export includes the rows.
  - 5. Comment rows are kept for the workspace retention period, at least 400 days.
  - 6. The rows never include a mention list, because who was mentioned is visible in the comment itself.
  - 7. A person's data export includes their comments in full, taken from the comment table rather than the audit log.
- **Data:** comment rows in the audit table with a kind per transition.
- **API and events:** the audit filter for comment kinds.
- **UI:** The audit view with a comment column.
- **Repo placement:** `packages/core/src/permissions/audit.ts` (new).
- **Dependencies:** PRM-100, PRM-520, PRM-522.
- **Acceptance:**
  - [ ] Creation rows carry no text.
  - [ ] Edit and delete rows carry the previous text.
  - [ ] Hiding carries the owner and reason.
  - [ ] The filter and export work.
  - [ ] Retention is at least 400 days.
  - [ ] No mention lists in rows.
  - [ ] Personal exports come from the comment table.
- **Test plan:** a row shape test per kind, an export test.
- **Sources:** our design.
- **Baseline:** `[~]` the audit table exists in `packages/core/src/db/schema.ts`; no comment kinds.
- **Arabic and RTL:** Comment text in an export keeps its original direction inside the file.

### PRM-526 Comments on a shared link

- **Parent / sub-features:** parent PRM-520; children PRM-290
- **What it does:** A person visiting through a share link can read comments when the link allows it, and cannot comment unless the link grants a named identity.
- **Rules and edge cases:**
  - 1. A link with comments on shows the thread read only, and the composer is hidden with the one line explanation.
  - 2. Anonymous commenting is never offered, because a comment needs a person to attribute it to.
  - 3. A link visitor with a password still has no identity in the workspace, so they cannot comment.
  - 4. A guest who opens the same item through their membership can comment per their role, and the two routes do not merge.
  - 5. A comment made by a member on an item that is also shared by link is visible to link visitors when the link allows comments.
  - 6. Turning comments off on the item hides the thread from link visitors as well.
  - 7. The link's view count and the comment reads are separate numbers, so a busy thread does not inflate views.
- **Data:** a comments allowed flag on the link.
- **API and events:** the link view returns the thread when allowed.
- **UI:** The read only thread and the hidden composer.
- **Repo placement:** `packages/core/src/permissions/comments.ts` (new).
- **Dependencies:** PRM-290, PRM-520, PRM-110.
- **Acceptance:**
  - [ ] Read only thread on a comments allowed link.
  - [ ] No anonymous commenting.
  - [ ] Password visitors cannot comment.
  - [ ] Guest route stays separate.
  - [ ] Member comments are visible per the link.
  - [ ] The item off switch hides the thread.
  - [ ] Views and reads are separate numbers.
- **Test plan:** a link view test per flag, a guest route test.
- **Sources:** our design.
- **Baseline:** `[~]` share links exist per `packages/core/src/share/index.ts`; no comments flag.
- **Arabic and RTL:** The one line is Arabic and the thread reads right to left.

### PRM-527 Comments in a notification digest

- **Parent / sub-features:** parent PRM-520; children PRM-250
- **What it does:** Comment activity can be digested, and a digest carries counts and item titles rather than comment text.
- **Rules and edge cases:**
  - 1. The digest groups by item and gives the number of new comments per item.
  - 2. It carries item titles, which the person can already read, and never comment text.
  - 3. A mention is listed first in the digest, because it expects a reply.
  - 4. The digest respects the hourly mention cap and does not double notify.
  - 5. A person can turn the digest off per workspace and keep mention notifications, which is the common choice.
  - 6. The digest is sent at a time the person chose, and a digest with nothing in it is not sent at all.
  - 7. The digest link opens the workspace, not a specific comment, so a stale link cannot point at deleted text.
- **Data:** a digest preference per person per workspace.
- **API and events:** the digest job.
- **UI:** The digest settings.
- **Repo placement:** `packages/core/src/permissions/comment-digest.ts` (new).
- **Dependencies:** PRM-250, PRM-520, PRM-521.
- **Acceptance:**
  - [ ] Counts per item, no text.
  - [ ] Titles only.
  - [ ] Mentions come first.
  - [ ] The hourly cap is respected.
  - [ ] Per workspace off keeps mentions.
  - [ ] No empty digest.
  - [ ] The link opens the workspace.
- **Test plan:** a digest fixture test, an empty digest test.
- **Sources:** our design.
- **Baseline:** `[ ]` no digest feature exists.
- **Arabic and RTL:** Counts use Arabic plural forms and titles keep their own direction.

### PRM-528 Comment volume and abuse

- **Parent / sub-features:** parent PRM-520; children PRM-120
- **What it does:** A person cannot flood a thread, and a workspace can see who is writing a lot.
- **Rules and edge cases:**
  - 1. The limit is 30 comments per person per item per hour, and the refusal says when they can write again.
  - 2. The limit is per item, so a person can still work across items.
  - 3. Three refusals in an hour raise a notice to the item's owner with the person's name and the count.
  - 4. The workspace security page shows the top five commenters in the last 7 days, with counts and no text.
  - 5. A person can mute a thread, which stops notifications without hiding the thread.
  - 6. Muting is per person per item and does not affect mentions, which are deliberate.
  - 7. The limit response is the standard throttle shape and never reveals another person's volume.
- **Data:** a per person per item counter.
- **API and events:** a `429` with retry after on the comment endpoint.
- **UI:** The refusal with the retry time, the mute action, and the top five list.
- **Repo placement:** `packages/core/src/permissions/comments.ts` (new).
- **Dependencies:** PRM-120, PRM-520, PRM-521.
- **Acceptance:**
  - [ ] The 30 per hour limit is enforced.
  - [ ] The limit is per item.
  - [ ] Three refusals raise a notice.
  - [ ] The top five list shows counts only.
  - [ ] Muting stops notifications only.
  - [ ] Mentions still notify.
  - [ ] No other person's volume is revealed.
- **Test plan:** a limiter test with a fake clock, a mute test.
- **Sources:** our design.
- **Baseline:** `[ ]` no comment limiter exists.
- **Arabic and RTL:** The retry time renders in the reader's timezone and the count uses Arabic digits.

### PRM-529 What comments cannot do

- **Parent / sub-features:** parent PRM-520
- **What it does:** The limits are stated, because a comment thread looks more private than it is.
- **Rules and edge cases:**
  - 1. A comment is visible to everyone who can read the item, and there is no private reply inside a thread.
  - 2. A comment cannot be unsent from a person who already read it, and a delete leaves a marker rather than nothing.
  - 3. A mention cannot reach a person who cannot read the item, and the product does not offer to grant access through a mention.
  - 4. A comment cannot be hidden from an owner, and the owner's view includes hidden comments.
  - 5. A comment in a shared vault is not encrypted from the workspace's other readers; the vault's encryption protects it from the service, not from colleagues.
  - 6. A comment cannot carry an attachment, so a file goes into the item itself where its label applies.
  - 7. Nothing here weakens a permission check, and a conflict between discussion and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text in the comment help.
- **Repo placement:** `packages/core/src/permissions/comments.ts` (new).
- **Dependencies:** PRM-520, PRM-521, PRM-523.
- **Acceptance:**
  - [ ] The visibility limit is stated.
  - [ ] The unsend limit is stated.
  - [ ] The mention limit is stated.
  - [ ] The owner visibility limit is stated.
  - [ ] The colleague visibility limit is stated.
  - [ ] The no attachment rule is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a thread render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
