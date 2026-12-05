# 22.42 Client telemetry and boundary tests

**Status:** reachable - `apps/web/src/lib/telemetry.ts` exists and the import graph reaches it; `apps/web/tests/telemetry.test.ts` imports it; not driven in a browser.

Header: repo checked at commit 547fd378. Template: `../00-entry-template.md`. Grounded in `apps/web/tests/telemetry.test.ts` (246 lines, fully read). The code under test (`apps/web/src/lib/telemetry.ts`, `GlobalErrorBoundary`) was not read and the tests were not run, so each entry states what the test asserts. Findings: the boundary test named for `reportError` asserts only the `onError` call and the saved error info, not a report; the fallback test shows the raw error message on screen; the endpoint and cache are module state reset by the test setup; the dedupe test asserts three calls but not the 60 second expiry.

### REL-2712 Client secret scrub tests

- **Parent / sub-features:** REL-102
- **What it does:** Tests show the client removes tokens and passwords before sending.
- **Rules and edge cases:**
  - 1. A GitHub classic token in text becomes the GitHub token tag.
  - 2. A fine grained GitHub token with the pat prefix becomes the same tag.
  - 3. A bearer token becomes the bearer prefix plus the token tag.
  - 4. A password inside a URL keeps the user and host and is replaced.
  - 5. Key value pairs for an API key, a password and a secret token are replaced.
  - 6. Each assertion compares the full output string except the last, which checks for the tag only.
  - 7. Message text only is tested here, not stack or breadcrumbs.
  - 8. A proposal adds an input with two secrets in one line.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/tests/telemetry.test.ts`:`:18` to `:43`
- **Dependencies:** REL-102
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a test that mirrors the asserted case; a mutation check; a repeat run.
- **Sources:** `apps/web/tests/telemetry.test.ts`:`:18` to `:43`
- **Baseline:** `[x]` tests exist. Code under test not read.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2713 Client home path scrub tests

- **Parent / sub-features:** REL-807
- **What it does:** Tests show a user name in a file path is replaced.
- **Rules and edge cases:**
  - 1. A Windows path with a Users folder keeps the folder and replaces the user name.
  - 2. A Linux home path replaces the user name.
  - 3. A macOS Users path replaces the user name.
  - 4. The rest of the path, file and line stay unchanged.
  - 5. The replacement tag is the word user in square brackets.
  - 6. The Windows case uses doubled backslashes in source, so the real string has single ones.
  - 7. A path with a space in the name is not tested, a gap.
  - 8. A proposal tests a path under a network share.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/tests/telemetry.test.ts`:`:45` to `:56`
- **Dependencies:** REL-807
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a test that mirrors the asserted case; a mutation check; a repeat run.
- **Sources:** `apps/web/tests/telemetry.test.ts`:`:45` to `:56`
- **Baseline:** `[x]` tests exist, spaces `[ ]`. Code under test not read.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2714 Crash payload shape test

- **Parent / sub-features:** REL-101
- **What it does:** A test shows the client posts a clean report to the configured endpoint.
- **Rules and edge cases:**
  - 1. The call posts to `/api/v1/telemetry/crash` with the post method.
  - 2. The error name and component are copied into the body.
  - 3. A secret in the message is replaced before sending.
  - 4. The body carries a platform, an app version and a numeric timestamp.
  - 5. The platform and version values are only asserted to be defined, a gap.
  - 6. The call goes through the injected fetch, not the global one.
  - 7. The function returns true when the post is sent.
  - 8. A proposal asserts the exact version string from the build.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/tests/telemetry.test.ts`:`:59` to `:92`
- **Dependencies:** REL-101
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a test that mirrors the asserted case; a mutation check; a repeat run.
- **Sources:** `apps/web/tests/telemetry.test.ts`:`:59` to `:92`
- **Baseline:** `[x]` test exists, values `[ ]`. Code under test not read.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2715 Client crash dedupe test

- **Parent / sub-features:** REL-101
- **What it does:** A test shows the same error from the same component is sent once.
- **Rules and edge cases:**
  - 1. The first report returns true and posts once.
  - 2. An immediate repeat returns false and posts nothing.
  - 3. A different component with the same error is sent.
  - 4. The test title says sixty seconds, but no clock is moved, so expiry is not tested, a finding.
  - 5. The cache is cleared before each test.
  - 6. The key appears to use component and message, an inference from the third case.
  - 7. Two sends are expected in total.
  - 8. A proposal uses fake timers to cross the window.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/tests/telemetry.test.ts`:`:94` to `:111`
