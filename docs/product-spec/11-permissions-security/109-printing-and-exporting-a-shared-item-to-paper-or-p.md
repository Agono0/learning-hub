# 11.109 Printing and exporting a shared item to paper or PDF

Paper leaves the product. These entries say what a print or a PDF carries and what it cannot control.

### PRM-1122 A print is an export

- **Parent / sub-features:** children PRM-1123, PRM-1124, PRM-1125, PRM-1129
- **What it does:** Printing or saving as PDF counts as an export and needs the export grant, not only the read grant.
- **Rules and edge cases:**
  - 1. The export grant is separate from the read grant, and a viewer role does not have it by default.
  - 2. The print command checks the grant before it renders.
  - 3. A test asserts that a viewer without the grant sees the print option disabled with a reason.
  - 4. A print of a folder checks every item and omits those the person may not export.
  - 5. The omission is stated on the first page as a count.
  - 6. The action is logged with the item and the time and never the content.
  - 7. The limits say that a screen capture needs no grant.
- **Data:** the export grant in the permission set.
- **API and events:** print and export events.
- **UI:** The print dialog.
- **Repo placement:** `packages/core/src/permissions/export.ts` (new).
- **Dependencies:** PRM-010, PRM-410, PRM-1123, PRM-1124, PRM-1125, PRM-1129
- **Acceptance:**
  - [ ] Export is its own grant.
  - [ ] The grant is checked first.
  - [ ] The test exists.
  - [ ] Folders omit items.
  - [ ] The omission is counted.
  - [ ] The log has no content.
  - [ ] The capture limit is stated.
