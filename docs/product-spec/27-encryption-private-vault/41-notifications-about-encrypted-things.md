# 27.41 Notifications about encrypted things

**Status:** reachable - `packages/core/src/private-vault/notification-timing.ts` exists and the import graph reaches it; `packages/core/tests/private-vault-notifications.test.ts` imports it; not driven in a browser.

A push notification is the one place vault metadata leaves the device on purpose. These entries keep that from becoming the leak.

### ENC-400 What a notification may carry

- **Parent / sub-features:** children ENC-401 (payload), ENC-402 (lock screen), ENC-403 (timing), ENC-409 (limits)
- **What it does:** A vault notification carries an event kind and a count, and never an item title, a body, or a person's name from inside the vault.
- **Rules and edge cases:**
  - 1. The allowed fields are the event kind, a count, and a timestamp, and nothing else.
  - 2. The payload is built on the device, not on the server, whenever the event originates on the device.
  - 3. A notification for a sync event says only that the vault updated, with no item reference.
  - 4. A notification for a conflict says the number of items needing attention, with no titles.
  - 5. The server never learns which notification text was shown, only that a wake was sent.
  - 6. The default text is written in the app's language and stored locally, so the server does not need the person's language.
  - 7. A test asserts the payload for each event kind against an allow list of fields.
- **Data:** a local notification template per event kind.
- **API and events:** a wake message with a kind and a count only.
- **UI:** The notification settings with the default text shown.
- **Repo placement:** `packages/core/src/vault/notifications.ts` (new).
- **Dependencies:** ENC-170, ENC-401.
- **Acceptance:**
  - [x] Only the three fields are allowed.
  - [x] Device originated events build the payload locally.
  - [x] Sync notifications carry no item reference.
  - [x] Conflict notifications carry a count only.
  - [x] The server learns only that a wake was sent.
  - [x] Templates are local.
  - [x] The allow list test exists.
- **Test plan:** a payload test per event kind, a network assertion that no title leaves the device.
- **Sources:** our design.
- **Baseline:** `[x]` the payload allow list, the local template keys and the device-side build exist in `packages/core/src/private-vault/notifications.ts`. The notification settings screen is not built.
- **Arabic and RTL:** The templates exist per language, and a count uses the plural form for its band.

### ENC-401 The push payload and the provider

- **Parent / sub-features:** parent ENC-400
- **What it does:** The push provider sees an empty or generic payload, so a provider compromise reveals almost nothing about the vault.
- **Rules and edge cases:**
  - 1. The payload sent through the platform push service is a wake signal with no text, and the app composes the text locally.
  - 2. Where the platform requires some text to display, the text is the generic string stored in the app's bundle, identical for every vault event.
  - 3. The payload never contains an item id, a workspace id, or a person id.
  - 4. The payload carries no size field that would reveal the item's length.
  - 5. The provider's message id is not stored with the event, so a provider record cannot be joined to an event.
  - 6. A person who turns off notifications gets no wake at all, and the vault still syncs when opened.
  - 7. The payload shape is checked in a test against the exact bytes expected, so a field added later fails the test.
- **Data:** none stored beyond the local template.
- **API and events:** the wake message shape.
- **UI:** The notifications toggle with a line saying notifications carry no content.
- **Repo placement:** `packages/core/src/vault/notifications.ts` (new).
- **Dependencies:** ENC-400, ENC-403.
- **Acceptance:**
  - [x] The payload is a wake signal with no text.
  - [x] Any required text is one generic string.
  - [x] No ids are in the payload.
  - [x] No size field is in the payload.
  - [x] The provider message id is not stored.
  - [x] Turning notifications off stops the wake.
  - [x] The exact bytes test exists.
- **Test plan:** a byte level payload test, a toggle test.
- **Sources:** our design.
- **Baseline:** `[x]` the provider payload shape and its exact bytes exist in `packages/core/src/private-vault/notifications.ts`. The toggle screen is not built.
- **Arabic and RTL:** The one line under the toggle is a single Arabic sentence.

### ENC-402 What shows on a locked screen

- **Parent / sub-features:** parent ENC-400
- **What it does:** The locked screen shows the minimum, and a person can make it show less.
- **Rules and edge cases:**
  - 1. The default locked screen text names the app and the event kind, with no counts.
  - 2. A person can choose to hide all vault notifications on the locked screen, and then only the app name appears.
  - 3. The setting is per device and stored locally.
  - 4. The locked screen never shows a count for a conflict, because a count reveals that there are items at all.
  - 5. The setting applies to the platform's own lock screen preview, which the app cannot otherwise control, and the settings text says so.
  - 6. A notification for a key change never appears on the locked screen, only inside the app after unlock.
  - 7. The choice is honoured after an app update, and a test asserts it.