- **Dependencies:** REL-101
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a test that mirrors the asserted case; a mutation check; a repeat run.
- **Sources:** `apps/web/tests/telemetry.test.ts`:`:94` to `:111`
- **Baseline:** `[x]` test exists, expiry `[ ]`. Code under test not read.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2716 Client crash failure handling tests

- **Parent / sub-features:** REL-101
- **What it does:** Tests show odd inputs and a dead network do not throw.
- **Rules and edge cases:**
  - 1. A plain string error is sent and returns true.
  - 2. An object with a code and message is sent and returns true.
  - 3. Both calls post once each.
  - 4. A rejected fetch makes the function return false and not throw.
  - 5. A custom endpoint is read back and used for the post.
  - 6. The endpoint setter is module state, so a test must reset it in setup.
  - 7. No retry is tested, so a failed report is lost, a finding.
  - 8. A proposal decides whether failed reports are queued.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/tests/telemetry.test.ts`:`:113` to `:136`
- **Dependencies:** REL-101
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a test that mirrors the asserted case; a mutation check; a repeat run.
- **Sources:** `apps/web/tests/telemetry.test.ts`:`:113` to `:136`
- **Baseline:** `[x]` tests exist, retry `[ ]` by design to decide. Code under test not read.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2717 Global error handler registration test

- **Parent / sub-features:** REL-101
- **What it does:** A test shows the window listeners are added and removed.
- **Rules and edge cases:**
  - 1. The test swaps the window for a stub with two methods.
  - 2. Initializing adds an error listener and an unhandled rejection listener.
  - 3. The cleanup function removes both.
  - 4. The listener table is a plain map in the test.
  - 5. The window is restored in a finally block.
  - 6. The handlers' content, what they report, is not tested, a gap.
  - 7. The cleanup is a function returned by the init call.
  - 8. A proposal fires each handler and asserts one report.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/tests/telemetry.test.ts`:`:139` to `:177`
- **Dependencies:** REL-101
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a test that mirrors the asserted case; a mutation check; a repeat run.
- **Sources:** `apps/web/tests/telemetry.test.ts`:`:139` to `:177`
- **Baseline:** `[x]` test exists, handler content `[ ]`. Code under test not read.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.

### REL-2718 Error boundary render tests

- **Parent / sub-features:** REL-807
- **What it does:** Tests show the boundary renders children, a calm fallback and a custom fallback.
- **Rules and edge cases:**
  - 1. With no error it renders its children.
  - 2. In an error state it shows the text Something unexpected happened.
  - 3. The fallback also shows the error message, the Try again button and the Reload application button.
  - 4. The raw message appears on screen, so a message with a secret would show, a finding to weigh.
  - 5. A custom fallback function gets the error and a reset function.
  - 6. The custom fallback text is rendered in place of the default.
  - 7. Rendering uses the server string renderer, so no browser events are tested.
  - 8. A proposal checks the fallback in Arabic with the layout mirrored.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/tests/telemetry.test.ts`:`:179` to `:204` and `:232` to `:245`
- **Dependencies:** REL-807
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a test that mirrors the asserted case; a mutation check; a repeat run.
- **Sources:** `apps/web/tests/telemetry.test.ts`:`:179` to `:204` and `:232` to `:245`
- **Baseline:** `[x]` tests exist, Arabic `[ ]`. Code under test not read.
- **Arabic and RTL:** The fallback text is English only in this test; it needs Arabic text and a mirrored layout.

### REL-2719 Error boundary catch and reset tests

- **Parent / sub-features:** REL-101
- **What it does:** Tests show a caught error is stored and passed on, and reset clears it.
- **Rules and edge cases:**
  - 1. Catching an error stores the component stack in the state.
  - 2. The optional `onError` prop is called with the error and the info.
  - 3. The test name says it calls `reportError`, but no assertion checks a report, a finding.
  - 4. Reset sets the error flag false.
  - 5. Reset clears the error and the error info.
  - 6. The boundary is built by hand and its state set directly, which skips the React lifecycle.
  - 7. The catch test runs without a fetch stub, so a real send could be tried, a finding to check.
  - 8. A proposal asserts one report per caught error.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `apps/web/tests/telemetry.test.ts`:`:206` to `:230`
- **Dependencies:** REL-101
- **Acceptance:**
  - [ ] The rule is exact.
  - [ ] The edge cases are tested.
- **Test plan:** a test that mirrors the asserted case; a mutation check; a repeat run.
- **Sources:** `apps/web/tests/telemetry.test.ts`:`:206` to `:230`
- **Baseline:** `[x]` tests exist, report assertion `[ ]`. Code under test not read.
- **Arabic and RTL:** Task titles keep their own script and direction; the layout mirrors for RTL.
