# 11.124 Comments left by the public

A public page may allow comments from people with no account. These entries say what that opens.

### PRM-1242 Public comments are held until approved

- **Parent / sub-features:** children PRM-1243, PRM-1244, PRM-1245, PRM-1249
- **What it does:** A comment from an outside person is held until a person with the right approves it.
- **Rules and edge cases:**
  - 1. The held comment is visible to the author of the page and to moderators.
  - 2. A comment holds text only and no links by default.
  - 3. A test asserts that a held comment never appears on the public page.
  - 4. An outside commenter is recorded with a display name they typed and a device token.
  - 5. A moderator can approve, delete, or block the token.
  - 6. The page owner can turn comments off.
  - 7. The limits say that a typed name is not an identity.
- **Data:** a held comment row.
- **API and events:** comment held event.
- **UI:** The moderation list.
- **Repo placement:** `packages/core/src/permissions/public-comments.ts` (new).
- **Dependencies:** PRM-010, PRM-410, PRM-1243, PRM-1244, PRM-1245, PRM-1249
- **Acceptance:**
  - [ ] Comments are held.
  - [ ] Moderators see them.
  - [ ] The page test exists.
  - [ ] Names are typed.
  - [ ] Three actions exist.
  - [ ] Comments can be off.
  - [ ] The name limit is stated.
- **Test plan:** a hold test, an action test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no public comment module exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1243 Links in comments

- **Parent / sub-features:** parent PRM-1242
- **What it does:** A link in a public comment is shown as plain text until a moderator allows it.
- **Rules and edge cases:**
  - 1. Links in text are not made clickable by default.
  - 2. A moderator can make a link live.
  - 3. A test asserts that a held link is not clickable.
  - 4. A live link opens with no referrer and a warning.
  - 5. Known shortener domains are never made live.
  - 6. The limits say that plain text can still be copied.
- **Data:** a link allow flag.
- **API and events:** link allowed event.
- **UI:** The moderation row.
- **Repo placement:** `packages/core/src/permissions/public-comments.ts` (new).
- **Dependencies:** PRM-1242
- **Acceptance:**
  - [ ] Links are plain by default.
  - [ ] Moderators can allow one.
  - [ ] The test exists.
  - [ ] Live links drop the referrer.
  - [ ] Shorteners are refused.
  - [ ] The copy limit is stated.
- **Test plan:** a link test, a domain test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1244 Replies and mentions

- **Parent / sub-features:** parent PRM-1242
- **What it does:** An outside commenter cannot mention a member and cannot cause a notification beyond the page owner.
- **Rules and edge cases:**
  - 1. A mention from outside is shown as text.
  - 2. Only the page owner may be notified by a public comment.
  - 3. A test asserts that no member notice is sent by a public mention.
  - 4. The owner gets a digest and not one notice each.
  - 5. A reply by a member to a public comment shows the member's name.
  - 6. The limits say that a reply is public.
- **Data:** none.
- **API and events:** none.
- **UI:** The reply box.
- **Repo placement:** `packages/core/src/permissions/public-comments.ts` (new).
- **Dependencies:** PRM-1242
- **Acceptance:**
  - [ ] Outside mentions are text.
  - [ ] Only the owner is notified.
  - [ ] The test exists.
  - [ ] A digest is sent.
  - [ ] Replies show names.
  - [ ] The public limit is stated.
- **Test plan:** a notice test, a mention test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1245 Spam and abuse

- **Parent / sub-features:** parent PRM-1242
- **What it does:** The page limits comments per device and per page and blocks repeat text.
- **Rules and edge cases:**
  - 1. A device may post 5 comments an hour, our number.
  - 2. A page takes at most 100 held comments, and later ones are refused.
  - 3. A test asserts that the 6th comment in an hour is refused.
  - 4. Repeated identical text is dropped after the second copy.
  - 5. A blocked token cannot post again.
  - 6. The limits say that a person can change device.
