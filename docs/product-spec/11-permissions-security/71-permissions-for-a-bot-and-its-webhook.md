# 11.71 Permissions for a bot and its webhook

A bot is an account that acts without a person present. These entries say what it may reach, who answers for it, and how its access ends.

### PRM-750 A bot is a member with a kind, not a person

- **Parent / sub-features:** children PRM-751 (scopes), PRM-756 (removal), PRM-759 (limits)
- **What it does:** A bot is a workspace member row with the kind bot, so every permission check treats it by id and never by a person's identity.
- **Rules and edge cases:**
  - 1. The member row carries the kind, the creator, the creation time, and the scopes it was granted.
  - 2. A bot cannot be granted a role above the role of the person who created it, checked at creation and on every role change of the creator.
  - 3. A bot has no mailbox, no personal vault, and no calendar of its own.
  - 4. A test asserts that a bot appears in the member list with the bot kind and no email address.
  - 5. A bot's name is unique in the workspace and cannot be a person's display name without a suffix, so a mention is unambiguous.
  - 6. A bot is never counted as a seat for billing purposes, and the member list says so on its row.
  - 7. The limits say that a bot's actions are attributed to the bot and to its creator, and the creator cannot deny having installed it.
- **Data:** the bot member row.
- **API and events:** the bot created event.
- **UI:** The member list row with the bot label.
- **Repo placement:** `packages/core/src/permissions/bot.ts` (new).
- **Dependencies:** PRM-010, PRM-020, PRM-751.
- **Acceptance:**
  - [ ] The row has kind, creator, time and scopes.
  - [ ] The role ceiling is checked twice.
  - [ ] A bot has no mailbox or vault.
  - [ ] The member list test exists.
  - [ ] Names cannot collide with a person's.
  - [ ] Bots are not seats.
  - [ ] The attribution limit is stated.