- **Data:** a per device setting with three levels: full, kind only, app name only.
- **API and events:** none.
- **UI:** The three level setting with the lock screen preview.
- **Repo placement:** `packages/core/src/vault/notifications.ts` (new).
- **Dependencies:** ENC-400, ENC-140.
- **Acceptance:**
  - [x] The default shows the app name and the kind.
  - [x] The hide all option exists.
  - [x] The setting is per device and local.
  - [x] No counts on the locked screen.
  - [x] The platform preview limit is stated. (The rule is a constant the settings text reads; the text is not built.)
  - [x] Key change notifications stay in app.
  - [x] The setting survives an update.
- **Test plan:** a settings test per level, an update persistence test.
- **Sources:** our design.
- **Baseline:** `[x]` the three levels and the locked screen template keys exist in `packages/core/src/private-vault/notifications.ts`. The settings screen and the platform preview are not built.
- **Arabic and RTL:** The three level labels are short Arabic words that fit one line each.

### ENC-403 Timing is metadata too

- **Parent / sub-features:** parent ENC-400
- **What it does:** When a notification arrives is itself information, so the vault batches and delays to blunt the signal.
- **Rules and edge cases:**
  - 1. Sync notifications are batched into one wake per five minutes at most, so a burst of edits does not produce a burst of wakes.
  - 2. A notification is not sent between 22:00 and 07:00 in the person's local time unless they turned quiet hours off.
  - 3. The wake does not carry the exact save time, and the local text shows a rounded time such as a few minutes ago.
  - 4. A person can set a fixed delivery window, such as once at 08:00, and then all vault wakes collapse into one.
  - 5. The batching window is measured on the device clock, and the drift rule applies (ENC-374).
  - 6. The vault never sends a wake to announce that nothing happened, so a silent period means nothing at all.
  - 7. The settings text says plainly that batching reduces but does not remove the timing signal.
- **Data:** a last wake time per device and the quiet hours setting.
- **API and events:** the wake message without a save time.
- **UI:** The quiet hours and delivery window settings.
- **Repo placement:** `packages/core/src/vault/notification-timing.ts` (new).
- **Dependencies:** ENC-400, ENC-374, ENC-320.
- **Acceptance:**
  - [x] Batching is one wake per five minutes.
  - [x] Quiet hours default to 22:00 to 07:00.
  - [x] The wake carries no exact save time.
  - [x] The fixed window option exists.
  - [x] The device clock rule applies.
  - [x] No wake is sent for nothing.
  - [x] The batching limit is stated. (The rule is a function the settings text reads; the text is not built.)
- **Test plan:** a batching test with a fake clock, a quiet hours test across a timezone boundary.
- **Sources:** our design.
- **Baseline:** `[x]` batching, quiet hours, the fixed window and the rounded label exist in `packages/core/src/private-vault/notification-timing.ts`. The quiet hours and delivery window screens are not built.
- **Arabic and RTL:** Times use the 24 hour clock in Arabic and the reader's timezone.

### ENC-404 Notifications in a shared vault

- **Parent / sub-features:** parent ENC-400; children ENC-120
- **What it does:** A shared vault notification names neither the item nor the person who changed it.
- **Rules and edge cases:**
  - 1. The notification says the shared vault updated, with the vault's name only if the person chose to show vault names.
  - 2. The default hides the vault name, so the locked screen shows the app name and the kind.
  - 3. The person who made the change is never named in a notification, because the name would be readable on a locked screen.
  - 4. A notification for an item the person lost access to is not sent, because the catch up removes it before the wake would fire.
  - 5. A notification for a new item shared with the person says a new item is available, with no title and no sharer name.
  - 6. The in app notification list, after unlock, may show names, because it is behind the lock.
  - 7. The settings text says which of the two surfaces shows names.
- **Data:** a per person setting for showing vault names.
- **API and events:** the wake carries no vault name by default.
- **UI:** The setting and the in app list.
- **Repo placement:** `packages/core/src/vault/notifications.ts` (new).
- **Dependencies:** ENC-120, ENC-400, ENC-377.
- **Acceptance:**
  - [x] The vault name is opt in.
  - [x] The default hides it.
  - [x] No person is named in a notification.
  - [x] No notification for a lost item.
  - [x] New shares say only that an item is available.
  - [x] The in app list may show names.
  - [ ] The settings text names both surfaces.
