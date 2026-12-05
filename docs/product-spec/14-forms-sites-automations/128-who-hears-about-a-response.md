# 14.128 Who hears about a response

Header: repo read at branch head `27c70cbd` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the audience for response notifications: not just the owner, but any member with a stake in the form, each with their own subscription. The notification mechanics are FRS-003 (`03-form-publishing-and-responses.md`); the automation path is AUE-001's family, the heavier tool this file never replaces.

Read in the tree before writing:

- FRS-003 (channels, digests, quiet hours - all reused per member here)

### NRS-001 Any member who can see the inbox can subscribe themselves to a form's responses

- **Parent / sub-features:** FRS-003's family.
- **What it does:** Each member with the form's inbox in their role gets a personal subscription toggle on the form: off, digest, or every response, delivered through their own channel settings (FRS-003.1) and quiet hours (FRS-003.3).
- **Rules and edge cases:**
  - 1. The subscription is personal and per form, never a form-level broadcast list the owner edits for others, because signing a colleague up for mail is how notification systems become harassment systems.
  - 2. The owner's own subscription exists by default (FRS-003's current behavior) and can be turned down like any other, because an owner who delegated the inbox to a teammate should not be mailed out of habit.
  - 3. A member who loses the inbox capability (role change, PRM-003) loses the subscription with it, recorded, because mail about responses they may no longer read is a leak wearing a convenience's coat.
  - 4. The digest's content per member is identical to the owner's digest (FRS-003.2): counts and the first three, never tailored per recipient, because one form has one truth and per-recipient versions are a consistency bug farm.
  - 5. A member never sees who else is subscribed, because the subscription list is a social fact the form does not need to publish.
  - 6. A test covers the personal toggle, the role-loss removal and the digest's identical content.
- **Data:** a new migration `0121_response_subscriptions`: `responseSubscriptions` (formId, userId, mode (`off`, `digest`, `each`), createdAt, updatedAt).
- **API and events:** `PUT /api/forms/:id/response-subscription` (self only); delivery through the notification center; no new events.
- **UI:** the toggle on the form's inbox header.
- **Repo placement:** the inbox surface (`apps/web`, `edit`), the delivery fan-out beside FRS-003's sender (`packages/core/src/notification-center/`, `edit`), the migration with the others.
- **Dependencies:** FRS-003; PRM-003.
- **Acceptance:**
  - [ ] Subscriptions are personal; role loss unsubscribes; digests are identical per recipient.
- **Test plan:** the three cases.
- **Sources:** our design.
- **Baseline:** `[~]` owner-only notification exists; the per-member fan-out is `[ ]`.
- **Arabic and RTL:** the toggle and digest localize.

### NRS-002 The subscription is for keeping up, not for watching people, and the copy says which

- **Parent / sub-features:** NRS-001.
- **What it does:** The toggle's help text states what the subscription carries - counts and times, with content behind the inbox permission - because a notification that leaks answer text to a member whose role excludes reading responses is a permission bypass by mail.
- **Rules and edge cases:**
  - 1. A member whose role sees the inbox but not response content (where such a role exists, PRM-003) gets the digest's counts without the first-three details, because the digest's detail level follows the role, never the subscription mode.
  - 2. The receipt email to the respondent (28's family) is untouched by subscriptions; the two mails never merge, because conflating "your answer was recorded" with "someone answered" confuses both senders' intents.
  - 3. A test covers the role-shaped digest content.
- **Data:** none.
- **API and events:** none.
- **UI:** the help text.
- **Repo placement:** with NRS-001.
- **Dependencies:** NRS-001; PRM-003; 28's family.
- **Acceptance:**
  - [ ] Digest detail follows the role; the two mail kinds stay separate.
- **Test plan:** the role test.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** the help text localizes.