- **Test plan:** a creation test, a role ceiling test, a member list test.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/permissions/index.ts` defines `PERMISSION_IDS` for people and has no bot kind.
- **Arabic and RTL:** The bot label is Arabic and the bot name keeps its own direction.

### PRM-751 What a bot may reach, in scopes

- **Parent / sub-features:** parent PRM-750
- **What it does:** A bot's reach is a list of named scopes, and a request outside them is denied even when the bot's creator could make it.
- **Rules and edge cases:**
  - 1. Each scope names a resource kind and an action, and the scope list is shown in full on the bot's page.
  - 2. A request outside the scopes is denied with the confirming denial rule (PRM-616), since the bot can reach the workspace.
  - 3. A scope cannot grant admin actions, workspace settings, or billing.
  - 4. A test asserts that a bot with a read scope is denied a write on the same resource.
  - 5. Adding a scope needs the creator's confirmation and is recorded with the actor and the time.
  - 6. A scope on a folder includes the items in it and not the folder's permissions, so a bot cannot share.
  - 7. The limits say that a broad scope is as dangerous as a broad role, and the product does not score a bot's scopes.
- **Data:** the scope rows.
- **API and events:** the scope change event.
- **UI:** The scope list.
- **Repo placement:** `packages/core/src/permissions/bot.ts` (new).
- **Dependencies:** PRM-750, PRM-616, PRM-100.
- **Acceptance:**
  - [ ] Scopes name a kind and an action.
  - [ ] The full list is shown.
  - [ ] Outside scope is denied with the confirming rule.
  - [ ] Admin scopes cannot be granted.
  - [ ] The read versus write test exists.
  - [ ] A folder scope does not include sharing.
  - [ ] The broad scope limit is stated.
- **Test plan:** a scope test, a denial test, a change test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Scope names are Arabic with the resource kind in parentheses.

### PRM-752 A bot that reads a channel

- **Parent / sub-features:** parent PRM-750
- **What it does:** A bot in a channel reads the messages posted after it joined and does not read the channel's history.
- **Rules and edge cases:**
  - 1. The join point is recorded, and a read before it returns nothing for the bot.
  - 2. A person can grant history access explicitly, and that grant is a separate scope with its own confirmation.
  - 3. A bot's read does not include a message in a thread it was not added to, when the channel allows private threads.
  - 4. A test asserts that a newly joined bot reads zero earlier messages.
  - 5. A message deleted after the bot read it is not re-delivered, and the bot cannot fetch it again.
  - 6. A bot cannot read a direct message between two people.
  - 7. The limits say that the product cannot make a bot forget what it already read.
- **Data:** the join point per channel.
- **API and events:** the message event to the bot.
- **UI:** The history access grant.
- **Repo placement:** `packages/core/src/permissions/bot.ts` (new).
- **Dependencies:** PRM-750, PRM-520, PRM-010.
- **Acceptance:**
  - [ ] The join point limits reads.
  - [ ] History access is a separate scope.
  - [ ] Private threads are excluded.
  - [ ] The zero history test exists.
  - [ ] Deleted messages cannot be refetched.
  - [ ] Direct messages are out of reach.
  - [ ] The forgetting limit is stated.
- **Test plan:** a join point test, a thread test, a delete test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The grant text is Arabic.

### PRM-753 A bot that acts as a person

- **Parent / sub-features:** parent PRM-750
- **What it does:** A bot never acts as a person, and any surface that would attribute an action to a person refuses a bot's request.
- **Rules and edge cases:**
  - 1. A request from a bot that names a person as the actor is refused with a stated error.
  - 2. A bot's action is attributed to the bot and shows its creator in the record.
  - 3. A bot cannot sign a document, approve a share, or cast a vote, since each is a person's act.
  - 4. A test asserts that a bot cannot submit a form that requires a person's signature.
  - 5. A bot may post a message in its own name in a channel it can reach.
  - 6. A bot's message is labelled with the bot name and cannot be edited to look like a person's.
  - 7. The limits say that a bot posting in a person's words can still mislead a reader, and the label is the only guard.
- **Data:** none new.
- **API and events:** none.
- **UI:** The bot label on messages.
- **Repo placement:** `packages/core/src/permissions/bot.ts` (new).
- **Dependencies:** PRM-750, PRM-620, PRM-503.
- **Acceptance:**
  - [ ] A person actor from a bot is refused.
  - [ ] Actions name the bot and its creator.
  - [ ] Signing, approving and voting are refused.
  - [ ] The signature form test exists.
  - [ ] Posting in its own name works.
  - [ ] The label cannot be removed.
  - [ ] The misleading limit is stated.
- **Test plan:** a person actor test, a signing test, a label test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The label is Arabic and the bot name keeps its direction.

### PRM-754 The token a bot uses

- **Parent / sub-features:** parent PRM-750; children PRM-755
- **What it does:** A bot authenticates with a token that is shown once, is scoped to the bot, and can be replaced without deleting the bot.
- **Rules and edge cases:**
  - 1. The token is shown once at creation and is stored only as a hash, so it cannot be read again.
  - 2. The token carries the bot id, and a token presented for another bot is refused.
  - 3. Replacing the token invalidates the old one at once and gives a one hour overlap only if the creator asks for it.
  - 4. A test asserts that the stored value is not the token.
  - 5. The bot's page shows the last use time to the hour and the origin it came from.
  - 6. A token that is unused for 90 days is marked as idle, and the creator gets one notice.
  - 7. The limits say that a token copied by someone else works until it is replaced, since the product cannot tell the two apart.
- **Data:** the token hash, the last use row.
- **API and events:** the token replaced event.
- **UI:** The token panel with the one time reveal.
- **Repo placement:** `packages/core/src/permissions/bot.ts` (new).
- **Dependencies:** PRM-750, PRM-751, PRM-125.
- **Acceptance:**
  - [ ] The token is shown once and stored hashed.
  - [ ] It is bound to its bot.
  - [ ] Replacement is immediate, with an opt in overlap.
  - [ ] The hash test exists.
  - [ ] Last use and origin are shown.
  - [ ] Idle tokens get one notice.
  - [ ] The copied token limit is stated.
- **Test plan:** a token reveal test, a replacement test, an idle test.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/permissions/index.ts` has no token table, and tokens elsewhere are PRM-125..136 for people.
- **Arabic and RTL:** The token is Latin and the panel text is Arabic.

