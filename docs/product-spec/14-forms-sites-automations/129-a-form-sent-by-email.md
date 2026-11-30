# 14.129 A form sent by email

Header: repo read at branch head `cf003e02` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the oldest distribution channel there is: getting a form to people through email. Sharing the link is `03-form-publishing-and-responses.md` (FRS-001's family); prefill links are `15-form-prefill-from-links.md` (FPF-001's family); the receipt email to a respondent is `28-a-receipt-email-for-the-respondent.md` (RCP-001's family); member notifications are `128-who-hears-about-a-response.md` (NRS-001's family).

- The outbound mail lane already carries transactional records (RCP-001's family); this file adds no mail infrastructure, only a message shape and one honesty rule about what fits inside an email.
- The research file `../research/google-forms-inventory-02.md` (chunk 02, feature 5; docs only, nothing executed) documents that a mature competitor restricts which fields can ride inside an email embed; the restriction list below is taken from that observation, not invented.

### FBM-001 The email carries a link and, at most, one embedded first question

- **Parent / sub-features:** FRS-001's family. Children FBM-001.1 (the link), FBM-001.2 (the embedded question).
- **What it does:** The owner gets a ready message containing the form's link, and, for one narrow case, a first question rendered inside the email itself; every other shape is a link, because email clients are not browsers and a form that pretends otherwise fails silently for the respondent.
- **Rules and edge cases:**
  - 1. The default and always-available shape is the link with the form's title and one line of the owner's description; nothing else is promised.
  - 2. An embedded first question is offered only when the first visible field is a single-choice field with no images in the question or its options, because that is the one interaction an email client can approximate with links.
  - 3. Choosing an embedded answer opens the form with that choice prefilled under FPF-001's allow-list and FPF-002's shown-and-editable rule; the answer is never submitted from the email, because a tap in a mail client is not informed consent to submit.
  - 4. The embed degrades to the plain link when the form starts with a file upload, a rating scale, an image-bearing question or option, or a scored quiz field, the restriction list documented in the research file's feature 5; the composer states which field caused the degradation, because a silent fallback teaches nobody.
  - 5. The email shape works in the respondent's reading direction; an Arabic form's message mirrors, per the same RTL rule the confirmation page keeps.
- **Data:** none; the message is built from the form's existing title, description and first-field definition.
- **API and events:** none; composition is a client action over the form document.
- **UI:** a share-sheet choice "by email" next to the link copy, with the embed option shown only when rule 2 holds and the degrading field named when rule 4 applies.
- **Repo placement:** client compose helper (`new`), no server work.
- **Dependencies:** FRS-001's family (the link and its visibility); FPF-001, FPF-002 (the prefill); the RTL stance of `26-the-confirmation-page-after-submit.md`.
- **Acceptance:**
  - [ ] A single-choice-first form offers the embed; a file-upload-first form offers the link with the reason named.
  - [ ] An embedded choice opens the form prefilled and editable, never submitted.
- **Test plan:** a compose test per first-field type; a prefill round-trip test; an RTL message snapshot.
- **Sources:** our design; the restriction list in `../research/google-forms-inventory-02.md` feature 5 (docs only, retrieved 2026-11-29, nothing executed); FPF-001's allow-list read in the tree.
- **Baseline:** `[ ]` no compose helper exists; the link and prefill machinery it assembles are `[x]`.
- **Arabic and RTL:** The message mirrors for an Arabic form; the embedded question's choices keep their own text direction inside a mirrored layout.

### FBM-002 The platform never bulk-mails a pasted address list for a form

- **Parent / sub-features:** FBM-001. Children FBM-002.1 (the refusal), FBM-002.2 (the two lawful doors).
- **What it does:** Sending the message is the owner's act through their own mail, or a member notice through the workspace's existing notification lane; the platform accepts no pasted list of addresses to mail a form to, because a form platform that bulk-mails strangers is a spam service with a form attached.
- **Rules and edge cases:**
  - 1. The composer hands the message to the owner's own mail client or to the clipboard, stated plainly; there is no "send to these addresses" box.
  - 2. Inside a workspace, the owner can notify members who already subscribe (NRS-001's family), and that notice links the form; the member's existing subscription and mute (PWM-001's family) govern it, so this door sends nothing a member has not asked for.
  - 3. The refusal is stated where the owner would look for it, with the two doors named, per the same discipline as `112-linking-to-a-single-response.md`'s refusal: a stated no is a feature.
  - 4. A form meant for named outsiders uses the invite-visibility of FRS-001's family (per-person invite tokens), which is per-recipient and revocable, not a mail blast.
- **Data:** none new.
- **API and events:** none new; the member notice rides NRS-001's events.
- **UI:** the share sheet's refusal line and the two doors; nothing else.
- **Repo placement:** the same compose helper (`new`).
- **Dependencies:** NRS-001's family; PWM-001's family; FRS-001's invite tokens.
- **Acceptance:**
  - [ ] No address-list input exists anywhere in the share flow.
  - [ ] The refusal line names both doors.
- **Test plan:** a UI inspection test; a member-notice test that honors a muted workspace.
- **Sources:** our design; the anti-abuse stance of `03-form-publishing-and-responses.md` FRS-005's family, applied to the outbound direction.
- **Baseline:** `[x]` by construction today - no bulk-mail surface exists; this entry keeps it that way.
- **Arabic and RTL:** The refusal and door names are translated like every other share-sheet string.
