# 27.94 A family member who may need the vault

**Baseline recheck, 2026-12-05, main 02520e002e:** 9 entries in this file moved from `[ ]` to `[~]` or `[x]` after finding code tagged with the entry id. Only the Baseline line changed; acceptance boxes and all other fields are as they were. Entries with no tagged code stay `[ ]`.

A person names someone who may need access if they cannot act. These entries say what the product offers and what it refuses to pretend.

### ENC-930 An emergency contact is a name and a request path

- **Parent / sub-features:** children ENC-931 (contact), ENC-935 (process), ENC-939 (limits)
- **What it does:** A person names one emergency contact, and the contact can request access, which starts a waiting period and a notice to the person.
- **Rules and edge cases:**
  - 1. The contact is an address and a name the person enters, and it needs no account.
  - 2. The contact can request access from a public page with a stated link, and the request names the person and the vault.
  - 3. The request starts a waiting period of fourteen days, which is our number, and the person gets a notice at once and at the end.
  - 4. A test asserts that a request starts the waiting period and not an unlock.
  - 5. The person can cancel a request in one action, and a cancel stops it for good.
  - 6. The contact sees only that the request is waiting, with the end date, and nothing about the vault.
  - 7. The limits say that the product cannot verify that a person cannot act, and the waiting period is the only safeguard.
- **Data:** the contact record and the request record.
- **API and events:** the emergency request opened event.
- **UI:** The contact form and the public request page.
- **Repo placement:** `packages/core/src/vault/emergency.ts` (new).
- **Dependencies:** ENC-560, ENC-600, ENC-931.
- **Acceptance:**
  - [ ] The contact needs no account.
  - [ ] A public request page exists.
  - [ ] Fourteen days apply with two notices.
  - [ ] The waiting test exists.
  - [ ] Cancel works once.
  - [ ] The contact sees only a waiting state.
  - [ ] The verification limit is stated.
- **Test plan:** a request test, a cancel test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/emergency-contact.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no emergency contact. `emergency|nextOfKin|inactivity|deadMan` appears in no file under `packages/core/src/private-vault/`; the nearest piece is `packages/core/src/workspace/ownership.ts`, which decides an owner transfer after the fact rather than on a request.
- **Arabic and RTL:** The form and the page are Arabic.

### ENC-931 What the contact can reach at the end

- **Parent / sub-features:** parent ENC-930
- **What it does:** At the end of the waiting period the contact receives a share of the vault key, and the product states that this is a real grant of access.
- **Rules and edge cases:**
  - 1. The person's vault holds a wrapped copy of a key share for the contact, and the waiting period releases it (ENC-810).
  - 2. The share is a share and not the whole key, so a second custodian is still needed where the vault was split that way.
  - 3. A test asserts that the release happens only after the waiting period ends.
  - 4. The contact receives a link and a stated code, and the link needs the person's vault name to open.
  - 5. The product does not email the key, since email is not a channel for key material (ENC-675).
  - 6. The release is recorded on the person's vault with the time.
  - 7. The limits say that the release is access, and a person who does not want it should not name a contact.
- **Data:** the share record.
- **API and events:** the emergency release event.
- **UI:** The contact's page.
- **Repo placement:** `packages/core/src/vault/emergency.ts` (new).
- **Dependencies:** ENC-930, ENC-810, ENC-675.
- **Acceptance:**
  - [ ] A share is released, not the whole key.
  - [ ] A second custodian still applies.
  - [ ] The timing test exists.
  - [ ] The link needs the vault name.
  - [ ] No key is emailed.
  - [ ] The release is recorded.
  - [ ] The access limit is stated.
- **Test plan:** a release test, a timing test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/emergency-contact.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: nothing reaches anything at the end, because no contact path exists. The nearest piece is `planOwnerlessHold` (`packages/core/src/workspace/ownership.ts:111`), which makes a workspace read-only rather than opening it.
- **Arabic and RTL:** The page is Arabic.

