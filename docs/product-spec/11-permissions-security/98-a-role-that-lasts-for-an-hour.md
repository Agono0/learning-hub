# 11.98 A role that lasts for an hour

A person needs admin power for one task. These entries say how a temporary elevation is granted, watched, and ended.

### PRM-1020 An elevation is a grant with an end time

- **Parent / sub-features:** children PRM-1021 (grant), PRM-1026 (record), PRM-1029 (limits)
- **What it does:** An admin can grant a named role for a stated period, and the grant ends on its own without a second action.
- **Rules and edge cases:**
  - 1. The elevation names one role, one person, one period from a short list, and a reason.
  - 2. The periods offered are one hour, four hours, and one day, which are our numbers, and no open ended option exists.
  - 3. The check compares the end time on every request, so an expired grant is refused without a cleanup job.
  - 4. A test asserts that an elevation stops working at its end time.
  - 5. The elevated role adds to the person's own role and does not replace it.
  - 6. The person can end the elevation early, and the admin can end it at any time.
  - 7. The limits say that an elevation is a real admin grant for its period, and the period is the guard.
- **Data:** the elevation record with its end time.
- **API and events:** the elevation granted event.
- **UI:** The elevation form.
- **Repo placement:** `packages/core/src/permissions/elevation.ts` (new).
- **Dependencies:** PRM-010, PRM-410, PRM-1021.
- **Acceptance:**
  - [ ] One role, person, period and reason.
  - [ ] Three periods are offered.
  - [ ] The end time is checked per request.
  - [ ] The expiry test exists.
  - [ ] The role adds rather than replaces.
  - [ ] Early end works for both sides.
  - [ ] The real grant limit is stated.