- **Test plan:** a payload test per case, a settings test.
- **Sources:** our design.
- **Baseline:** `[x]` the shared vault notice rules exist in `packages/core/src/private-vault/notifications.ts`. No shared vault surface is built.
- **Arabic and RTL:** The settings text is Arabic and the vault name keeps its own direction when shown.

### ENC-405 Notifications when a device is locked out

- **Parent / sub-features:** parent ENC-400; children ENC-330
- **What it does:** A key change, a revocation, or a removal produces a notification only in a form that helps without telling an attacker anything.
- **Rules and edge cases:**
  - 1. A key change notification appears in app after unlock, never on the locked screen.
  - 2. A device removal is shown as a full screen state on the next open, not as a notification, because a notification could be dismissed by the wrong person.
  - 3. A notification for a failed unlock attempt count is not sent at all, because it would tell an attacker that the device is being tried.
  - 4. A notification that the vault needs a new sign in is sent, because the person needs to act, and it carries no reason.
  - 5. The email or message to the account address for a revocation is separate from the device notification and follows the notification preferences for security messages, which cannot be turned off.
  - 6. The security message names the device by a label the person set, or a generic label, and never by location.
  - 7. The vault never notifies a device about its own removal, because it cannot after removal, and the in app state covers that case.
- **Data:** a device label set by the person.
- **API and events:** the security message path, separate from the wake path.
- **UI:** The full screen removal state and the security message.
- **Repo placement:** `packages/core/src/vault/notifications.ts` (new).
- **Dependencies:** ENC-330, ENC-240, ENC-400.
- **Acceptance:**
  - [x] Key change notifications stay in app.
  - [x] Removal is a full screen state.
  - [x] No failed attempt notifications.
  - [x] The new sign in notification carries no reason.
  - [x] Security messages cannot be turned off.
  - [x] Devices are named by label, never location.
  - [x] No self removal notification.
- **Test plan:** a payload test per case, a settings test for the security messages.
- **Sources:** our design.
- **Baseline:** `[x]` the surface per event, the device label rule and the no-self-removal rule exist in `packages/core/src/private-vault/notifications.ts`. The full screen removal state and the security message delivery are not built.
- **Arabic and RTL:** The removal state is two Arabic sentences with one action.

### ENC-406 Email about vault events

- **Parent / sub-features:** parent ENC-400; children ENC-150
- **What it does:** The account email gets the minimum, because email is the least private channel the product uses.
- **Rules and edge cases:**
  - 1. Email is used only for security events: a new device, a removal, a key rotation by another owner, and a recovery request.
  - 2. The email names the event, the device label, and the time, and never an item, a title, or a count of items.
  - 3. The email contains no link that signs the person in, only a link to the account page that requires a fresh sign in.
  - 4. The email is sent once per event, with no digest of vault activity.
  - 5. A person cannot turn security email off, but can change the address, which requires confirming the new address.
  - 6. The email body is the same for every person, with no personalisation beyond the device label and the time.
  - 7. A bounce on the security address is surfaced in app on the next open, because a person who cannot receive it does not know.
- **Data:** the security email address and a bounce flag.
- **API and events:** the security email path.
- **UI:** The in app notice for a bounce.
- **Repo placement:** `packages/core/src/vault/security-mail.ts` (new).
- **Dependencies:** ENC-405, ENC-150.
- **Acceptance:**
  - [x] Only four event kinds use email.
  - [x] No items, titles, or counts.
  - [x] No sign in link.
  - [x] One email per event, no digest.
  - [x] Turning it off is not possible.
  - [x] The body is the same for everyone.
  - [x] A bounce is surfaced in app.
- **Test plan:** a template test asserting no item fields, a bounce test.
- **Sources:** our design.
- **Baseline:** `[x]` the four events, the field allow list, the link rule and the bounce flag exist in `packages/core/src/private-vault/security-mail.ts`. The send path and the in app bounce notice are not built.
- **Arabic and RTL:** The email is sent in the person's chosen language with the device label as stored.

### ENC-407 The notification settings page