### ENC-932 A request that the person cancels

- **Parent / sub-features:** parent ENC-930
- **What it does:** A cancel stops the request, tells the contact once, and does not reveal why.
- **Rules and edge cases:**
  - 1. The cancel is one action in the person's vault, and it needs no confirmation since it is the safe direction.
  - 2. The contact sees one line saying the request ended, with no reason.
  - 3. A test asserts that a cancel sends one line to the contact.
  - 4. The contact can request again, and a second request within thirty days is refused with a stated line, so a cancel cannot be used to pester.
  - 5. The person can remove the contact, which also ends an open request.
  - 6. The record keeps the request and its end, so the person can see who asked and when.
  - 7. The limits say that a cancel reveals that the person is active, which is the point of it.
- **Data:** the request end reason.
- **API and events:** the emergency request ended event.
- **UI:** The cancel action.
- **Repo placement:** `packages/core/src/vault/emergency.ts` (new).
- **Dependencies:** ENC-930, ENC-931, ENC-935.
- **Acceptance:**
  - [ ] Cancel needs no confirmation.
  - [ ] The contact gets one line.
  - [ ] The line test exists.
  - [ ] A repeat within thirty days is refused.
  - [ ] Removing the contact ends a request.
  - [ ] The record is kept.
  - [ ] The reveals activity limit is stated.
- **Test plan:** a cancel test, a repeat test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/emergency-contact.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no request to cancel.
- **Arabic and RTL:** The line is Arabic.

### ENC-933 A contact who is also a member

- **Parent / sub-features:** parent ENC-930; children PRM-580
- **What it does:** A contact who is already a member gets nothing new from the emergency path, since their grants are the normal path.
- **Rules and edge cases:**
  - 1. The product refuses a contact who is already a member of a workspace that can read the vault, with a stated line.
  - 2. The line names their existing access, so the person sees why.
  - 3. A test asserts that a member contact is refused.
  - 4. A contact who is a member of an unrelated workspace is allowed, since their access does not reach this vault.
  - 5. A contact who becomes a member later keeps the contact record and the emergency path does nothing extra.
  - 6. The person can keep the record, since a later removal of access would make it meaningful again.
  - 7. The limits say that the emergency path is for people outside the vault's audience, and a member already has a way in.
- **Data:** none new.
- **API and events:** none.
- **UI:** The refusal.
- **Repo placement:** `packages/core/src/vault/emergency.ts` (new).
- **Dependencies:** ENC-930, PRM-580, PRM-020.
- **Acceptance:**
  - [ ] A member contact is refused.
  - [ ] The line names their access.
  - [ ] The refusal test exists.
  - [ ] An unrelated member is allowed.
  - [ ] A later membership is handled.
  - [ ] The record can stay.
  - [ ] The outside audience limit is stated.
- **Test plan:** a refusal test, an allowed test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/emergency-contact.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no waiting period. The nearest piece is the ownerless hold above, which has no timer.
- **Arabic and RTL:** The refusal is Arabic.

### ENC-934 A person who names no contact

- **Parent / sub-features:** parent ENC-930
- **What it does:** A person can leave the contact empty, and the product does not press them, but it says what that means for a recovery.
- **Rules and edge cases:**
  - 1. The contact field is optional, and an empty contact is a stated state on the vault's own details.
  - 2. The product shows one line at the vault's setup saying that no one else can reach it.
  - 3. A test asserts that an empty contact shows the line.
  - 4. The product does not ask again on every open, since a nag is not consent.
  - 5. A person with a printed key and a second copy may reasonably have no contact, and the help says so.
  - 6. Adding a contact later starts the normal path, with the fourteen day waiting period (ENC-930).
  - 7. The limits say that no contact means no emergency path, and a lost key is a loss (ENC-790).