- **Test plan:** an expiry test, an early end test, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/permissions/index.ts` has `PERMISSION_IDS` and no time bound grant.
- **Arabic and RTL:** The form is Arabic.

### PRM-1021 Who can grant an elevation

- **Parent / sub-features:** parent PRM-1020
- **What it does:** Only the owner and an admin with the member management grant can elevate, and no one can elevate themselves.
- **Rules and edge cases:**
  - 1. The grant needs the member management grant, per the role rule (PRM-410).
  - 2. A person cannot elevate themselves, and a direct call naming themselves is refused.
  - 3. A test asserts that a self elevation is refused.
  - 4. An elevated admin cannot grant another elevation, since the elevation does not include the member management grant unless it names it.
  - 5. A role that includes member management can be elevated, and the form says that the person will be able to grant elevations during the period.
  - 6. The owner can elevate any role, per the owner rule (PRM-1005).
  - 7. The limits say that an elevation chain is possible when the role includes member management, and the form warns once.
- **Data:** none new.
- **API and events:** none.
- **UI:** The form's warning.
- **Repo placement:** `packages/core/src/permissions/elevation.ts` (new).
- **Dependencies:** PRM-1020, PRM-410, PRM-1005.
- **Acceptance:**
  - [ ] The member management grant is required.
  - [ ] Self elevation is refused.
  - [ ] The self test exists.
  - [ ] An elevated admin cannot chain by default.
  - [ ] The chain case is named.
  - [ ] The owner can elevate.
  - [ ] The chain limit is stated.
- **Test plan:** a grant test, a self test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The warning is Arabic.

### PRM-1022 An elevation that is asked for rather than given

- **Parent / sub-features:** parent PRM-1020
- **What it does:** A person can ask for an elevation with a reason, and the request carries the task so an admin decides on it.
- **Rules and edge cases:**
  - 1. The request names the role, the period, the reason, and the item or task it is for.
  - 2. The request goes to the owner and the admins with the member management grant.
  - 3. A test asserts that the request reaches every admin with the grant.
  - 4. The request expires after four hours, since an elevation request is about now.
  - 5. A refusal needs one line, per the refusal rule (PRM-944).
  - 6. An approved request creates an elevation with the period the requester asked for.
  - 7. The limits say that an elevation request is visible to admins and is not private.
- **Data:** the elevation request record.
- **API and events:** the elevation requested event.
- **UI:** The request form.
- **Repo placement:** `packages/core/src/permissions/elevation.ts` (new).
- **Dependencies:** PRM-1020, PRM-944, PRM-410.
- **Acceptance:**
  - [ ] Four fields are named.
  - [ ] The request reaches all grant holders.
  - [ ] The routing test exists.
  - [ ] Four hour expiry applies.
  - [ ] A refusal needs a line.
  - [ ] Approval creates the elevation.
  - [ ] The visible limit is stated.
- **Test plan:** a request test, a routing test, an expiry test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The form is Arabic.

### PRM-1023 An elevation during an incident

- **Parent / sub-features:** parent PRM-1020
- **What it does:** A person with the member management grant can elevate during an incident without a second approver, and the record marks the elevation as an incident elevation.
- **Rules and edge cases:**
  - 1. The form offers an incident marker, and the marker changes the record and nothing about the grant.
  - 2. The marker asks for a link to the incident, which is a text field and not a validation.
  - 3. A test asserts that an incident elevation is marked in the record.
  - 4. The incident marker does not extend the period, per the period rule (PRM-1020).
  - 5. The marker is shown on the elevated person's profile, so others see why they hold the role.
  - 6. The marker is cleared when the elevation ends, and the record keeps it.
  - 7. The limits say that the marker is a label and not a control, and the period is what ends the grant.
- **Data:** the incident marker on the record.
- **API and events:** none.
- **UI:** The incident marker.
- **Repo placement:** `packages/core/src/permissions/elevation.ts` (new).
- **Dependencies:** PRM-1020, PRM-1021, PRM-460.
- **Acceptance:**
  - [ ] The marker exists.
  - [ ] It asks for a link.
  - [ ] The marker test exists.
  - [ ] It does not extend the period.
  - [ ] It is shown on the profile.
  - [ ] It is cleared at the end.
  - [ ] The label limit is stated.
- **Test plan:** a marker test, a period test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The marker is Arabic.

### PRM-1024 An elevation that ends while a person is working

- **Parent / sub-features:** parent PRM-1020
- **What it does:** At the end time the elevated power stops at the next request, and an unsaved admin change is refused with a stated line.
- **Rules and edge cases:**
  - 1. The end time is checked per request, so an open screen does not keep the power.
  - 2. A save attempted after the end is refused and the person is told that the elevation ended.
  - 3. A test asserts that a save after the end time is refused.
  - 4. The person is told once, five minutes before the end, so a long task is not cut off by surprise.
  - 5. The warning is a line on the page and not a notice (PRM-520).
  - 6. A person can ask for an extension, which is a new elevation with a new reason.
  - 7. The limits say that the product does not extend an elevation automatically, since an extension without a decision is an open ended grant.
- **Data:** none new.
- **API and events:** none.
- **UI:** The warning line and the refusal.
- **Repo placement:** `packages/core/src/permissions/elevation.ts` (new).
- **Dependencies:** PRM-1020, PRM-520, PRM-1022.
- **Acceptance:**
  - [ ] The end is checked per request.
  - [ ] A late save is refused.
  - [ ] The refusal test exists.
  - [ ] A five minute warning appears.
  - [ ] It is a page line.
  - [ ] An extension is a new request.
  - [ ] The no auto extend limit is stated.
- **Test plan:** a late save test, a warning test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The line is Arabic.

### PRM-1025 An elevation of the owner role

- **Parent / sub-features:** parent PRM-1020; children PRM-1005
- **What it does:** The owner role cannot be elevated, since its two exclusive powers are not a task anyone should hold for an hour.
- **Rules and edge cases:**
  - 1. The role list in the elevation form excludes the owner role.
  - 2. A direct call naming the owner role is refused with a stated line.
  - 3. A test asserts that the owner role is not offered.
  - 4. The stated remedy is a transfer, per the owner rule (PRM-1000).
  - 5. The refusal names the transfer, so a person has a next step.
  - 6. An owner can elevate an admin role for someone, since that is a normal elevation.
  - 7. The limits say that ownership is a standing relationship and not a task, and the product keeps it that way.
- **Data:** none new.
- **API and events:** none.
- **UI:** The refusal.
- **Repo placement:** `packages/core/src/permissions/elevation.ts` (new).
- **Dependencies:** PRM-1020, PRM-1005, PRM-1000.
- **Acceptance:**
  - [ ] The owner role is excluded.
  - [ ] A direct call is refused.
  - [ ] The exclusion test exists.
  - [ ] The transfer is named.
  - [ ] The refusal is actionable.
  - [ ] An owner can elevate an admin role.
  - [ ] The standing relationship limit is stated.
- **Test plan:** an exclusion test, a refusal test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The refusal is Arabic.

### PRM-1026 The record of an elevation

- **Parent / sub-features:** parent PRM-1020
- **What it does:** The record keeps the person, the role, the period, the reason, the granter, and the end, and every admin can read it.
- **Rules and edge cases:**
  - 1. The record has the six fields, and the end is the actual end whether by time or by a person.
  - 2. Every admin reads the record, and the elevated person reads their own.
  - 3. A test asserts that an early end records the actual end time.
  - 4. The audit log gets one line for the grant and one for the end (PRM-460).
  - 5. The record is kept for one year, which is our number, so a later review can see a pattern.
  - 6. A pattern of frequent elevations shows one line on the admin's view, and the product does not judge it.
  - 7. The limits say that the record is what makes a temporary grant reviewable, and the reason field is why.
- **Data:** the elevation record.
- **API and events:** none.
- **UI:** The admin view and the own view.
- **Repo placement:** `packages/core/src/permissions/elevation.ts` (new).
- **Dependencies:** PRM-1020, PRM-460, PRM-1023.
- **Acceptance:**
  - [ ] Six fields are recorded.
  - [ ] Two audiences can read it.
  - [ ] The early end test exists.
  - [ ] Two audit lines appear.
  - [ ] One year is stated.
  - [ ] A pattern line appears.
  - [ ] The reviewable limit is stated.
- **Test plan:** a record test, an audit test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The views are Arabic.

### PRM-1027 An elevation for a guest

- **Parent / sub-features:** parent PRM-1020; children PRM-800
- **What it does:** A guest cannot be elevated, since an elevation grants a workspace role and a guest holds none.
- **Rules and edge cases:**
  - 1. The form lists members and not guests.
  - 2. A direct call naming a guest is refused with a stated line.
  - 3. A test asserts that a guest is not offered.
  - 4. The remedy is membership first, per the invitation rule (PRM-992).
  - 5. A guest's own item grants are unaffected by any elevation.
  - 6. The refusal names the membership path.
  - 7. The limits say that a guest is a per item role, and an elevation is a workspace role, and the two do not mix.
- **Data:** none new.
- **API and events:** none.
- **UI:** The refusal.
- **Repo placement:** `packages/core/src/permissions/elevation.ts` (new).
- **Dependencies:** PRM-1020, PRM-800, PRM-992.
- **Acceptance:**
  - [ ] Guests are excluded.
  - [ ] A direct call is refused.
  - [ ] The exclusion test exists.
  - [ ] The membership path is named.
  - [ ] Guest grants are unaffected.
  - [ ] The refusal is actionable.
  - [ ] The role kinds limit is stated.
- **Test plan:** an exclusion test, a refusal test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The refusal is Arabic.

### PRM-1028 An elevation in an archived workspace

- **Parent / sub-features:** parent PRM-1020; children PRM-850
- **What it does:** An archived workspace grants no elevation, and an elevation running at the archive time ends with the archive.
- **Rules and edge cases:**
  - 1. The form is not offered while archived.
  - 2. A running elevation ends at the archive time, since an archive is read only.
  - 3. A test asserts that a running elevation ends with the archive.
  - 4. The elevated person gets one line, and the record shows the archive as the end reason.
  - 5. An unarchive does not restart the elevation, and a person asks again.
  - 6. The record stays readable, so the pattern review still works.
  - 7. The limits say that an archive ends every temporary grant, and the line says why.
- **Data:** the end reason.
- **API and events:** none.
- **UI:** The end line.
- **Repo placement:** `packages/core/src/permissions/elevation.ts` (new).
- **Dependencies:** PRM-1020, PRM-850, PRM-1026.
- **Acceptance:**
  - [ ] No form while archived.
  - [ ] A running elevation ends.
  - [ ] The archive test exists.
  - [ ] One line is sent.
  - [ ] No restart on unarchive.
  - [ ] Records stay readable.
  - [ ] The ends everything limit is stated.
- **Test plan:** an archive test, a line test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The line is Arabic.

### PRM-1029 What a temporary elevation cannot promise

- **Parent / sub-features:** parent PRM-1020
- **What it does:** The limits are stated, because a short grant feels smaller than it is.
- **Rules and edge cases:**
  - 1. It cannot keep an elevated person from doing everything the role allows during the period.
  - 2. It cannot extend itself, and an extension is a new decision.
  - 3. It cannot be granted to a guest or for the owner role.
  - 4. It cannot hide from the record, and every admin reads it.
  - 5. It cannot protect an unsaved change at the end time beyond a clear refusal.
  - 6. It cannot stop an elevated role that includes member management from granting another elevation, and the form warns.
  - 7. Nothing here weakens a permission check, and a conflict between a quick elevation and a security rule resolves for the security rule with a recorded decision.
- **Data:** none.
- **API and events:** none.
- **UI:** The limits text in the elevation help.
- **Repo placement:** `packages/core/src/permissions/elevation.ts` (new).
- **Dependencies:** PRM-1020, PRM-1021, PRM-1024.
- **Acceptance:**
  - [ ] The full power limit is stated.
  - [ ] The no extension limit is stated.
  - [ ] The role limits are stated.
  - [ ] The record limit is stated.
  - [ ] The unsaved change limit is stated.
  - [ ] The chain limit is stated.
  - [ ] Security wins with a recorded decision.
- **Test plan:** a copy review of the limits text, a help render test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Each limit is its own Arabic sentence so the list survives translation in order.
