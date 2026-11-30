# 22.55 Static export server script

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `scripts/serve-static.mjs` (44 lines, read in full). The script was not run and no test was read. Findings: the folder check compares text prefixes, so a sibling folder whose name starts with the export folder name passes; a bad percent code in the address throws and stops the server; a missing file returns the 404 page with status 200 when that page exists; the server listens on all network addresses; the MIME list is short.

### REL-2791 Static server arguments

- **Parent / sub-features:** REL-101
- **What it does:** The server takes a folder and a port from the command line.
- **Rules and edge cases:**
  - 1. The folder defaults to the web export folder and is made absolute.
  - 2. The port defaults to 4173 and is read as a number.
  - 3. A non number port gives a bad port value with no message, a finding.
  - 4. The server prints the folder and the local address once listening.
  - 5. The script has no dependencies.
  - 6. It serves the exact bundle the shell ships so the worker, sqlite wasm and OPFS work on localhost, per the comment.
  - 7. It is a dev tool and not part of the shipped app.
  - 8. A test starts it on a random port and fetches the index.
- **Data:** none.
- **API and events:** a node script call.
- **UI:** none.
- **Repo placement:** `scripts/serve-static.mjs`:`:1` to `:10`, `:44`
- **Dependencies:** REL-101
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `scripts/serve-static.mjs`:`:1` to `:10`, `:44`
- **Baseline:** `[x]` exists, port check `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2792 Static server path guard

- **Parent / sub-features:** REL-101
- **What it does:** A path check keeps requests inside the export folder.
- **Rules and edge cases:**
  - 1. The address path is decoded and joined to the folder and normalised.
  - 2. A result that does not start with the folder text gets status 403.
  - 3. A sibling folder named like the export folder plus a suffix passes the text prefix check, a finding.
  - 4. The proposal is to compare with the folder plus a separator.
  - 5. A bad percent code makes the decode throw and the request handler has no catch, so the process may stop, a finding.
  - 6. The server is a local dev tool, so the risk is low, and the finding is for hygiene.
  - 7. Query strings are dropped by the URL parser.
  - 8. A test asserts a dot dot path is refused and the sibling case once fixed.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `scripts/serve-static.mjs`:`:23` to `:30`
- **Dependencies:** REL-101
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `scripts/serve-static.mjs`:`:23` to `:30`
- **Baseline:** `[~]` prefix check, decode error `[~]` defects.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2793 Static server file choice and status

- **Parent / sub-features:** REL-101
- **What it does:** The server picks a file and a status code.
- **Rules and edge cases:**
  - 1. A directory request serves its index file.
  - 2. A missing file falls back to the 404 page of the export.
  - 3. The status is 200 when the chosen file exists, so the 404 page is served with 200, a finding.
  - 4. If the 404 page is also missing the status is 404 with a stream error, unverified.
  - 5. The proposal is to keep the file choice and set 404 for a missing request.
  - 6. Single page app routes may rely on the 200, and that was not checked.
  - 7. The file is streamed with no error handler, a finding.
  - 8. A test asserts the status for a missing path.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `scripts/serve-static.mjs`:`:29` to `:36`
- **Dependencies:** REL-101
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `scripts/serve-static.mjs`:`:29` to `:36`
- **Baseline:** `[~]` status `[~]`, stream error `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2794 Static server headers and address

- **Parent / sub-features:** REL-101
- **What it does:** Headers and the listening address are fixed in code.
- **Rules and edge cases:**
  - 1. The content type comes from a map of twelve extensions and else octet stream.
  - 2. Missing types include jpg, gif, webp, webmanifest, map and others, a finding.
  - 3. The cache control is no store, so every load reads the disk.
  - 4. No range requests are supported.
  - 5. The listen call has no host, so the server accepts connections on all network addresses, a finding.
  - 6. The proposal is to bind to localhost by default and add a host option.
  - 7. No cross origin isolation headers are set in the lines read, so features that need them cannot be tested here, unverified.
  - 8. A test asserts the wasm type is application slash wasm.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `scripts/serve-static.mjs`:`:8` to `:21`, `:31` to `:44`
- **Dependencies:** REL-101
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a unit test per rule; an edge test; a repeat test.
- **Sources:** `scripts/serve-static.mjs`:`:8` to `:21`, `:31` to `:44`
- **Baseline:** `[x]` exists, bind address `[~]`, types `[ ]`.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.