- **Parent / sub-features:** parent ENC-400
- **What it does:** The settings page states what each choice hides, so a person can make the trade knowingly.
- **Rules and edge cases:**
  - 1. Each setting has one line saying what it hides, written as the consequence rather than the mechanism.
  - 2. The page shows a preview of the locked screen for the current choice.
  - 3. The page states that batching reduces the timing signal but does not remove it.
  - 4. The page states that the platform's lock screen may show a preview the app cannot fully control.
  - 5. The page states that email cannot be turned off and why.
  - 6. Changing a setting takes effect on the next notification, not on a restart.
  - 7. The page has no dark pattern: the more private option is never hidden behind an extra step.
- **Data:** none new.
- **API and events:** none.
- **UI:** The settings page with the preview.
- **Repo placement:** `apps/web/src/app/settings/vault-notifications.tsx` (new).
- **Dependencies:** ENC-402, ENC-403, ENC-406.
- **Acceptance:**
  - [ ] Every setting has a consequence line.
  - [ ] The preview reflects the choice.
  - [ ] The batching limit is stated.
  - [ ] The platform preview limit is stated.
  - [ ] The email rule is stated.
  - [ ] Changes apply to the next notification.
  - [ ] The private option is one step.
- **Test plan:** a copy review of every line, a preview state test.
- **Sources:** our design.
- **Baseline:** `[~]` settings pages exist and none is about vault notifications: `apps/web/app/settings/` holds `deletions`, `developer`, `devices`, `log-redaction` and `platform-intake`; `apps/web/src/app/settings/vault-notifications.tsx` does not exist.
- **Arabic and RTL:** The page uses Arabic labels and the preview renders right to left.

### ENC-408 Turning notifications off entirely

- **Parent / sub-features:** parent ENC-400
- **What it does:** A person can turn vault notifications off, and the app says what they will miss without arguing about it.
- **Rules and edge cases:**
  - 1. Turning off vault notifications stops every vault wake on that device and nothing else.
  - 2. Security email is unaffected, and the settings page says so.
  - 3. The app says in one sentence that they will not hear about a conflict until they open the app.
  - 4. The choice is per device and does not follow the account to another device.
  - 5. The vault still syncs when opened, so nothing is lost.
  - 6. The setting does not affect in app notices after unlock, which still appear.
  - 7. The choice is recorded locally, and the server learns nothing about it beyond the absence of wakes.
- **Data:** a per device off flag.
- **API and events:** none.
- **UI:** The off toggle with the one sentence.
- **Repo placement:** `packages/core/src/vault/notifications.ts` (new).
- **Dependencies:** ENC-400, ENC-406.
- **Acceptance:**
  - [x] The off switch stops wakes on that device only.
  - [x] Security email is unaffected and stated.
  - [x] The one sentence names the conflict case. (The sentence is a template key; the copy is not built.)
  - [x] The setting is per device.
  - [x] Sync still happens on open.
  - [x] In app notices still appear.
  - [x] The server learns nothing about the choice.
- **Test plan:** a toggle test per surface, a payload assertion after off.
- **Sources:** our design.
- **Baseline:** `[x]` the per device preferences and the off rules exist in `packages/core/src/private-vault/notifications.ts`. The off toggle screen is not built.
- **Arabic and RTL:** The one sentence is a single Arabic sentence with the action named.

### ENC-409 What notifications cannot protect

- **Parent / sub-features:** parent ENC-400
- **What it does:** The limits are stated, because a person may believe silence means nothing happened.
- **Rules and edge cases:**
  - 1. A silent period means nothing happened or notifications are off, and the app cannot tell the person which on a locked screen.
  - 2. The platform's lock screen behaviour is outside the app's control, so a preview may appear even with the strictest setting.
  - 3. A wake itself reveals that something happened at that moment, and batching only reduces the precision.
  - 4. Email delivery is outside the app's control and may arrive late or be filtered.
  - 5. A removed device receives nothing, so the person learns about it on the next open or by email.
  - 6. A person who forwards a notification, or screenshots it, has disclosed whatever it showed.
  - 7. No notification setting weakens encryption, and a conflict between convenience and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text at the bottom of the settings page.
- **Repo placement:** `packages/core/src/vault/notifications.ts` (new).
- **Dependencies:** ENC-400, ENC-405, ENC-406.
- **Acceptance:**
  - [x] The silent period ambiguity is stated.
  - [x] The platform preview limit is stated.
  - [x] The wake timing signal is stated.
  - [x] Email delivery is named as outside.
  - [x] The removed device case is stated.
  - [x] Forwarding and screenshots are named.
  - [x] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a settings page render test.
- **Sources:** our design.
- **Baseline:** `[x]` the seven limits exist in `packages/core/src/private-vault/notifications.ts`. The limits text is not built.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
