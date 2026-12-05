# 22.47 APK delta script

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `scripts/generate-apk-delta.mjs` (165 lines, read in full). The script was not run, no test for it was read, and the `bsdiff` tool was not run. Findings: a flag followed by another flag takes that flag as its value; the label goes into a file name unchanged; the patch is never applied back to check it rebuilds the target; the ratio hint of 0.4 is a fixed number in code; the client always falls back to the full APK per the file comment, so this script only measures.

### REL-2745 Delta script options

- **Parent / sub-features:** REL-102
- **What it does:** The script takes base, target and out paths and three optional flags.
- **Rules and edge cases:**
  - 1. Flags are base, target, out, report, label and bsdiff-bin.
  - 2. A flag may be written with an equals sign or with the value as the next argument.
  - 3. An argument not starting with two dashes throws unexpected argument.
  - 4. A flag with no value throws missing value for that flag.
  - 5. An unknown flag throws unknown option.
  - 6. Base, target and out are required or the call throws missing required option.
  - 7. The default tool name is bsdiff from the path.
  - 8. A test asserts each error message.
- **Data:** none.
- **API and events:** a node script call.
- **UI:** none.
- **Repo placement:** `scripts/generate-apk-delta.mjs`:`:36` to `:73`
- **Dependencies:** REL-102
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `scripts/generate-apk-delta.mjs`:`:36` to `:73`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2746 Flag value capture

- **Parent / sub-features:** REL-102
- **What it does:** A flag with no value can swallow the next flag as its value.
- **Rules and edge cases:**
  - 1. The parser reads the next argument as the value without checking it starts with two dashes.
  - 2. A call with base then target as flags makes the value of base the text of the second flag, a finding.
  - 3. The error then shows later as a missing file and not as a missing value.
  - 4. The proposal is to refuse a value that starts with two dashes.
  - 5. The check is cheap and the script runs only in CI or by hand.
  - 6. The same parser handles the equals form safely.
  - 7. A test asserts the proposal once built.
  - 8. The finding is derived from reading lines 38 to 45 and no run was done.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `scripts/generate-apk-delta.mjs`:`:38` to `:45`
- **Dependencies:** REL-102
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `scripts/generate-apk-delta.mjs`:`:38` to `:45`
- **Baseline:** `[~]` defect, unrun.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2747 Input size checks

- **Parent / sub-features:** REL-102
- **What it does:** Both APK files must exist and have bytes.
- **Rules and edge cases:**
  - 1. A file size read returns zero when the file cannot be read.
  - 2. A zero size base throws base APK missing or empty with the path.
  - 3. A zero size target throws target APK missing or empty with the path.
  - 4. An empty file and a missing file give the same message, which is fine for this use.
  - 5. The checks run before anything is written.
  - 6. The out folder is created only after both checks pass.
  - 7. No check that the files are real APKs is made, a finding.
  - 8. A test asserts both messages.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `scripts/generate-apk-delta.mjs`:`:75` to `:103`
- **Dependencies:** REL-102
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `scripts/generate-apk-delta.mjs`:`:75` to `:103`
- **Baseline:** `[x]` exists, APK format check `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2748 Running the diff tool

- **Parent / sub-features:** REL-102
- **What it does:** The script runs the diff tool and tells a missing tool from a failing one.
- **Rules and edge cases:**
  - 1. The patch file is named delta, the label and the extension patch, inside the out folder.
  - 2. The label defaults to delta and is not cleaned, so a label with a slash would write outside the folder, a finding.
  - 3. The tool gets the full base path, the full target path and the patch path.
  - 4. Error codes for not found, no access, invalid and not executable give a message that the tool is unavailable and the full APK is the fallback.
  - 5. Any other error gives a failed message with the tool's text.
  - 6. The distinction stops a missing tool from looking like a broken patch, per the comment.
  - 7. The script uses an argument list and not a shell, so paths with spaces are safe.
  - 8. A test injects a stub tool for each case.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `scripts/generate-apk-delta.mjs`:`:104` to `:120`
- **Dependencies:** REL-102
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `scripts/generate-apk-delta.mjs`:`:104` to `:120`
- **Baseline:** `[x]` exists, label cleaning `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2749 Empty patch refusal and report

- **Parent / sub-features:** REL-102
- **What it does:** A zero byte patch is refused and a good one gets a size report.
- **Rules and edge cases:**
  - 1. A patch of zero bytes throws and says to fall back to the full APK.
  - 2. The report holds label, base path and bytes, target path and bytes, patch path, bytes and KB, and the ratio.
  - 3. The ratio is patch bytes over target bytes with four decimals.
  - 4. KB is rounded to one decimal.
  - 5. The patch is not applied to the base to prove it rebuilds the target, a finding.
  - 6. The proposal is an apply step when a patch tool is present.
  - 7. A broken delta must never ship, per the comment, so the apply check is the real guard.
  - 8. A test asserts the ratio for a 100 byte patch of a 1000 byte target is 0.1.
- **Data:** a report JSON file.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `scripts/generate-apk-delta.mjs`:`:122` to `:135`
- **Dependencies:** REL-102
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `scripts/generate-apk-delta.mjs`:`:122` to `:135`
- **Baseline:** `[x]` exists, apply check `[ ]` proposal.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2750 Delta command line result

- **Parent / sub-features:** REL-102
- **What it does:** The command writes the report and prints a keep or skip line.
- **Rules and edge cases:**
  - 1. The report file is written when the report flag is given, in a folder made as needed.
  - 2. The report is pretty JSON with a final newline.
  - 3. One line prints the patch size, the full size and the ratio.
  - 4. A second line says worth shipping when the ratio is 0.4 or less, else keep the full APK.
  - 5. The threshold 0.4 is a fixed number in code.
  - 6. An error prints the message and sets a failing exit code.
  - 7. The script runs as a command only when it is the entry file, so tests can import it.
  - 8. A test asserts 0.4 exactly counts as worth shipping.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `scripts/generate-apk-delta.mjs`:`:137` to `:165`
- **Dependencies:** REL-102
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `scripts/generate-apk-delta.mjs`:`:137` to `:165`
- **Baseline:** `[x]` exists, threshold fixed `[~]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.