- **Data:** counters per token and page.
- **API and events:** comment throttled event.
- **UI:** The blocked list.
- **Repo placement:** `packages/core/src/permissions/public-comments.ts` (new).
- **Dependencies:** PRM-1242
- **Acceptance:**
  - [ ] The rate is 5 per hour.
  - [ ] The page cap is 100.
  - [ ] The test exists.
  - [ ] Repeats drop.
  - [ ] Blocks hold.
  - [ ] The device limit is stated.
- **Test plan:** a rate test, a repeat test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1246 Deleting a comment

- **Parent / sub-features:** parent PRM-1242
- **What it does:** A commenter can delete their own comment while their token is the same, and the owner can delete any.
- **Rules and edge cases:**
  - 1. A delete by token needs the same device token.
  - 2. A deleted comment is removed from the page at once.
  - 3. A test asserts that another token cannot delete it.
  - 4. A deleted comment is erased from storage after 30 days, our number.
  - 5. A request by email to delete is a task for the owner.
  - 6. The limits say that a copy may exist.
- **Data:** a deleted time.
- **API and events:** comment deleted event.
- **UI:** The delete link.
- **Repo placement:** `packages/core/src/permissions/public-comments.ts` (new).
- **Dependencies:** PRM-1242
- **Acceptance:**
  - [ ] The token is needed.
  - [ ] Removal is immediate.
  - [ ] The other token test exists.
  - [ ] Erasure is at 30 days.
  - [ ] Email requests are tasks.
  - [ ] The copy limit is stated.
- **Test plan:** a token test, an erase test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1247 Export of comments

- **Parent / sub-features:** parent PRM-1242
- **What it does:** The owner can export comments and the export marks each as outside.
- **Rules and edge cases:**
  - 1. An export holds text, a display name, and a time.
  - 2. It holds no device token.
  - 3. A test asserts that no token is exported.
  - 4. An outside mark is on each row.
  - 5. The export is logged by count.
  - 6. The limits say that a display name can be false.
- **Data:** none.
- **API and events:** comments exported event.
- **UI:** The export button.
- **Repo placement:** `packages/core/src/permissions/public-comments.ts` (new).
- **Dependencies:** PRM-1242
- **Acceptance:**
  - [ ] An export has three fields.
  - [ ] No token is included.
  - [ ] The test exists.
  - [ ] Rows are marked.
  - [ ] The log has a count.
  - [ ] The false name limit is stated.
- **Test plan:** an export test, a mark test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1248 Turning comments into a task

- **Parent / sub-features:** parent PRM-1242
- **What it does:** A moderator can turn a public comment into a task, and the task holds the text and not the commenter's token.
- **Rules and edge cases:**
  - 1. A task copies the text.
  - 2. The task shows a display name only.
  - 3. A test asserts that no token is in the task.
  - 4. The comment stays with its own state.
  - 5. A task is visible to those who can see the task list.
  - 6. The limits say that a task spreads the text to its readers.
- **Data:** a task link.
- **API and events:** comment tasked event.
- **UI:** The task button.
- **Repo placement:** `packages/core/src/permissions/public-comments.ts` (new).
- **Dependencies:** PRM-1242
- **Acceptance:**
  - [ ] A task copies text.
  - [ ] Only a name shows.
  - [ ] The test exists.
  - [ ] The comment keeps its state.
  - [ ] Tasks follow list access.
  - [ ] The spread limit is stated.
- **Test plan:** a task test, a token test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The screen text is Arabic.

### PRM-1249 What this cannot promise

- **Parent / sub-features:** parent PRM-1242
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A public comment cannot prove who wrote it.
  - 2. A public comment cannot stop a copy of text.
  - 3. A public comment cannot stop a person from changing device.
  - 4. A public comment cannot recall a reply.
  - 5. A public comment cannot stop spam fully.
  - 6. A public comment cannot be private.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/permissions/public-comments.ts` (new).
- **Dependencies:** PRM-1242
- **Acceptance:**
  - [ ] The limits are stated.
  - [ ] The screen shows them.
  - [ ] The wording is plain.
  - [ ] No promise exceeds the design.
  - [ ] The list is reviewed with each change.
  - [ ] The copy is tested.
  - [ ] Arabic is reviewed.
- **Test plan:** a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The limits text is Arabic.