- **Test plan:** a grant test, a folder test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` no export grant exists in PERMISSION_IDS at the time of this spec.
- **Arabic and RTL:** The dialog is Arabic.

### PRM-1123 The footer on a print

- **Parent / sub-features:** parent PRM-1122
- **What it does:** Each page carries a footer naming the person, the time, and the item id, so a stray page can be traced.
- **Rules and edge cases:**
  - 1. The footer shows the printer's display name and the time in the workspace zone.
  - 2. The footer can be turned off by a workspace owner and defaults on.
  - 3. A test asserts that every page has the footer when it is on.
  - 4. The footer never includes an email address.
  - 5. A print by a guest names the guest.
  - 6. The limits say that a footer can be cropped.
- **Data:** the footer setting.
- **API and events:** none.
- **UI:** The footer preview.
- **Repo placement:** `packages/core/src/permissions/export.ts` (new).
- **Dependencies:** PRM-1122, PRM-800
- **Acceptance:**
  - [ ] The footer has three facts.
  - [ ] It defaults on.
  - [ ] The test exists.
  - [ ] No email appears.
  - [ ] Guests are named.
  - [ ] The crop limit is stated.
- **Test plan:** a footer test, a guest test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The footer is bidirectional safe with Arabic names.

### PRM-1124 What a print leaves out

- **Parent / sub-features:** parent PRM-1122
- **What it does:** A print omits hidden parts, comments the printer cannot see, and private fields.
- **Rules and edge cases:**
  - 1. The print shows what the person sees on screen, no more.
  - 2. A redacted section is printed as redacted.
  - 3. A test asserts that a private field is absent from the print.
  - 4. A comment thread is printed only if the person chooses it and can read it.
  - 5. Version history is never printed.
  - 6. The limits say that the screen view is the only promise.
- **Data:** none new.
- **API and events:** none.
- **UI:** The print options.
- **Repo placement:** `packages/core/src/permissions/export.ts` (new).
- **Dependencies:** PRM-1122
- **Acceptance:**
  - [ ] The print equals the view.
  - [ ] Redaction holds.
  - [ ] The test exists.
  - [ ] Comments are optional.
  - [ ] History is excluded.
  - [ ] The view limit is stated.
- **Test plan:** a view test, a field test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The options are Arabic.

### PRM-1125 A PDF keeps no live link

- **Parent / sub-features:** parent PRM-1122
- **What it does:** A PDF carries no live link back to the item and no hidden metadata about other items.
- **Rules and edge cases:**
  - 1. Link text prints as the title of the target the person may read, and plain text otherwise.
  - 2. The file's metadata holds the title and the time and nothing else.
  - 3. A test asserts that the PDF has no author field with an email address.
  - 4. Fonts are embedded and no remote resource is fetched.
  - 5. The file name is built from the title with unsafe characters removed.
  - 6. The limits say that the title may be sensitive.
- **Data:** none new.
- **API and events:** none.
- **UI:** The save dialog.
- **Repo placement:** `packages/core/src/permissions/export.ts` (new).
- **Dependencies:** PRM-1122, PRM-1123
- **Acceptance:**
  - [ ] Links print as text.
  - [ ] Metadata is two fields.
  - [ ] The test exists.
  - [ ] No remote fetch.
  - [ ] Names are cleaned.
  - [ ] The title limit is stated.
- **Test plan:** a metadata test, a name test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Arabic titles keep their letters in the file name.

### PRM-1126 A limit on how much one person prints

- **Parent / sub-features:** parent PRM-1122
- **What it does:** The service limits bulk printing so that an account cannot copy a workspace by paper.
- **Rules and edge cases:**
  - 1. A person can export 500 items an hour, our number.
  - 2. The 501st is refused with a stated retry after.
  - 3. A test asserts the limit counts items and not clicks.
  - 4. A workspace owner can raise the limit for a person.
  - 5. Reaching 80 percent raises a note to the workspace owner.
  - 6. The limits say that the number is ours and a patient person can still copy.
- **Data:** a counter per person and hour.
- **API and events:** export throttled event.
- **UI:** The note.
- **Repo placement:** `packages/core/src/permissions/export.ts` (new).
- **Dependencies:** PRM-1122
- **Acceptance:**
  - [ ] The limit is 500 per hour.
  - [ ] Refusal is stated.
  - [ ] The test exists.
  - [ ] Owners can raise it.
  - [ ] The note fires at 80 percent.
  - [ ] The patience limit is stated.
- **Test plan:** a count test, a note test, a copy review.
- **Sources:** our design, marked proposal.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The note is Arabic.

### PRM-1127 Printing from a shared device

- **Parent / sub-features:** parent PRM-1122
- **What it does:** On a device marked shared, print is off unless the owner allows it.
- **Rules and edge cases:**
  - 1. A shared device is marked at sign in by the person.
  - 2. Print and save are disabled on a shared device by default.
  - 3. A test asserts that a shared session has no print option.
  - 4. A workspace owner can allow print on shared devices.
  - 5. The disabled state names the reason.
  - 6. The limits say that a device mark depends on the person.
- **Data:** the device mark on the session.
- **API and events:** none.
- **UI:** The disabled state.
- **Repo placement:** `packages/core/src/permissions/export.ts` (new).
- **Dependencies:** PRM-1122
- **Acceptance:**
  - [ ] Marking happens at sign in.
  - [ ] Print is off.
  - [ ] The test exists.
  - [ ] Owners can allow it.
  - [ ] The reason is shown.
  - [ ] The mark limit is stated.
- **Test plan:** a device test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The reason is Arabic.

### PRM-1128 Print and a hold

- **Parent / sub-features:** parent PRM-1122
- **What it does:** An item under a hold can still be printed by those who may, and the print is logged as a copy.
- **Rules and edge cases:**
  - 1. A hold does not block reading or printing.
  - 2. The log notes that the item was under a hold.
  - 3. A test asserts that the log has the hold mark.
  - 4. A print after a hold is not an alteration of the item.
  - 5. The hold owner can read the log.
  - 6. The limits say that a hold does not control copies.
- **Data:** none new.
- **API and events:** print under hold event.
- **UI:** The log row.
- **Repo placement:** `packages/core/src/permissions/export.ts` (new).
- **Dependencies:** PRM-1122
- **Acceptance:**
  - [ ] Holds do not block print.
  - [ ] The log has the mark.
  - [ ] The test exists.
  - [ ] The item is unchanged.
  - [ ] The hold owner can read.
  - [ ] The copy limit is stated.
- **Test plan:** a hold test, a log test, a copy review.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The log label is Arabic.

### PRM-1129 What a print cannot promise

- **Parent / sub-features:** parent PRM-1122
- **What it does:** The entries above state their limits plainly in one place.
- **Rules and edge cases:**
  - 1. A print cannot be recalled.
  - 2. A print cannot stop a photo of paper.
  - 3. A print cannot keep the footer from being cut.
  - 4. A print cannot hide a title from a person who prints it.
  - 5. A print cannot know who reads the paper.
  - 6. A print cannot expire.
  - 7. The screen shows this list.
- **Data:** none.
- **API and events:** none.
- **UI:** The settings screen.
- **Repo placement:** `packages/core/src/permissions/export.ts` (new).
- **Dependencies:** PRM-1122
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
