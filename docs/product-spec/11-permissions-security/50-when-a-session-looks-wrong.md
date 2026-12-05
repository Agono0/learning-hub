# 11.50 When a session looks wrong

**Status:** reachable - `packages/core/src/identity-crypto.ts` exists and the import graph reaches it; `packages/core/tests/identity-crypto.test.ts` imports it; not driven in a browser.

An account takeover usually shows up as a session that does not fit the person's own history. These entries define what the product notices and what it does about it.

### PRM-540 Signals the product may use

- **Parent / sub-features:** children PRM-541 (notices), PRM-542 (step up), PRM-543 (false positives), PRM-549 (limits)
- **What it does:** A short list of session signals is collected, and each one is a fact the product can state rather than a score.
- **Rules and edge cases:**
  - 1. The signals are: a new device, a new country, a new network range, an unusual hour for that person, two countries within an hour, and a session from a device that was removed.
  - 2. Each signal is a named fact with the values that triggered it, so a notice can say what happened rather than that something is unusual.
  - 3. The product does not compute a risk score, because a score cannot be explained to the person who receives the notice.
  - 4. Country and network range are derived from the connection, and the product states that they can be wrong for a VPN or a mobile carrier.
  - 5. The unusual hour is computed per person from their own sessions over 30 days, and it needs at least 10 sessions before it can fire.
  - 6. A removed device's session is a hard signal, because removal was a decision.
  - 7. The signal list is in code as one constant, and a test asserts every signal has a notice copy entry.
- **Data:** a `session_signals` record per session with the signals that fired and their values.
- **API and events:** a `session.signal` event per signal.
- **UI:** The session list with the signals shown per session.
- **Repo placement:** `packages/core/src/permissions/session-signals.ts` (new).
- **Dependencies:** PRM-350, PRM-541, PRM-543.
- **Acceptance:**
  - [ ] All six signals exist.
  - [ ] Each carries the values that fired it.
  - [ ] No risk score is computed.
  - [ ] The VPN and carrier caveat is stated.
  - [ ] The hour signal needs 10 sessions.
  - [ ] The removed device signal is hard.
  - [ ] Every signal has a copy entry test.
