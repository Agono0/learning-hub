# 25. Platform: file handling edge cases

Header: repo checked at commit 37105ab. Template: `../00-entry-template.md`. One entry per file-handling failure mode. Basics live in 20-file-handling (PLAT-087, PLAT-203, PLAT-244); these entries cover association hijacking, picker failures, storage relocation and oversized or hostile files.

### PLAT-890 File association hijack recovery

- **Parent / sub-features:** PLAT-203.
- **What it does:** Another app taking our associations.
- **Rules and edge cases:**
  1. Association status checks run per launch, never assumed (aligns with PLAT-203) (new rule).
  2. Re-claiming associations asks the user, never silently registers (aligns with PLAT-103 honesty rules) (new rule).
  3. Lost associations degrade to import flows per PLAT-244 (new rule).
  4. Association changes by policy (enterprise) log per LSYN-139 locked-settings rules (new rule).
- **Data:** Association records.
- **API and events:** None.
- **UI:** Association prompts.
- **Repo placement:** `apps/desktop/` shell layer (`unknown`).
- **Dependencies:** PLAT-203, PLAT-244, PLAT-103, LSYN-139.
- **Acceptance:**
  - [ ] Association loss never breaks imports.
- **Test plan:** Association matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Prompts localized.

### PLAT-891 Picker failure fallbacks

- **Parent / sub-features:** PLAT-244, PLAT-012.
- **What it does:** System pickers failing or missing.
- **Rules and edge cases:**
  1. Picker failures fall back to manual path entry or drag-and-drop per PLAT-244 (new rule).
  2. Android SAF picker failures follow PLAT-869 rules (new rule).
  3. Web file API limits follow PLAT-087 and explain honestly (new rule).
  4. Every picker failure path has a tested fallback (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Picker fallbacks.
- **Repo placement:** `apps/desktop/` and `apps/native/` file layers (`unknown`).
- **Dependencies:** PLAT-244, PLAT-012, PLAT-087, PLAT-869.
- **Acceptance:**
  - [ ] No picker failure dead-ends the user.
- **Test plan:** Picker failure matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Fallbacks localized.

### PLAT-892 Storage relocation handling

- **Parent / sub-features:** PLAT-162.
- **What it does:** Vault storage moving between volumes.
- **Rules and edge cases:**
  1. Relocation validates free space before moving per LSYN-093 preflight rules (new rule).
  2. Interrupted relocations resume or roll back atomically per LSYN-179-class rules (new rule).
  3. Removable-volume storage warns about disconnect behavior (aligns with PLAT-162) (new rule).
  4. Relocation during active sync follows LSYN-182 (new rule).
- **Data:** Storage records.
- **API and events:** None.
- **UI:** Relocation flow.
- **Repo placement:** `apps/desktop/` storage layer (`unknown`).
- **Dependencies:** PLAT-162, LSYN-093, LSYN-182.
- **Acceptance:**
  - [ ] Relocation never corrupts the vault.
- **Test plan:** Relocation matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Flow localized.

### PLAT-893 Hostile file input handling

- **Parent / sub-features:** PLAT-087.
- **What it does:** Crafted or malformed files as input.
- **Rules and edge cases:**
  1. Imported files parse defensively with size and nesting bounds (aligns with DISC-105 discipline) (new rule).
  2. Preview renderers sandbox per platform capability (unverified per webview) (new rule).
  3. Parse failures report the file and reason, never crash (aligns with PLAT-253 error style) (new rule).
  4. Attachment binaries follow LSYN-032 handling rules (new rule).
- **Data:** Import records.
- **API and events:** None.
- **UI:** Import errors.
- **Repo placement:** `packages/` import layer (`unknown`).
- **Dependencies:** PLAT-087, DISC-105, PLAT-253, LSYN-032.
- **Acceptance:**
  - [ ] Hostile files never crash or hang the app.
- **Test plan:** Fuzz corpus.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Errors localized.

### PLAT-894 Oversized file policy

- **Parent / sub-features:** PLAT-547.
- **What it does:** Files beyond practical limits.
- **Rules and edge cases:**
  1. Size limits per platform state before the user picks, not after failure (aligns with PLAT-547) (new rule).
  2. Oversized files offer chunking or refusal with reasons (aligns with LSYN-159) (new rule).
  3. Metered-network transfers follow LSYN-160 (new rule).
  4. Partial imports never leave orphan state per LSYN-120 (new rule).
- **Data:** Import records.
- **API and events:** None.
- **UI:** Size messaging.
- **Repo placement:** `packages/` import layer (`unknown`).
- **Dependencies:** PLAT-547, LSYN-159, LSYN-160, LSYN-120.
- **Acceptance:**
  - [ ] Oversized files fail clean and explained.
- **Test plan:** Size matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Messaging localized.

### PLAT-895 Drag and drop edge cases

- **Parent / sub-features:** PLAT-087, PLAT-244.
- **What it does:** Drop targets and payload quirks.
- **Rules and edge cases:**
  1. Drop payloads validate type and size before acceptance (new rule).
  2. Multi-file drops process with progress, never block the UI (aligns with PLAT-362 progress rules) (new rule).
  3. Drops during read-only or locked states refuse with a reason (aligns with LSYN-112 app-lock rules) (new rule).
  4. Web drop API limits follow PLAT-087 (new rule).
- **Data:** None.
- **API and events:** None.
- **UI:** Drop targets.
- **Repo placement:** `apps/desktop/` and `apps/web/` UI layers (`unknown`).
- **Dependencies:** PLAT-087, PLAT-244, PLAT-362, LSYN-112.
- **Acceptance:**
  - [ ] Every drop gets an honest answer.
- **Test plan:** Drop matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Targets localized.

### PLAT-896 Temporary file hygiene

- **Parent / sub-features:** PLAT-162.
- **What it does:** Temp files from imports and exports.
- **Rules and edge cases:**
  1. Temp files live in scoped directories and clean on success and failure per LSYN-095 and LSYN-229 (new rule).
  2. Temp files from crashes clean on next launch within a bound (proposal: 24h) (new rule).
  3. Temp files never include unencrypted vault content outside the sandbox (aligns with LSYN-141) (new rule).
  4. Temp growth alerts follow LSYN-234 documentation rules (new rule).
- **Data:** Temp records.
- **API and events:** None.
- **UI:** None.
- **Repo placement:** `apps/desktop/` storage layer (`unknown`).
- **Dependencies:** PLAT-162, LSYN-095, LSYN-141, LSYN-229, LSYN-234.
- **Acceptance:**
  - [ ] Temp files never leak or accumulate.
- **Test plan:** Crash-recovery matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** None.

### PLAT-897 Export integrity guarantees

- **Parent / sub-features:** PLAT-087.
- **What it does:** Exports the user depends on.
- **Rules and edge cases:**
  1. Exports checksum or verify before reporting success (aligns with LSYN-018 manifest discipline) (new rule).
  2. Export failures before destructive actions follow LSYN-124 (new rule).
  3. Partial exports delete or mark incomplete, never report success (new rule).
  4. Export formats document version and limits (aligns with LSYN-140 settings export rules) (new rule).
- **Data:** Export records.
- **API and events:** None.
- **UI:** Export flow.
- **Repo placement:** `packages/` export layer (`unknown`).
- **Dependencies:** PLAT-087, LSYN-018, LSYN-124, LSYN-140.
- **Acceptance:**
  - [ ] A reported-successful export is always complete.
- **Test plan:** Export verification matrix.
- **Sources:** Our design.
- **Baseline:** [ ] New.
- **Arabic and RTL:** Flow localized.
