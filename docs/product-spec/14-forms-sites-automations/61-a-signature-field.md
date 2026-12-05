# 14.61 A signature field

Header: repo read at branch head `49ec9bc5` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the drawn-signature question: the respondent draws their mark with finger, stylus or mouse. Field types are FFM-002's family; uploads are FUL-001's family; the respondent's data rights are `32-a-respondents-data-request.md`; printing is RPP-001's family.

Read in the tree before writing:

- A signature is an image the respondent makes, not a file they upload: this file owns its capture, storage and honesty boundaries, borrowing FUL-001's asset rules where they fit.
- A drawn mark is not a legal e-signature with identity proofing: this file states what the field is and is not, in the builder, per the not-legal-advice discipline of TOU-003's family.
- The signature is personal data with unusual identifying power; its surfaces are the inbox and the respondent's own copies, never public aggregates (LRP-001's free-text rule applies to images of handwriting a fortiori).

### SIG-001 A signature field captures a drawn mark as an image, with a stated alternative for those who cannot draw

- **Parent / sub-features:** root of 14.61. Children SIG-002 (storage and surfaces), SIG-003 (the honesty rules).
- **What it does:** The owner adds a signature field; the respondent draws a mark in a stated canvas, or types their name in the stated alternative; the answer stores the image or the typed mark with its kind.
- **Rules and edge cases:**
  - 1. The canvas accepts pointer input (finger, stylus, mouse) and renders the stroke live, with clear and undo-stroke actions, because a signature box without an undo is a consent form with a trap door.
  - 2. The typed alternative renders the respondent's name in a stated handwriting-style presentation with the typed kind marked, per FFM-007's rule that one input path is never the only path, because a motor-impaired respondent signs with the same right as anyone.
  - 3. The stored value is the kind (drawn or typed), the image or the typed text, and the stroke metadata reduced to the stated minimum (no timing, no pressure, no device fingerprint), because a signature is already identifying and a behavioral profile on top is data we never asked for and must never keep.
  - 4. An empty signature on a required field fails validation with the reason, per FFM-003; an untouched optional signature stores nothing, per the no-fabrication rule of every optional field.
  - 5. The field states what it is: a drawn mark for acknowledgment, not a cryptographic or identity-verified signature, in the builder's description, per TOU-003's not-legal-advice discipline, because a field that looks legal will be used as legal.
  - 6. A test draws, undoes, clears and submits, asserting the stored image and kind.
  - 7. A test signs by typing and asserts the typed kind and its mark.
  - 8. A test asserts no timing or pressure data is stored.
- **Data:** the answer stores the image in the form's asset registry (IMC-002's table) with the kind marker; the response payload references it.
- **API and events:** the form submit path. No new events.
- **UI:** the canvas with its clear and undo, and the typed alternative.
- **Repo placement:** core `packages/core/src/forms/fields/signature.ts` (`new`), `apps/flutter` widgets (`new`), tests (`new`).
- **Dependencies:** FFM-002, FFM-003, FFM-007, IMC-002.
- **Acceptance:**
  - [ ] Live stroke with clear and undo.
  - [ ] A typed alternative, marked.
  - [ ] Minimal metadata, no behavioral profile.
  - [ ] The not-a-legal-signature note in the builder.
- **Test plan:** a draw test; a typed test; a metadata test.
- **Sources:** our design.
- **Baseline:** `[ ]` no signature field exists.
- **Arabic and RTL:** The canvas mirrors; the typed alternative renders the name in its own script.

### SIG-002 The signature lives with the response: inbox-visible, export-shaped, and never on public surfaces

- **Parent / sub-features:** SIG-001. Children SIG-002.1 (the surfaces), SIG-002.2 (the export shape).
- **What it does:** The signature shows in the inbox's response view and the respondent's own copies; exports carry it as a stated file reference; public aggregates never show it.
- **Rules and edge cases:**
  - 1. The inbox renders the mark (image or typed) with the response's other answers, per FRS-002's owner-only rule, because the signature belongs to the response's record and nowhere else.
  - 2. The respondent's own receipt (28's file) and data request (32's file) carry their mark back to them, because it is theirs, and the data request is exactly where it must appear.
  - 3. Public aggregates (LRP-002's shapes) never render signatures, per the free-text ban applied to handwriting images, because one drawn name on a public page is a person identified.
  - 4. The export (FRS-007's family) writes the mark as a stated file reference in the documented column shape, with images exported alongside under the export's own rules, because a signature column of binary blobs is a spreadsheet nobody can audit.
  - 5. The printed response sheet (RPP-001's family) renders the mark in place, because the sheet exists for the filing cabinet and a signature is why the cabinet exists.
  - 6. A test asserts the inbox, the receipt, the data request and the print each render the mark.
  - 7. A test asserts no public surface renders it.
  - 8. A test exports and asserts the documented reference shape.
- **Data:** none beyond SIG-001.
- **API and events:** the inbox, receipt and export read paths. No new events.
- **UI:** the inbox's signature view.
- **Repo placement:** core `packages/core/src/forms/fields/signature.ts` (`new`), tests (`new`).
- **Dependencies:** SIG-001, FRS-002, FRS-007, RPP-001, LRP-002.
- **Acceptance:**
  - [ ] Inbox, receipt, data request and print render it.
  - [ ] Public surfaces never do.
  - [ ] Exports carry a documented reference.
- **Test plan:** a surfaces test; an export test.
- **Sources:** our design.
- **Baseline:** `[ ]` no signature surfaces exist.
- **Arabic and RTL:** The views are translated; the mark keeps its own direction.

### SIG-003 The field is acknowledgment, not identity: the stated boundaries and the retention rule

- **Parent / sub-features:** SIG-001. Children SIG-003.1 (the boundaries), SIG-003.2 (retention).
- **What it does:** The field's docs and builder state what a drawn mark proves and does not; signatures follow the response's retention and deletion rules exactly, with no special carve-outs.
- **Rules and edge cases:**
  - 1. The builder states what the mark is: the respondent's acknowledgment as captured by this form, with the form's own context (time, code per 24's file) as the only corroboration, because the field's honesty is what keeps a drawing from being oversold as proof.
  - 2. The field never claims identity verification, legal compliance or non-repudiation, in the builder or the docs, per TOU-003's discipline, because those claims belong to products with identity proofing, and we are not one.
  - 3. Deleting the response (RSP-003's family) deletes the signature with it, and the respondent's data-request deletion follows 32's file exactly, because a signature that outlives its response is identifying data without a purpose.
  - 4. The mark never feeds any comparison, matching or verification feature: there is no "same signer?" tool, stated, because signature comparison is a biometric product, and this field is a drawing box with honest limits.
  - 5. A test deletes a response and asserts the mark is gone.
  - 6. A test asserts no comparison feature exists.
- **Data:** none beyond SIG-001.
- **API and events:** none.
- **UI:** the builder's boundary text.
- **Repo placement:** core `packages/core/src/forms/fields/signature.ts` (`new`), tests (`new`).
- **Dependencies:** SIG-001, RSP-003, TOU-003.
- **Acceptance:**
  - [ ] The acknowledgment framing is stated.
  - [ ] No identity or legal claims.
  - [ ] Deletion follows the response.
  - [ ] No comparison features.
- **Test plan:** a deletion test; a no-comparison test.
- **Sources:** our design.
- **Baseline:** `[ ]` no signature boundaries exist.
- **Arabic and RTL:** The boundary text is translated.