- **Test plan:** a signal fixture test per kind, a copy coverage test.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/identity-crypto.ts` signs sessions with a 5 minute window; no signal module.
- **Arabic and RTL:** Signal names are short Arabic phrases and country names come from the platform locale.

### PRM-541 What the person is told

- **Parent / sub-features:** parent PRM-540
- **What it does:** A signal produces one notice that names the fact, the device, the time, and the one action that fits.
- **Rules and edge cases:**
  - 1. The notice names the signal in the person's words, such as a sign in from a country you have not used.
  - 2. It names the device label or a generic label, and never a location more precise than a country.
  - 3. It gives the time in the person's timezone and the method used, such as password or passkey.
  - 4. It offers one action: review the session, which opens the session list with that session in view.
  - 5. A high signal, such as a removed device or two countries within an hour, also offers sign out that session in the same notice.
  - 6. The notice goes to the account address and appears in app, and neither can be turned off for these signals.
  - 7. The notice never includes the IP address in the body, only in the session detail after sign in, because a notice can be read on a lock screen.
- **Data:** a notice record per signal per session.
- **API and events:** the security notice path.
- **UI:** The notice and the session list view.
- **Repo placement:** `packages/core/src/permissions/session-notices.ts` (new).
- **Dependencies:** PRM-540, PRM-406, PRM-350.
- **Acceptance:**
  - [ ] The signal is named in plain words.
  - [ ] Device label only, no precise location.
  - [ ] Time in the person's timezone and the method.
  - [ ] One action, review the session.
  - [ ] High signals also offer sign out.
  - [ ] Neither channel can be turned off.
  - [ ] No IP in the notice body.
- **Test plan:** a copy test per signal, a notice channel test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The notice is Arabic and the device label keeps its own direction.

### PRM-542 Step up when the signal is high

- **Parent / sub-features:** parent PRM-540; children PRM-350
- **What it does:** A high signal asks the session for a second factor before it can reach anything new, without ending it outright.
- **Rules and edge cases:**
  - 1. The step up applies to a session with a removed device signal or two countries within an hour, and to any session after a password change.
  - 2. The step up asks for the second factor the account has, and a passkey counts.
  - 3. Until the step up is met, the session can read the session list and sign out, and nothing else.
  - 4. The step up has a 10 minute window, and an unmet window ends the session.
  - 5. A failed step up three times ends the session and raises the signal to the account owner as a notice.
  - 6. The step up never asks for the vault PIN, which is a different secret for a different purpose.
  - 7. A person with no second factor is told to add one, and the session stays limited until they do or it expires.
- **Data:** a step up state per session with a deadline.
- **API and events:** a step up endpoint and a session state.
- **UI:** The limited session screen with the step up action.
- **Repo placement:** `packages/core/src/permissions/session-stepup.ts` (new).
- **Dependencies:** PRM-350, PRM-540.
- **Acceptance:**
  - [ ] The three triggers are enforced.
  - [ ] A passkey is accepted.
  - [ ] The limited session can only review and sign out.
  - [ ] The 10 minute window ends the session.
  - [ ] Three failures end it and notify.
  - [ ] The vault PIN is never asked.
  - [ ] The no second factor path is handled.
- **Test plan:** a step up test per trigger, a window test with a fake clock.
- **Sources:** our design.
- **Baseline:** `[ ]` no step up module exists.
- **Arabic and RTL:** The limited screen is two Arabic sentences with one action.

### PRM-543 False positives and how they are handled

- **Parent / sub-features:** parent PRM-540
- **What it does:** A person who travels or uses a VPN can mark a session as theirs, and that mark teaches the product without weakening the signal list.
- **Rules and edge cases:**
  - 1. The session detail has a this was me action, which records the session as confirmed and stops repeat notices for that device and country pair.
  - 2. A confirmed pair is remembered for 90 days and then forgotten, so a change in pattern is noticed again.
  - 3. The mark never removes the signal from the record; it only stops the notice, so an investigator still sees it.
  - 4. A person can mark a country as usual from the settings page, with a list they can edit.
  - 5. Marking never applies to the removed device signal, because that one is a decision rather than a pattern.
  - 6. The product states in the notice that travel and VPNs cause most of these notices, in one clause, so the notice does not read as an alarm.
  - 7. The mark is recorded with the person and the time, so a reviewer can see who taught the product what.
- **Data:** a confirmed pairs list per person with an expiry.
- **API and events:** a confirm endpoint and `session.confirmed`.
- **UI:** The this was me action and the usual countries list.
- **Repo placement:** `packages/core/src/permissions/session-signals.ts` (new).
- **Dependencies:** PRM-540, PRM-541, PRM-350.
- **Acceptance:**
  - [ ] The confirm action exists.
  - [ ] Confirmed pairs last 90 days.
  - [ ] The signal stays in the record.
  - [ ] The usual countries list is editable.
  - [ ] The removed device signal cannot be confirmed away.
  - [ ] The travel clause is in the notice.
  - [ ] The mark records who and when.
- **Test plan:** a confirm test with a fake clock, a signal retention test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The clause is one Arabic sentence and the country list uses platform locale names.

### PRM-544 Sessions and the audit log

- **Parent / sub-features:** parent PRM-540; children PRM-100
- **What it does:** Session signals and the actions taken on them are recorded, and the record is readable by the person and by workspace owners for their own members.
- **Rules and edge cases:**
  - 1. Each signal writes a row with the session id, the signal, and its values, and no IP address text beyond the stored range.
  - 2. Each step up, confirmation, and sign out writes its own row.
  - 3. The person sees their own session rows in their account settings.
  - 4. A workspace owner sees rows for sessions that touched their workspace, and not the person's sessions elsewhere.
  - 5. The rows never contain the item or workspace content that the session touched, only ids.
  - 6. Retention is 400 days, and the export includes the rows.
  - 7. A sign out that ends a session for a high signal is marked as forced, so a reviewer can tell it from a normal sign out.
- **Data:** session rows in the audit table with a kind per transition.
- **API and events:** the audit filter for session kinds.
- **UI:** The session history in account settings and the audit view.
- **Repo placement:** `packages/core/src/permissions/audit.ts` (new).
- **Dependencies:** PRM-100, PRM-540, PRM-542.
- **Acceptance:**
  - [ ] Each signal writes a row with values.
  - [ ] Each action writes its own row.
  - [ ] The person sees their own rows.
  - [ ] An owner sees only rows touching their workspace.
  - [ ] No content is stored.
  - [ ] Retention is 400 days and export includes them.
  - [ ] Forced sign outs are marked.
- **Test plan:** an access test per role, a forced sign out test.
- **Sources:** our design.
- **Baseline:** `[~]` the audit table exists in `packages/core/src/db/schema.ts`; no session kinds.
- **Arabic and RTL:** The session history shows times in the reader's timezone.

### PRM-545 Two countries within an hour

- **Parent / sub-features:** parent PRM-540
- **What it does:** The impossible travel signal is computed conservatively, because mobile carriers and VPNs produce it by accident.
- **Rules and edge cases:**
  - 1. The signal needs two sessions in two countries within 60 minutes, and both must have a resolved country.
  - 2. A session with an unresolved country, such as a VPN exit with no country, is ignored rather than counted.
  - 3. The signal fires once per pair of sessions, not once per request.
  - 4. The signal is high, so it triggers the step up (PRM-542) and the notice with the sign out action.
  - 5. The signal is suppressed when either session is on a confirmed pair (PRM-543).
  - 6. The notice says both countries and both times, so a person can tell at once whether it was them.
  - 7. The signal never ends a session by itself, and only an unmet step up does that.
- **Data:** the two session ids and both countries on the signal record.
- **API and events:** `session.signal` with the pair.
- **UI:** The notice with both countries and the session list showing the pair.
- **Repo placement:** `packages/core/src/permissions/session-signals.ts` (new).
- **Dependencies:** PRM-540, PRM-542, PRM-543.
- **Acceptance:**
  - [ ] The 60 minute and two country rule is enforced.
  - [ ] Unresolved countries are ignored.
  - [ ] It fires once per pair.
  - [ ] It is treated as high.
  - [ ] Confirmed pairs suppress it.
  - [ ] Both countries and times are named.
  - [ ] It never ends a session by itself.
- **Test plan:** a pair fixture test, a suppression test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Both country names come from the platform locale and the times render in the person's timezone.

### PRM-546 Signals for a machine identity

- **Parent / sub-features:** parent PRM-540; children PRM-440
- **What it does:** A machine identity's calls are watched for a different set of signals, because it has no device and no travel.
- **Rules and edge cases:**
  - 1. The signals for a machine identity are: a call from a new country, a call from a new network range, a sudden volume change, and a call after the secret's expiry.
  - 2. A call from a new country raises a notice to the identity's owner, because a secret used from a new place is the common leak case.
  - 3. A volume change over three times the 30 day median raises a notice with the two numbers.
  - 4. A call after expiry is refused and recorded, and it is a hard signal.
  - 5. The signals never end the identity automatically, because a job stopping is an outage.
  - 6. The owner can set an allow list of countries for an identity, and then a call outside it is refused rather than noticed.
  - 7. The signals are recorded on the identity's audit rows, so the review can see them (PRM-449).
- **Data:** an allowed countries list per identity and signal values on audit rows.
- **API and events:** `machine_identity.signal`.
- **UI:** The identity page with the allow list and the recent signals.
- **Repo placement:** `packages/core/src/permissions/machine-signals.ts` (new).
- **Dependencies:** PRM-440, PRM-444, PRM-540.
- **Acceptance:**
  - [ ] The four signals exist.
  - [ ] A new country notifies the owner.
  - [ ] The volume signal names both numbers.
  - [ ] An expired call is refused and recorded.
  - [ ] No automatic ending.
  - [ ] The allow list refuses rather than notices.
  - [ ] Signals appear on the identity's audit rows.
- **Test plan:** a signal test per kind, an allow list test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The volume notice gives both numbers in Arabic digits.

### PRM-547 When the person is not the one reading the notice

- **Parent / sub-features:** parent PRM-541; children PRM-398
- **What it does:** A notice about a session is written so that it helps the account owner and tells nobody else anything useful.
- **Rules and edge cases:**
  - 1. The notice carries no item titles, no workspace names, and no counts, because a stranger reading the inbox learns nothing.
  - 2. The notice's action link requires a fresh sign in, so a forwarded link does not open a session list.
  - 3. The notice never says what the session was doing, only that it exists and where it came from at country level.
  - 4. The notice says how to secure the account if the reader is not the owner, in one line, with a link to the account page.
  - 5. The subject line carries the product name and the fact, and no urgency wording that a phishing copy could imitate.
  - 6. The notice is plain text and one HTML part, with no tracking pixel and no remote image.
  - 7. The notice never asks the person to reply with information, and the support path is a link to the account page.
- **Data:** none new.
- **API and events:** the notice template.
- **UI:** The in app notice equivalent.
- **Repo placement:** `packages/core/src/permissions/session-notices.ts` (new).
- **Dependencies:** PRM-541, PRM-398, PRM-406.
- **Acceptance:**
  - [ ] No titles, workspace names, or counts.
  - [ ] The link needs a fresh sign in.
  - [ ] No activity detail beyond country level.
  - [ ] The not the owner line exists.
  - [ ] The subject has no urgency wording.
  - [ ] No tracking pixel or remote image.
  - [ ] No request to reply with information.
- **Test plan:** a template content test, a link behaviour test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The subject and body are written per language and the account address stays left to right.

### PRM-548 Turning signals off and what that costs

- **Parent / sub-features:** parent PRM-540
- **What it does:** A person can reduce the notices, and the setting states what they will not be told.
- **Rules and edge cases:**
  - 1. A person can turn off the hour signal and the network range signal, and cannot turn off the removed device or two countries signals.
  - 2. The setting shows the count of notices the person received in the last 30 days per signal, so the choice is informed.
  - 3. Turning a signal off stops the notice and does not stop the record, so an investigator still sees it.
  - 4. A signal turned off does not stop the step up for high signals, because the step up is a different mechanism.
  - 5. The settings text says in one line that a session they do not recognise may go unnoticed.
  - 6. A workspace cannot turn signals off for its members, and only the person can.
  - 7. The setting is per account and follows the person across devices, because it is about notices rather than a device.
- **Data:** a per person signal preference.
- **API and events:** none.
- **UI:** The signals settings with the 30 day counts.
- **Repo placement:** `packages/core/src/permissions/session-signals.ts` (new).
- **Dependencies:** PRM-540, PRM-541, PRM-543.
- **Acceptance:**
  - [ ] The two reducible signals are the only ones.
  - [ ] The 30 day counts are shown.
  - [ ] The record continues when notices stop.
  - [ ] Step up is unaffected.
  - [ ] The one line warning exists.
  - [ ] A workspace cannot change it.
  - [ ] The setting is per account.
- **Test plan:** a settings test per signal, a step up interaction test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The counts use Arabic plural forms and the one line is a single Arabic sentence.

### PRM-549 What session signals cannot promise

- **Parent / sub-features:** parent PRM-540
- **What it does:** The limits are stated, because a signal list is not a detection system and should not be sold as one.
- **Rules and edge cases:**
  - 1. A session from the same country and the same network as the person produces no signal, even when it is not them.
  - 2. Country and network values can be wrong for a VPN or a mobile carrier, in both directions.
  - 3. The product cannot see what a session does outside the product, such as using a stolen session cookie against another service.
  - 4. A signal is not proof of a compromise, and the notice says so by offering a review rather than an accusation.
  - 5. The product cannot recover content a session already read before the person noticed.
  - 6. A person who turns a signal off will not be told about that kind of session at all.
  - 7. Nothing here weakens a permission check, and a conflict between fewer notices and a security rule resolves for the security rule with a recorded decision.
- **Data:** none new.
- **API and events:** none.
- **UI:** The limits text in the session settings.
- **Repo placement:** `packages/core/src/permissions/session-signals.ts` (new).
- **Dependencies:** PRM-540, PRM-548, PRM-547.
- **Acceptance:**
  - [ ] The same network limit is stated.
  - [ ] The VPN and carrier limit is stated.
  - [ ] The outside product limit is stated.
  - [ ] The not proof wording is stated.
  - [ ] The already read limit is stated.
  - [ ] The turned off consequence is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a settings render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