### PRM-755 A token used from an unexpected place

- **Parent / sub-features:** parent PRM-754
- **What it does:** A token used from a new origin is allowed once and then held until the creator confirms, which catches a copied token without breaking a moved bot.
- **Rules and edge cases:**
  - 1. The first request from a new origin is allowed, since a bot may be deployed to a new host.
  - 2. The second request from the same new origin is held and the creator gets one notice with the origin.
  - 3. A held request returns a stated error and is not retried by the product.
  - 4. The creator can confirm the origin, and then the origin is remembered for that bot.
  - 5. A test asserts that the second request from a new origin is held.
  - 6. The origin list per bot is capped at 20 entries, and the oldest is dropped with a note.
  - 7. The limits say that a bot deployed behind a changing address looks like a new origin every time, and the creator can turn the check off for that bot.
- **Data:** the origin rows per bot.
- **API and events:** the origin held event.
- **UI:** The notice and the confirm action.
- **Repo placement:** `packages/core/src/permissions/bot.ts` (new).
- **Dependencies:** PRM-754, PRM-280, PRM-040.
- **Acceptance:**
  - [ ] The first new origin request passes.
  - [ ] The second is held with one notice.
  - [ ] The error is stated and not retried.
  - [ ] Confirming remembers the origin.
  - [ ] The hold test exists.
  - [ ] The list caps at 20.
  - [ ] The check can be turned off per bot.
- **Test plan:** a hold test, a confirm test, a cap test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The notice is Arabic and the origin stays Latin.

### PRM-756 Removing a bot

- **Parent / sub-features:** parent PRM-750
- **What it does:** Removing a bot ends its access at once, keeps what it wrote, and shows what will stop working.
- **Rules and edge cases:**
  - 1. The removal confirmation lists the webhooks and integrations that will stop, with a count.
  - 2. Removal invalidates the token, deletes the scope rows, and leaves the member row as removed for the record.
  - 3. Messages and files the bot created stay, attributed to the removed bot.
  - 4. A test asserts that a request with the old token fails after removal.
  - 5. The removal is available to a workspace admin and to the bot's creator.
  - 6. Shares the bot created are revoked with the removal, since the bot cannot be asked to maintain them.
  - 7. The limits say that an item the bot copied elsewhere before removal stays wherever it went.
- **Data:** the removed member row.
- **API and events:** the bot removed event.
- **UI:** The confirmation with the count.
- **Repo placement:** `packages/core/src/permissions/bot.ts` (new).
- **Dependencies:** PRM-750, PRM-754, PRM-740.
- **Acceptance:**
  - [ ] The confirmation lists what stops.
  - [ ] The token is invalidated and scopes deleted.
  - [ ] The bot's items stay attributed.
  - [ ] The old token test exists.
  - [ ] Admin and creator can remove.
  - [ ] Bot shares are revoked.
  - [ ] The copied item limit is stated.
- **Test plan:** a removal test, a token test, a share revoke test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The confirmation is Arabic with the count in Arabic digits.

### PRM-757 A webhook that posts into the workspace

- **Parent / sub-features:** parent PRM-750; children PRM-758
- **What it does:** An incoming webhook can create one kind of item in one place, and it cannot read anything.
- **Rules and edge cases:**
  - 1. A webhook is configured with one target channel or folder and one item kind.
  - 2. It has write only access, so a webhook cannot be used to read the workspace.
  - 3. The request body is bounded (PRM-600), and a larger body is refused with a stated error.
  - 4. A test asserts that a read request through a webhook address is refused.
  - 5. Each post is recorded with the webhook name and the time, and the record has no request body.
  - 6. A webhook address can be rotated, and the old address stops working at once.
  - 7. The limits say that anyone holding the address can post, and the address is the only secret.
