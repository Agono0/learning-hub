# 14.110 What a response records about its respondent

Header: repo read at branch head `20b7f44e` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the metadata stance on a submission: what the response row keeps about the person beyond the answers they typed, and what it deliberately never keeps. The response record is `03-form-publishing-and-responses.md` (FRS-001); the anti-abuse counters are `81-spam-protection-on-a-public-form.md`; identified submitters are 03's sign-in mode.

Read in the tree before writing:

- `03-form-publishing-and-responses.md` (FRS-001) for the response row
- `81-spam-protection-on-a-public-form.md` for the per-address counters

### RRM-001 A response stores the answers, the time and the form revision, and never an address, a fingerprint or a user agent

- **Parent / sub-features:** FRS-001.
- **What it does:** The response row records the field values, the submission time, the form's revision at submit (LFE-002's family) and, on signed-in forms, the member id. It stores no network address, no browser fingerprint, no user agent string.
- **Rules and edge cases:**
  - 1. The rate limiter (81's family) keeps rolling per-address counters in its own short-lived store and never writes the address to the response row, because abuse defense needs a counter for an hour, not a dossier forever.
  - 2. The counter store's retention is stated and short (`proposal`: 24 hours), and its rows never join to responses, because a join path is a stored address with extra steps.
  - 3. A signed-in respondent is recorded as the member id because they chose to sign in and the form said the owner would see them (03's consent block); an anonymous response carries no identity column at all, never a half-identity like a hashed address.
  - 4. The country or region is not derived and stored from the address, because inferred location is personal data collected without asking.
  - 5. The junk flag and its reason class (81's data) are the only anti-abuse marks on the row, and they describe the submission, not the person.
  - 6. Exports (FRS-007, XLS-001) contain exactly what the row contains, so an owner can verify the stance by reading their own export, because a privacy promise you can check beats one you must trust.
  - 7. Server access logs keep their own operational retention per the platform's baseline and are not a product surface; the entry says so in one line so nobody mistakes logs for response data.
  - 8. A test inspects a stored anonymous response and asserts the row holds no address, agent or fingerprint field.
- **Data:** the response row's columns are as stated; the counter store is separate with its stated retention (`new` store, migration 098).
- **API and events:** none new.
- **UI:** the form's privacy line to respondents (03's family) states what the owner sees; nothing else surfaces.
- **Repo placement:** the counter store beside the limiter (`new`); the row guard in the submit path (`new` assertion).
- **Dependencies:** FRS-001; 81's family; LFE-002's family.
- **Acceptance:**
  - [ ] Anonymous rows carry no identity material; counters live apart with stated retention.
  - [ ] Exports contain exactly the row, verifiable by the owner.
- **Test plan:** the row-shape test; a counter-store isolation test.
- **Sources:** our design; the stance follows data-minimization practice, with no vendor's policy adopted.
- **Baseline:** [ ] verify the current response row's columns against this list before writing the guard.
- **Arabic and RTL:** the privacy line localizes; nothing else renders.

### RRM-002 An owner who wants to know more about respondents must ask them in the form

- **Parent / sub-features:** RRM-001.
- **What it does:** There is no owner setting that turns on address or fingerprint collection; an owner who wants a respondent's city adds a question that asks it.
- **Rules and edge cases:**
  - 1. No plan tier and no admin flag unlocks hidden collection, because a paywall on surveillance is still surveillance.
  - 2. The builder's help text for the location-adjacent question types (49's family) says the answer comes from the respondent's hands, not their connection, in one line.
  - 3. This stance is named in the form's privacy line so the respondent learns it before typing, because the honest version of "we don't track you" is said out loud.
- **Data:** none.
- **API and events:** none.
- **UI:** the help line; the privacy line.
- **Repo placement:** the copy constants with RRM-001's.
- **Dependencies:** RRM-001; 49's family.
- **Acceptance:**
  - [ ] No collection setting exists; asking is the only path.
- **Test plan:** a settings-surface grep asserting no such flag.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** both lines localize.

### RRM-003 The row records which surface answered it, never which page hosted it

- **Parent / sub-features:** RRM-001.
- **What it does:** The response row records the surface kind - the standalone page or an embed - as one stated value, and never the embedding page's address, because "someone answered from a page that is not ours" is a fact the form needs for abuse reading, while "which page they were reading" is the respondent's business.
- **Rules and edge cases:**
  - 1. The surface kind is one of two values, direct or embed, recorded at submit from the serving route, not from a client-sent parameter, because a client-sent origin is an attacker-written field (FRS-004's server-truth discipline).
  - 2. Two different embedding pages are indistinguishable on the row, stated where the owner sees the column, so nobody reads per-site truth into a per-response value.
  - 3. The owner asking "which of my embeds works" is answered in aggregate only, by counts per registered embed surface with FAN-001's minimum-count rule, never by joining rows to hosts; the aggregate store keeps no per-response link, per RRM-001 rule 2's no-join discipline.
  - 4. The kind rides exports as its own column, per RRM-001 rule 6's verifiability stance, and the export's header note says what the two values mean.
  - 5. A test asserts the row holds no host, path or referrer-shaped column, and that a crafted origin parameter does not change the recorded kind.
- **Data:** the response row's surface-kind column (`new`, two values), migration placeholder 128; the aggregate per-surface counter store follows 81's short-lived pattern with its own stated retention.
- **API and events:** none new.
- **UI:** the inbox filter by surface kind; the export header note.
- **Repo placement:** the submit path's route-known kind (`new`), the aggregate counter beside FAN's (`new`), tests (`new`).
- **Dependencies:** RRM-001; FRS-004; FAN-001's family; EMB-001's family; 81's family.
- **Acceptance:**
  - [ ] The row holds the two-value kind and no host material; the owner-facing answer to per-site questions is aggregate-only.
- **Test plan:** the row-shape test; a crafted-parameter test; an aggregate-no-join inspection test.
- **Sources:** our design; RRM-001's minimization stance extended to the origin dimension; FAN-001's count-things discipline read in the tree.
- **Baseline:** [ ] no surface record exists today; the two serving routes do, so the kind is known at the point of truth.
- **Arabic and RTL:** the kind's labels and the export note localize.
