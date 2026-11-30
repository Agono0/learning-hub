# 11.105 A calendar feed read by a program

A feed lets a calendar app read dated items by address. These entries say who can read it and how it stops.

### PRM-1090 A feed address is a key

- **Parent / sub-features:** children PRM-1091 (scope), PRM-1092 (rotation), PRM-1097 (limits)
- **What it does:** A person can make a read only calendar feed of the items they can see, and the address works for any program that holds it.
- **Rules and edge cases:**
  - 1. The feed address carries a random token of at least 128 bits and no user id.
  - 2. A feed shows only items the owner can read at the moment of the request.
  - 3. A feed never shows an item whose audience is only the owner and a vault (ENC-560 is the link rule).
  - 4. A test asserts that the token is not derivable from the owner's id.
  - 5. The address is shown once at creation, and the screen then shows only the last four characters.
  - 6. The owner can have at most five feeds, and the sixth is refused with a stated reason.
  - 7. The limits say that anyone holding the address reads the feed until it is revoked.
- **Data:** a feed row with owner, token hash, scope, and last read time.
- **API and events:** feed created and feed read events.
- **UI:** The feeds screen.
- **Repo placement:** `packages/core/src/permissions/feed.ts` (new).
- **Dependencies:** PRM-010, PRM-410, PRM-1091, PRM-1092, PRM-1097
- **Acceptance:**
  - [ ] The token has 128 bits.
  - [ ] The feed shows current access only.
  - [ ] Vault items are excluded.
  - [ ] The derivation test exists.
  - [ ] The address is shown once.
  - [ ] The cap is five.
  - [ ] The holder limit is stated.
- **Test plan:** a token test, a scope test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no feed module exists.
- **Arabic and RTL:** The feed screen and the stated limit are in Arabic.

### PRM-1091 What a feed can show

- **Parent / sub-features:** parent PRM-1090
- **What it does:** A feed has a scope, such as one folder, one label, or everything the owner can read, and the scope can only narrow what the owner sees.
- **Rules and edge cases:**
  - 1. A scope is chosen at creation and cannot be widened later, since widening changes what a held address reveals.
  - 2. A feed of one folder follows the folder's items and not the folder's later parent.
  - 3. A feed entry shows a title, a date, and a link, and never the body.
  - 4. A test asserts that no feed entry carries body text.
  - 5. An item the owner loses access to leaves the feed on the next read.
  - 6. A private title is shown to the feed as the title the owner sees, and a redacted title stays redacted.
  - 7. The limits say that a title can be sensitive and the owner chooses the scope with that in mind.
- **Data:** the scope on the feed row.
- **API and events:** none new.
- **UI:** The scope picker.
- **Repo placement:** `packages/core/src/permissions/feed.ts` (new).
- **Dependencies:** PRM-1090, PRM-800
- **Acceptance:**
  - [ ] Scope is fixed at creation.
  - [ ] A folder feed follows the folder.
  - [ ] Entries carry no body.
  - [ ] The body test exists.
  - [ ] Lost access removes an entry.
  - [ ] Redaction holds.
  - [ ] The title limit is stated.
- **Test plan:** a scope test, a body test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Titles in a feed are shown as written, including Arabic, and the picker is Arabic.

### PRM-1092 Rotating a feed address

- **Parent / sub-features:** parent PRM-1090
- **What it does:** The owner can replace a feed's address, and the old address stops working at once.
- **Rules and edge cases:**
  - 1. Rotation issues a new token and revokes the old one in one step.
  - 2. The old address returns a stable not found answer, never a redirect.
  - 3. A test asserts that the old token fails on the next request.
  - 4. Rotation keeps the scope and the name of the feed.
  - 5. A rotation is logged with the owner and the time and never with the token.
  - 6. The screen says that every program using the old address must be updated.
  - 7. The limits say that a program cached the old data and rotation cannot recall it.
- **Data:** the revoked flag on the token.
- **API and events:** feed rotated event.
- **UI:** The rotate button.
- **Repo placement:** `packages/core/src/permissions/feed.ts` (new).
- **Dependencies:** PRM-1090, PRM-1030
- **Acceptance:**
  - [ ] Rotation is one step.
  - [ ] The old token fails.
  - [ ] The answer is not found.
  - [ ] The test exists.
  - [ ] The scope is kept.
  - [ ] The log omits the token.
  - [ ] The cache limit is stated.
- **Test plan:** a rotation test, a log test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The rotate dialog is Arabic.

### PRM-1093 A feed when the owner leaves

- **Parent / sub-features:** parent PRM-1090
- **What it does:** When a person leaves the workspace, their feeds stop at once, and the items stay.
- **Rules and edge cases:**
  - 1. Removal of the member revokes every feed they own in the same transaction.
  - 2. A feed owned by a guest ends when the guest's access ends (PRM-800).
  - 3. A test asserts that no feed answers after the owner is removed.
  - 4. A feed is not transferred, since the scope came from the old owner's access.
  - 5. The workspace owner can list feeds by owner and revoke any of them.
  - 6. The owner's last read time is shown so a review can see which feeds were live.
  - 7. The limits say that data already read by a program stays with it.
