# 13.29 Account and profile settings (detailed entries)

Header: generated topic stub (spec batch 1, commit 026c3f7). Template: `../00-entry-template.md`. Entry ids: PFL-001, PFL-002, PFL-003, PFL-004, PFL-005, PFL-006. The four stock behaviors (style choices, scope, reset, screen readers) are defined once in `../00-standard-behaviors.md`; ids keep their batch-1 numbers, so gaps are expected.
This file is one topic from a generated list, not a baselined work item. `../manifest.json` carries its section, type, coverage and disposition; `../README.md` says what the folder is.

### PFL-001 Display name and alias

- **Parent / sub-features:** ACC-014 (account security).
- **What it does:** the user sets a display name and a separate share alias used on shared content (ARE-195 credit line defaults from it).
- **Rules and edge cases:**
  1. Display name shows inside the app; the alias is what other people see on shares.
  2. Both are free text with bidi-safe rendering (ARB-003); neither is validated against a real-name policy.
  3. Changing the alias updates future shares; existing shared copies keep the alias they carried (ARE-192).
  4. The account email never displays as a fallback name anywhere.
- **Data:** Name fields on the account row.
- **API and events:** Account routes.
- **UI:** Name and alias fields.
- **Repo placement:** Account settings.
- **Dependencies:** ARE-192, ARE-195, ARB-003.
- **Acceptance:**
  - [ ] The alias field never prefills from the email (UI test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Bidi-safe rendering is the Arabic-specific rule.

### PFL-002 Account email change

- **Parent / sub-features:** ACC-014.
- **What it does:** changing the account email requires the current password or passkey (ACC-020) plus a confirmation link to the new address.
- **Rules and edge cases:**
  1. The flow states that sync and sign-in move to the new address on all devices (SYN-002 list stays).
  2. Until confirmed, the old address remains the account address; the pending state shows in settings.
  3. A confirmed change notifies the old address once (security notice).
  4. Deletion confirmations (BAK-006) use the current confirmed address.
- **Data:** Email change request rows.
- **API and events:** Account routes.
- **UI:** Change flow; pending state.
- **Repo placement:** Account settings; identity module.
- **Dependencies:** ACC-020, BAK-006, SYN-002.
- **Acceptance:**
  - [ ] Sign-in with the old address fails after confirmation (handler test).
- **Test plan:** Handler; manual.
- **Sources:** Repo code (identity verified).
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Notice strings are catalog entries.

### PFL-003 Profile picture

- **Parent / sub-features:** PFL-001.
- **What it does:** the user sets a profile picture shown to share partners, with a remove option and no public gallery.
- **Rules and edge cases:**
  1. Pictures crop to a square; the picker previews how share partners see it (ARE-008 surfaces).
  2. Removing reverts to initials from the alias.
  3. Pictures never appear on exports or print layouts (ARE-155).
  4. Upload validates type and size with plain error messages.
- **Data:** Avatar media row.
- **API and events:** Account routes; media pipeline.
- **UI:** Picture picker; preview.
- **Repo placement:** Account settings; share area.
- **Dependencies:** ARE-008, ARE-155, PFL-001.
- **Acceptance:**
  - [ ] A removed picture shows initials on the next share render (UI test).
- **Test plan:** UI; handler.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Strings are catalog entries.

### PFL-004 Learning profile fields

- **Parent / sub-features:** PFL-001.
- **What it does:** optional profile fields (study goal free text, field of study, level) personalize empty states and suggestions, never gating features.
- **Rules and edge cases:**
  1. Every field is optional and deletable; the settings state what each field affects.
  2. Fields never feed ads or external sharing; the privacy dashboard (PER-006) lists them.
  3. Region and dialect stay in ARE-150 and are not duplicated here.
  4. Field changes reflect in suggestions from the next render.
- **Data:** Profile fields on the account row.
- **API and events:** Account routes.
- **UI:** Profile fields section.
- **Repo placement:** Account settings.
- **Dependencies:** ARE-150, PER-006, PFL-001.
- **Acceptance:**
  - [ ] Deleting a field removes it from suggestions (unit test).
- **Test plan:** Unit; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Field labels are catalog entries.

### PFL-005 Account status and data summary

- **Parent / sub-features:** PER-006.
- **What it does:** the account screen summarizes: member since, device count (SYN-002), share count (ARE-008), storage use (BAK-005) at a glance.
- **Rules and edge cases:**
  1. Each line links its management screen; the summary itself changes nothing.
  2. Member-since formats per FMT-004 in the user's zone.
  3. Counts are live, not cached.
  4. The summary is the top section of account settings.
- **Data:** Computed from existing rows.
- **API and events:** Account routes.
- **UI:** Summary block.
- **Repo placement:** Account settings.
- **Dependencies:** ARE-008, BAK-005, FMT-004, PER-006, SYN-002.
- **Acceptance:**
  - [ ] Each line's count matches its management screen (UI test).
- **Test plan:** UI; unit.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Date and number formatting per FMT block.

### PFL-006 Account deletion entry point

- **Parent / sub-features:** BAK-006.
- **What it does:** account deletion lives here and nowhere else, behind the BAK-006 typed confirmation and the BAK-008 export offer.
- **Rules and edge cases:**
  1. The entry names what deletion covers (account, synced data, shares) and what stays local on devices until uninstalled.
  2. The flow shows the export offer (BAK-008) before the final confirm.
  3. Pending deletion can be cancelled for 7 days (`proposal`); the state shows with the remaining time.
  4. After deletion, sign-in explains the account is gone without confirming whether it ever existed.
- **Data:** Deletion request rows.
- **API and events:** Account routes.
- **UI:** Deletion flow.
- **Repo placement:** Account settings; danger zone.
- **Dependencies:** BAK-006, BAK-008, SYN-001.
- **Acceptance:**
  - [ ] Cancelling within the window restores full access (handler test).
- **Test plan:** Handler; UI.
- **Sources:** Our design.
- **Baseline:** [ ] not built.
- **Arabic and RTL:** Flow strings are catalog entries.