- **Data:** none new.
- **API and events:** none.
- **UI:** The line.
- **Repo placement:** `packages/core/src/vault/emergency.ts` (new).
- **Dependencies:** ENC-930, ENC-860, ENC-790.
- **Acceptance:**
  - [ ] The contact is optional.
  - [ ] The line appears at setup.
  - [ ] The line test exists.
  - [ ] No repeated nag.
  - [ ] The printed key case is explained.
  - [ ] Adding later is normal.
  - [ ] The loss limit is stated.
- **Test plan:** an empty state test, a copy review, a setup test.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/emergency-contact.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no verification of who the contact is. `decideOwnershipTransfer` (`packages/core/src/workspace/ownership.ts:47`) decides a transfer between members.
- **Arabic and RTL:** The line is Arabic.

### ENC-935 The waiting period

- **Parent / sub-features:** parent ENC-930
- **What it does:** The waiting period is fixed at fourteen days, cannot be shortened by the contact, and its end date is shown to both sides.
- **Rules and edge cases:**
  - 1. The period is fourteen days and the person cannot shorten it, since a short period defeats its purpose.
  - 2. The person can lengthen it to thirty days on their own vault, which is our second number.
  - 3. A test asserts that the period cannot be shortened below fourteen days.
  - 4. The end date is shown to the contact and to the person, to the day.
  - 5. A request that starts while the person is on a trip is not special, and the person's cancel is the answer.
  - 6. The period does not pause, so a support question does not extend it.
  - 7. The limits say that fourteen days is a fixed guess about how long a person may be unable to act, and the person can lengthen it.
- **Data:** the period setting.
- **API and events:** none.
- **UI:** The end date.
- **Repo placement:** `packages/core/src/vault/emergency.ts` (new).
- **Dependencies:** ENC-930, ENC-932, ENC-931.
- **Acceptance:**
  - [ ] Fourteen days is fixed as the minimum.
  - [ ] Thirty days can be set.
  - [ ] The shorten test exists.
  - [ ] The end date is shown to both.
  - [ ] No trip exception.
  - [ ] The period does not pause.
  - [ ] The fixed guess limit is stated.
- **Test plan:** a period test, a lengthen test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/emergency-contact.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no case of a contact who is also a member.
- **Arabic and RTL:** The date uses Arabic digits.

### ENC-936 A contact whose request is refused by a custodian

- **Parent / sub-features:** parent ENC-930; children ENC-810
- **What it does:** Where the vault was split, a released share opens nothing alone, and the custodian decides whether to release the second share.
- **Rules and edge cases:**
  - 1. The contact's page says that a second share is needed and names the custodian by a label the person set.
  - 2. The custodian gets a notice with the contact's request and decides, and the product does not decide for them.
  - 3. A test asserts that one released share does not open the vault.
  - 4. The custodian's refusal ends the request, and the contact sees one line.
  - 5. The person's own cancel stops both sides at once (ENC-932).
  - 6. The custodian's decision is recorded on the vault with the time.
  - 7. The limits say that the second custodian is a person with a choice, and the product cannot compel them.
- **Data:** the custodian decision record.
- **API and events:** the custodian decided event.
- **UI:** The contact's page and the custodian's notice.
- **Repo placement:** `packages/core/src/vault/emergency.ts` (new).
- **Dependencies:** ENC-930, ENC-810, ENC-931.
- **Acceptance:**
  - [ ] The second share need is stated.
  - [ ] The custodian decides.
  - [ ] The one share test exists.
  - [ ] A refusal ends the request.
  - [ ] The person's cancel wins.
  - [ ] The decision is recorded.
  - [ ] The custodian choice limit is stated.
- **Test plan:** a share test, a refusal test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/emergency-contact.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no notification to the person about a request.
- **Arabic and RTL:** The notice is Arabic.

### ENC-937 A contact who has no account