- **Data:** the webhook row with its target and kind.
- **API and events:** the webhook posted event.
- **UI:** The webhook panel.
- **Repo placement:** `packages/core/src/permissions/bot.ts` (new).
- **Dependencies:** PRM-750, PRM-600, PRM-010.
- **Acceptance:**
  - [ ] One target and one kind.
  - [ ] Write only.
  - [ ] Bodies are bounded.
  - [ ] The read refusal test exists.
  - [ ] Records have no body.
  - [ ] Rotation stops the old address.
  - [ ] The address as secret limit is stated.
- **Test plan:** a post test, a read refusal test, a rotation test.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/bounded-body.ts` bounds request bodies, and no webhook target exists.
- **Arabic and RTL:** The panel text is Arabic.

### PRM-758 A webhook that stops answering

- **Parent / sub-features:** parent PRM-757
- **What it does:** An outgoing webhook that fails repeatedly is paused, and the owner sees the failure count and the last response code.
- **Rules and edge cases:**
  - 1. Three failures in a row pause the webhook, and each failure is a non success response or a timeout of 10 seconds.
  - 2. The panel shows the failure count and the last response code, and no response body, since a body may hold anything.
  - 3. A paused webhook delivers nothing and keeps nothing, and the events it would have received are lost rather than queued.
  - 4. A test asserts that a paused webhook receives no delivery.
  - 5. The owner can resume, and resuming sends one test event so the owner sees the result.
  - 6. Redirects are followed at most three times (PRM-280), and a fourth is a failure.
  - 7. The limits say that lost events are not replayed, and a receiver that needs them must read the record itself.
- **Data:** the failure count and last code.
- **API and events:** the paused event.
- **UI:** The panel with the counts.
- **Repo placement:** `packages/core/src/permissions/bot.ts` (new).
- **Dependencies:** PRM-757, PRM-280, PRM-040.
- **Acceptance:**
  - [ ] Three failures pause it.
  - [ ] The count and code are shown without a body.
  - [ ] Nothing is queued while paused.
  - [ ] The no delivery test exists.
  - [ ] Resuming sends one test event.
  - [ ] Redirects stop at three.
  - [ ] The no replay limit is stated.
- **Test plan:** a pause test, a resume test, a redirect test.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/host-policy.ts` sets `MAX_REDIRECT_HOPS` to 3.
- **Arabic and RTL:** The counts use Arabic digits.

### PRM-759 What a bot cannot be trusted with

- **Parent / sub-features:** parent PRM-750
- **What it does:** The limits are stated, because a bot with broad scopes is a standing risk that no check removes.
- **Rules and edge cases:**
  - 1. A bot's token can be copied, and the product cannot tell a copied token from the real one.
  - 2. A bot cannot judge whether a request it makes is appropriate, and the scope list is the only bound.
  - 3. A bot's read history cannot be taken back, even after the bot is removed.
  - 4. A bot cannot hold a secret, since its token is stored as a hash and its configuration is visible to admins.
  - 5. A bot's actions are its creator's responsibility, and the product records the link and does not enforce it.
  - 6. A bot cannot be given a role above its creator, and that ceiling falls when the creator's role falls.
  - 7. Nothing here weakens a permission check, and a conflict between a more capable bot and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the bots help.
- **Repo placement:** `packages/core/src/permissions/bot.ts` (new).
- **Dependencies:** PRM-750, PRM-754, PRM-756.
- **Acceptance:**
  - [ ] The copied token limit is stated.
  - [ ] The judgement limit is stated.
  - [ ] The read history limit is stated.
  - [ ] The secret limit is stated.
  - [ ] The creator responsibility limit is stated.
  - [ ] The role ceiling is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
