# 12.93 History of bounded downloads

**Status:** reachable - `packages/core/src/share-channels/bounded-body.ts` exists and the import graph reaches it; `packages/core/tests/share-channels-bounded-body.test.ts` imports it; not driven in a browser.

Repo facts checked at commit 37105ab by reading packages/core/src/share-channels/bounded-body.ts. Marks: `[x]` exists, `[~]` partial, `[ ]` not built.

### HIS-990 Size of a channel download

- **Parent / sub-features:** parent HIS-123, children HIS-990.1 to HIS-990.2
- **What it does:** Pins the body cap for a manifest.
- **Rules and edge cases:**
  1. The cap is 16 MB (MAX_MANIFEST_BODY_BYTES).
  2. A Content-Length over the cap is refused at once as a quick check.
  3. The real byte count is what decides, since the header can lie.
  4. Reading stops and the stream is cancelled when the count passes the cap.
  5. The error code is too-large and it is not retried.
  6. A test asserts that a stream over 16 MB is cancelled.
- **Data:** none.
- **API and events:** too-large code.
- **UI:** a download too large message.
- **Repo placement:** `packages/core/src/share-channels/bounded-body.ts`
- **Dependencies:** HIS-123
- **Acceptance:**
  - [ ] 16 MB.
  - [ ] Count real bytes.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] bounded-body.ts readBoundedText does this.
- **Arabic and RTL:** Message is translated.

### HIS-991 Body with no stream

- **Parent / sub-features:** parent HIS-990, children HIS-991.1 to HIS-991.2
- **What it does:** States the unreadable case.
- **Rules and edge cases:**
  1. A response with no body fails as unreadable.
  2. The transport turns it into invalid-manifest.
  3. Text is read as UTF-8.
  4. A bad byte sequence is replaced by the decoder, not thrown.
  5. No partial text is returned on a refusal.
  6. A test asserts the no body case.
- **Data:** none.
- **API and events:** invalid-manifest code.
- **UI:** none.
- **Repo placement:** `packages/core/src/share-channels/bounded-body.ts`
- **Dependencies:** HIS-990
- **Acceptance:**
  - [ ] Unreadable refused.
  - [ ] UTF-8.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] bounded-body.ts throws BodyLimitError unreadable.
- **Arabic and RTL:** Arabic text decodes as UTF-8.

### HIS-992 Limits inside the manifest

- **Parent / sub-features:** parent HIS-990, children HIS-992.1 to HIS-992.2
- **What it does:** Lists the structure limits.
- **Rules and edge cases:**
  1. At most 200 versions per manifest.
  2. At most 10,000 items per version.
  3. Channel and item ids are at most 200 characters.
  4. Item content is at most 1 MB, 32 levels deep and 100,000 nodes.
  5. These constants are shared by the schema and the checks.
  6. A test asserts each constant.
- **Data:** constants.
- **API and events:** none.
- **UI:** limit hints on the publish screen.
- **Repo placement:** `packages/core/src/share-channels/bounded-body.ts`
- **Dependencies:** HIS-990
- **Acceptance:**
  - [ ] Seven constants.
  - [ ] Shared.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] bounded-body.ts exports these constants.
- **Arabic and RTL:** Counts follow the locale.

### HIS-993 Measuring item content

- **Parent / sub-features:** parent HIS-990, children HIS-993.1 to HIS-993.2
- **What it does:** States how content size is measured.
- **Rules and edge cases:**
  1. measureJson walks the value without turning it to text.
  2. It stops at the first limit crossed and says which: too-large, too-deep or too-many-nodes.
  3. Strings count their UTF-8 bytes plus 2.
  4. Numbers, booleans and null count 5 each.
  5. Arrays and objects count 2 plus their parts; object keys count their bytes plus 3.
  6. A test asserts that a 33 level value is too-deep.
- **Data:** none.
- **API and events:** JsonMeasure.
- **UI:** a limit reached message naming the kind.
- **Repo placement:** `packages/core/src/share-channels/bounded-body.ts`
- **Dependencies:** HIS-990
- **Acceptance:**
  - [ ] Three reasons.
  - [ ] Approximate bytes.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] bounded-body.ts measureJson does this.
- **Arabic and RTL:** Arabic letters count 2 bytes each.

### HIS-994 Counting bytes without allocating

- **Parent / sub-features:** parent HIS-990, children HIS-994.1 to HIS-994.2
- **What it does:** States the byte count helper.
- **Rules and edge cases:**
  1. utf8ByteLength counts bytes from the code units.
  2. Under 0x80 is 1 byte, under 0x800 is 2 bytes.
  3. A valid surrogate pair is 4 bytes in total.
  4. A lone surrogate counts 3, like the standard encoder.
  5. So the count matches what a real encoding gives.
  6. A test asserts the count of an emoji is 4.
- **Data:** none.
- **API and events:** utf8ByteLength.
- **UI:** none.
- **Repo placement:** `packages/core/src/share-channels/bounded-body.ts`
- **Dependencies:** HIS-990
- **Acceptance:**
  - [ ] Matches encoder.
  - [ ] Lone surrogate 3.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [x] bounded-body.ts has this function.
- **Arabic and RTL:** Arabic is 2 bytes per letter.

### HIS-995 The cap does not bound time

- **Parent / sub-features:** parent HIS-990, children HIS-995.1 to HIS-995.2
- **What it does:** States the known limit.
- **Rules and edge cases:**
  1. The byte cap bounds memory per attempt only.
  2. A slow host can drip bytes until the 10 second timeout.
  3. The timeout covers the read, so the time is bounded elsewhere.
  4. Three attempts can take up to about 31 seconds plus waits in the worst case (proposal: state a total budget).
  5. A total time budget per sync is not built.
  6. A test documents the per attempt bound.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** `packages/core/src/share-channels/bounded-body.ts`
- **Dependencies:** HIS-990
- **Acceptance:**
  - [ ] Memory bound only.
  - [ ] Time elsewhere.
- **Test plan:** unit tests per rule.
- **Sources:** none external; limits marked proposal are ours.
- **Baseline:** [~] the per attempt time limit exists in transport.ts; no total budget.
- **Arabic and RTL:** None.