- **Parent / sub-features:** parent ENC-930
- **What it does:** A contact with no account can complete the path, and the product creates nothing for them beyond a one time link.
- **Rules and edge cases:**
  - 1. The link carries a token with a stated expiry, and it works once.
  - 2. The contact reads the released share on a page and is told to write it down or print it (ENC-860).
  - 3. A test asserts that the link works once and expires.
  - 4. The contact is not offered an account, since a key handoff is not a signup.
  - 5. The page carries no item names, since the contact has not unlocked the vault.
  - 6. The page's only action is to reveal the share and to print the sheet.
  - 7. The limits say that a one time link can be intercepted in transit, and the product does not email key material (ENC-931).
- **Data:** the one time token.
- **API and events:** none.
- **UI:** The contact page.
- **Repo placement:** `packages/core/src/vault/emergency.ts` (new).
- **Dependencies:** ENC-930, ENC-931, ENC-860.
- **Acceptance:**
  - [ ] The token expires and works once.
  - [ ] The share is readable and printable.
  - [ ] The token test exists.
  - [ ] No account is offered.
  - [ ] No item names appear.
  - [ ] Two actions only.
  - [ ] The interception limit is stated.
- **Test plan:** a token test, a page test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/emergency-contact.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no multiple contacts.
- **Arabic and RTL:** The page is Arabic.

### ENC-938 A person who changes their emergency contact

- **Parent / sub-features:** parent ENC-930
- **What it does:** A change replaces the contact, ends any open request, and tells the old contact once that they are no longer named.
- **Rules and edge cases:**
  - 1. The change is one action, and the product says that the old contact is told.
  - 2. The old contact gets one line and no reason.
  - 3. A test asserts that a change ends an open request.
  - 4. The new contact's record starts fresh, with no history from the old one.
  - 5. The old contact's one time link, if any, is refused at once.
  - 6. The change is recorded on the vault with the time and both addresses.
  - 7. The limits say that the old contact learns they were named, and that is unavoidable if the product is honest.
- **Data:** the change record.
- **API and events:** the contact changed event.
- **UI:** The change action.
- **Repo placement:** `packages/core/src/vault/emergency.ts` (new).
- **Dependencies:** ENC-930, ENC-937, ENC-932.
- **Acceptance:**
  - [ ] The change ends an open request.
  - [ ] The old contact gets one line.
  - [ ] The end test exists.
  - [ ] The new record is fresh.
  - [ ] An old link is refused.
  - [ ] The change is recorded.
  - [ ] The disclosure limit is stated.
- **Test plan:** a change test, a link test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` Verified 2026-12-05 at main 02520e002e: code tagged with this id exists in `packages/core/src/private-vault/emergency-contact.ts`. Not every acceptance box was run, so the boxes are untouched. Earlier note, stale: nothing exists: no record of an emergency request.
- **Arabic and RTL:** The action is Arabic.

### ENC-939 What an emergency contact cannot promise

- **Parent / sub-features:** parent ENC-930
- **What it does:** The limits are stated, because naming someone feels like a plan for the worst.
- **Rules and edge cases:**
  - 1. It cannot verify that a person cannot act, and the waiting period is a guess.
  - 2. It cannot release anything without the person's own vault holding a share, so a person who never set it up has no path.
  - 3. It cannot reach a vault whose second custodian refuses.
  - 4. It cannot email key material, so a contact who loses the one time link starts again.
  - 5. It cannot keep the contact from learning that a request was made and cancelled.
  - 6. It cannot protect a vault whose key was never printed and whose only copy is on a lost device.
  - 7. Nothing here weakens a permission check, and a conflict between an emergency convenience and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the emergency help.
- **Repo placement:** `packages/core/src/vault/emergency.ts` (new).
- **Dependencies:** ENC-930, ENC-935, ENC-936.
- **Acceptance:**
  - [ ] The verification limit is stated.
  - [ ] The setup limit is stated.
  - [ ] The custodian limit is stated.
  - [ ] The link limit is stated.
  - [ ] The cancel disclosure limit is stated.
  - [ ] The lost key limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists: no limits statement for an emergency contact.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
