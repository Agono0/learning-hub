# 22.57 New feature scaffold script

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `scripts/new-feature.mjs` lines 1 to 257, read in full. The script was not run and no scaffold was generated. Findings: no dry run; a missing anchor leaves a half scaffold; no rollback; the registry repair is partial; no main guard; the page list key is the index.

### REL-2803 Feature scaffold arguments

- **Parent / sub-features:** REL-2674
- **What it does:** The scaffold script takes a kebab name, an optional title, group and a no page flag.
- **Rules and edge cases:**
  - 1. The first argument that does not start with two dashes is the name.
  - 2. The name must match lowercase letters and digits joined by single dashes and start with a letter.
  - 3. A bad or missing name prints the usage line and exits with code 2.
  - 4. The title defaults to the name with each word capitalised.
  - 5. The group defaults to Create and Analyze.
  - 6. The no page flag skips the page and nav steps.
  - 7. A flag value is the token after it with no check that it exists, so a trailing title flag gives an undefined value that falls back to the default, a finding.
  - 8. A test runs the parser with good and bad names.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `scripts/new-feature.mjs`:`:1` to `:50`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; the script is not run in this pass.
- **Sources:** `scripts/new-feature.mjs`:`:1` to `:50`
- **Baseline:** `[x]` exists, flag value check `[ ]`.
- **Arabic and RTL:** No user text; the generated page text is English and a finding for the Arabic pass.

### REL-2804 Write and patch helpers

- **Parent / sub-features:** REL-2674
- **What it does:** The script never overwrites an existing file and patches wired files in place.
- **Rules and edge cases:**
  - 1. Write skips a path that exists and prints a skip line.
  - 2. Write makes parent folders and records the path in a created list.
  - 3. Patch reads a file, applies a transform and writes only when the text changed.
  - 4. An unchanged patch prints an already wired line.
  - 5. Insert after last finds the last line that matches a pattern and adds one line after it.
  - 6. A missing anchor throws, and the throw happens after earlier files were written, so a half scaffold is possible, a finding.
  - 7. There is no dry run flag in the lines read, a finding.
  - 8. A test covers skip, wire and the missing anchor.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `scripts/new-feature.mjs`:`:52` to `:90`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; the script is not run in this pass.
- **Sources:** `scripts/new-feature.mjs`:`:52` to `:90`
- **Baseline:** `[x]` exists, dry run `[ ]`.
- **Arabic and RTL:** No user text; the generated page text is English and a finding for the Arabic pass.

### REL-2805 Core domain files

- **Parent / sub-features:** REL-2674
- **What it does:** The script writes a core module, its public entry and a test skeleton.
- **Rules and edge cases:**
  - 1. It writes an index file with a zod schema for one item with a title of one to two hundred characters.
  - 2. It writes a format title function marked as a to do.
  - 3. It writes a public entry that re exports the index.
  - 4. It writes a test that parses an item and checks the trimmed title.
  - 5. Names come from the kebab name in camel and pascal form.
  - 6. The core file comments say logic is pure with no input or output.
  - 7. A name that is a reserved word in camel form is not checked, a finding.
  - 8. A test generates into a temp copy and compares the file list.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `scripts/new-feature.mjs`:`:91` to `:140`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; the script is not run in this pass.
- **Sources:** `scripts/new-feature.mjs`:`:91` to `:140`
- **Baseline:** `[x]` exists, reserved word `[ ]`.
- **Arabic and RTL:** No user text; the generated page text is English and a finding for the Arabic pass.

### REL-2806 Handler and route shim files

- **Parent / sub-features:** REL-2674
- **What it does:** The script writes a runtime neutral handler and a web route shim.
- **Rules and edge cases:**
  - 1. The handler exports a get that returns an empty items list and a post that validates the body with zod.
  - 2. Both use the route wrapper and the JSON reader of the shared api module.
  - 3. The handler file comments forbid static node imports because it also runs in the native worker.
  - 4. The shim re exports get and post and sets the node runtime.
  - 5. The post returns the formatted title and does not store anything, marked as a to do.
  - 6. No auth or rate limit is generated in the lines read, a finding.
  - 7. The generated code is data until a person edits it.
  - 8. A test asserts the two files exist and export both methods.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `scripts/new-feature.mjs`:`:141` to `:179`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; the script is not run in this pass.
- **Sources:** `scripts/new-feature.mjs`:`:141` to `:179`
- **Baseline:** `[x]` exists, auth `[ ]`.
- **Arabic and RTL:** No user text; the generated page text is English and a finding for the Arabic pass.

### REL-2807 Native registry wiring

- **Parent / sub-features:** REL-2674
- **What it does:** The script adds the new handler to the native handlers registry.
- **Rules and edge cases:**
  - 1. The registry file gets an import line after the last handler import.
  - 2. It gets an add line after the last add line.
  - 3. A file that already holds the import path is left unchanged.
  - 4. The check looks for the import path only, so a registry with the import but no add line is not repaired, a finding.
  - 5. An import or add anchor that is missing throws.
  - 6. The name used in add is the kebab name.
  - 7. The wiring runs even with the no page flag.
  - 8. A test asserts both inserts land once and a second run changes nothing.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `scripts/new-feature.mjs`:`:180` to `:190`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; the script is not run in this pass.
- **Sources:** `scripts/new-feature.mjs`:`:180` to `:190`
- **Baseline:** `[x]` exists, partial repair `[ ]`.
- **Arabic and RTL:** No user text; the generated page text is English and a finding for the Arabic pass.

### REL-2808 Page and nav wiring

- **Parent / sub-features:** REL-2674
- **What it does:** The script writes a page from the UI kit and adds a nav entry.
- **Rules and edge cases:**
  - 1. The page is a client page that reads data through the transport helper.
  - 2. It shows a loading line, a list, or an empty state.
  - 3. The list key is the index, a finding.
  - 4. The nav entry goes at the end of the chosen group block.
  - 5. An unknown group throws.
  - 6. The icon import is added when it is not present.
  - 7. The check for an existing nav entry tests the href only.
  - 8. A test asserts the nav entry and the icon import for each group name.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `scripts/new-feature.mjs`:`:191` to `:252`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; the script is not run in this pass.
- **Sources:** `scripts/new-feature.mjs`:`:191` to `:252`
- **Baseline:** `[x]` exists, key `[ ]`.
- **Arabic and RTL:** No user text; the generated page text is English and a finding for the Arabic pass.

### REL-2809 Scaffold summary and failure modes

- **Parent / sub-features:** REL-2674
- **What it does:** The script ends with a summary and next steps.
- **Rules and edge cases:**
  - 1. It prints the title and the count of created files.
  - 2. It lists three next steps: replace the to dos, run typecheck and tests, commit in steps.
  - 3. The count does not include patched files, a finding.
  - 4. There is no rollback if a later step throws.
  - 5. The script has no tests in the lines read, and none were searched for outside this file, a finding to confirm.
  - 6. It runs on import because it has no main guard, unlike the manifest script, a finding.
  - 7. Exit code is zero on success and the usage path uses 2.
  - 8. A test runs the script in a copy of the repo and checks the printed summary.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `scripts/new-feature.mjs`:`:253` to `:257`
- **Dependencies:** REL-2674
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; the script is not run in this pass.
- **Sources:** `scripts/new-feature.mjs`:`:253` to `:257`
- **Baseline:** `[x]` exists, rollback `[ ]`, tests `[ ]`.
- **Arabic and RTL:** No user text; the generated page text is English and a finding for the Arabic pass.