- **Data:** none new.
- **API and events:** feed revoked by removal event.
- **UI:** The admin feeds list.
- **Repo placement:** `packages/core/src/permissions/feed.ts` (new).
- **Dependencies:** PRM-1090, PRM-800, PRM-410
- **Acceptance:**
  - [ ] Removal revokes feeds.
  - [ ] Guest feeds end with access.
  - [ ] The test exists.
  - [ ] Feeds are not transferred.
  - [ ] The owner can revoke any feed.
  - [ ] Last read is shown.
  - [ ] The read data limit is stated.
- **Test plan:** a removal test, a guest test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The list is Arabic and sorted by the Arabic name.

### PRM-1094 Too many reads of a feed

- **Parent / sub-features:** parent PRM-1090
- **What it does:** A feed is read by programs on a timer, and the service limits the rate so a loop cannot become a load problem.
- **Rules and edge cases:**
  - 1. A feed allows 60 reads per hour per token, and the 61st gets a stated retry after.
  - 2. The limit is per token and not per address of the caller.
  - 3. A test asserts that the 61st read is refused with a retry after.
  - 4. A refused read is cheap and does not run the permission query.
  - 5. Repeated refusals for one token raise a note to the owner.
  - 6. Reads from a revoked token are counted apart so noise is not mistaken for use.
  - 7. The limits say that the rate is our number and a heavy workspace may ask for more.
- **Data:** a counter per token and hour.
- **API and events:** feed throttled event.
- **UI:** The owner's note.
- **Repo placement:** `packages/core/src/permissions/feed.ts` (new).
- **Dependencies:** PRM-1090, PRM-1030
- **Acceptance:**
  - [ ] The limit is 60 per hour.
  - [ ] The limit is per token.
  - [ ] The test exists.
  - [ ] Refusals skip the query.
  - [ ] The owner is told.
  - [ ] Revoked reads are separate.
  - [ ] The number is marked ours.
- **Test plan:** a limit test, a cost test, a copy review.
- **Sources:** our design, marked proposal.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The retry note is Arabic.

### PRM-1095 A feed in a time zone

- **Parent / sub-features:** parent PRM-1090
- **What it does:** A feed carries dates with a time zone so a calendar shows the same moment to everyone.
- **Rules and edge cases:**
  - 1. Dated items are written with an explicit zone and never as floating times.
  - 2. An all day item is written as a date and not a moment.
  - 3. A test asserts that an item at 23:30 in one zone does not move a day in another.
  - 4. The zone comes from the item, with the owner's zone as a fallback.
  - 5. A change of the owner's zone does not rewrite old items.
  - 6. The screen shows the zone the feed uses.
  - 7. The limits say that a calendar program may still display in its own zone.
- **Data:** the zone on the item.
- **API and events:** none.
- **UI:** The zone line.
- **Repo placement:** `packages/core/src/permissions/feed.ts` (new).
- **Dependencies:** PRM-1090
- **Acceptance:**
  - [ ] Zones are explicit.
  - [ ] All day is a date.
  - [ ] The test exists.
  - [ ] The fallback is the owner's zone.
  - [ ] Old items stay.
  - [ ] The screen shows the zone.
  - [ ] The display limit is stated.
- **Test plan:** a zone test, a day test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Dates in Arabic locale are displayed by the app and the feed keeps ASCII digits.

### PRM-1096 Reading the feed log

- **Parent / sub-features:** parent PRM-1090
- **What it does:** The owner can see when each feed was read and from what kind of program, and cannot see the reader's identity because the service does not know it.
- **Rules and edge cases:**
  - 1. The log keeps the time, the user agent family, and the result.
  - 2. The log does not keep an address of the caller beyond a country.
  - 3. A test asserts that no full address is stored.
  - 4. Entries older than 30 days are dropped.
  - 5. A read from an unusual program family is flagged once.
  - 6. The log is readable only by the owner and a workspace owner.
  - 7. The limits say that the log shows use and does not show who.
- **Data:** a feed read log with a short life.
- **API and events:** feed read event.
- **UI:** The feed log view.
- **Repo placement:** `packages/core/src/permissions/feed.ts` (new).
- **Dependencies:** PRM-1090, PRM-410
- **Acceptance:**
  - [ ] The log keeps three fields.
  - [ ] No full address is kept.
  - [ ] The test exists.
  - [ ] The life is 30 days.
  - [ ] Unusual programs are flagged.
  - [ ] Two readers only.
  - [ ] The who limit is stated.
- **Test plan:** a log test, a retention test, a copy review.
- **Sources:** our design, marked proposal.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The log labels are Arabic.

### PRM-1097 What a feed cannot promise

- **Parent / sub-features:** parent PRM-1090
- **What it does:** The feed states plainly what it cannot do.
- **Rules and edge cases:**
  - 1. A feed cannot tell who holds the address.
  - 2. A feed cannot take back data a program has fetched.
  - 3. A feed cannot stop a person from posting the address.
  - 4. A feed cannot hide that an item exists on that date.
  - 5. A feed cannot protect a title from the person who reads it.
  - 6. A feed cannot make a calendar program treat the data safely.
  - 7. The screen shows this list at creation.
- **Data:** none.
- **API and events:** none.
- **UI:** The creation screen.
- **Repo placement:** `packages/core/src/permissions/feed.ts` (new).
- **Dependencies:** PRM-1090
- **Acceptance:**
  - [ ] Six limits are stated.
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
