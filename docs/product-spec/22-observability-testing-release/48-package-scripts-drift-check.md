# 22.48 Package scripts drift check

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `scripts/check-package-scripts.mjs` (88 lines, read in full). The script was not run and `package.json` was not read in this pass. Findings: the pattern only matches two spellings of the workspace flag, so another spelling slips through; the orphan check passes any file whose name appears anywhere in the package text, so a short name matches too often; the workspace lookup only strips one scope prefix; the doc count pins named in the comment are not in the file.

### REL-2752 Script drift check scope

- **Parent / sub-features:** REL-101
- **What it does:** The check finds root scripts that call a workspace script that does not exist.
- **Rules and edge cases:**
  - 1. Each root script text is searched for the run X with workspace Y form and the run X with short flag Y form.
  - 2. The script name and the workspace name are taken from the match.
  - 3. The scope prefix learning hub is removed from the workspace name.
  - 4. The workspace folder is looked up under packages first and then apps.
  - 5. A missing folder is an error naming the root script and the workspace.
  - 6. A missing script in the found package is an error that mentions silent no ops.
  - 7. Errors make the command exit with code one.
  - 8. A test asserts both error kinds with a temporary tree.
- **Data:** none.
- **API and events:** an npm script check.
- **UI:** none.
- **Repo placement:** `scripts/check-package-scripts.mjs`:`:15` to `:53`
- **Dependencies:** REL-101
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `scripts/check-package-scripts.mjs`:`:15` to `:53`
- **Baseline:** `[x]` exists.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2753 Spellings the pattern misses

- **Parent / sub-features:** REL-101
- **What it does:** Only two command spellings are matched.
- **Rules and edge cases:**
  - 1. The pattern needs run, the name, then the flag and the workspace, in that order.
  - 2. The form with the workspace flag before run is not matched, a finding.
  - 3. The form with several workspaces or the all flag is not matched.
  - 4. A script that calls a shell script that calls the workspace is not followed.
  - 5. A miss gives no warning, so the guard can pass while the bug exists.
  - 6. The proposal is to also match the flag before run and to use the npm workspace list command.
  - 7. The no op class that motivated the check can return through these forms.
  - 8. A test lists each missed form and asserts it is caught once built.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `scripts/check-package-scripts.mjs`:`:25` to `:30`
- **Dependencies:** REL-101
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `scripts/check-package-scripts.mjs`:`:25` to `:30`
- **Baseline:** `[~]` partial, extra forms `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2754 Orphan script warning

- **Parent / sub-features:** REL-101
- **What it does:** A top level script file that nothing names gets a warning.
- **Rules and edge cases:**
  - 1. Files starting with a dot, the archive folder and node modules are skipped.
  - 2. The text to search is the package JSON, every script command and the text of every sibling script.
  - 3. A file counts as mentioned if its name appears anywhere in that text.
  - 4. The file's own text is in the search text, so a file that names itself is always mentioned, a finding.
  - 5. A short file name may match inside a longer unrelated word, a finding.
  - 6. A warning does not fail the command.
  - 7. The warning says to move the file to the archive folder.
  - 8. A test asserts a self naming file is not flagged and records the gap.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `scripts/check-package-scripts.mjs`:`:55` to `:80`
- **Dependencies:** REL-101
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `scripts/check-package-scripts.mjs`:`:55` to `:80`
- **Baseline:** `[x]` exists, self match `[~]` defect.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2755 Script check output and exit

- **Parent / sub-features:** REL-101
- **What it does:** The run prints warnings and errors and a final line.
- **Rules and edge cases:**
  - 1. Each warning prints with a WARN prefix on the warning stream.
  - 2. Each error prints with an ERROR prefix on the error stream.
  - 3. Any error prints a count and exits with one.
  - 4. With no error a final line gives the script file count and the warning count.
  - 5. Warnings never change the exit code.
  - 6. The doc count pins named in the file comment are not in this file, a finding that the guard is incomplete.
  - 7. The command runs in CI through the check scripts command per the comment.
  - 8. A test asserts the exit code with one error and with only warnings.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `scripts/check-package-scripts.mjs`:`:82` to `:88`
- **Dependencies:** REL-101
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `scripts/check-package-scripts.mjs`:`:82` to `:88`
- **Baseline:** `[x]` exists, doc pins `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.
