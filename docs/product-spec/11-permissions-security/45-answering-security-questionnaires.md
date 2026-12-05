# 11.45 Answering security questionnaires

**Status:** reachable - `packages/core/src/permissions/index.ts` exists and the import graph reaches it; `packages/core/tests/sync-crypto.test.ts` imports it; not driven in a browser.

Buyers ask the same questions before they trust a workspace. These entries define what the product can state as fact, and how that evidence is produced without hand writing it each time.

### PRM-490 Every claim comes from a recorded fact

- **Parent / sub-features:** children PRM-491 (evidence set), PRM-492 (attestations), PRM-493 (limits), PRM-499 (review)
- **What it does:** A security answer is generated from a fact the product can point at, and never from a person's memory of how the system works.
- **Rules and edge cases:**
  - 1. Each answer in the library names the fact it comes from: a setting, a constant in the code, a test, or a policy document with a version.
  - 2. An answer with no fact behind it is marked unanswered rather than guessed.
  - 3. An answer states what the product does, and never what it intends to do.
  - 4. A fact that changes makes its answers stale, and a stale answer cannot be exported until it is reviewed.
  - 5. The library is versioned, and an export names the library version so a buyer and a seller can refer to the same text.
  - 6. Two people answering the same question get the same words, because the words live in the library and not in a document.
  - 7. A question the product does not have an answer for is listed as out of scope with a reason, not omitted.
- **Data:** `security_answers` table with the question, the answer, the fact reference, and a reviewed at time.
- **API and events:** read and review endpoints; `answer.reviewed`.
- **UI:** The answers library in workspace settings under security.
- **Repo placement:** `packages/core/src/security/answers.ts` (new), `apps/web/src/app/workspace/[id]/settings/security-answers.tsx` (new).
- **Dependencies:** PRM-050, PRM-491, PRM-100.
- **Acceptance:**
  - [ ] Every answer has a fact reference.
  - [ ] An answer without one is marked unanswered.
  - [ ] Answers are stated as current behaviour only.
  - [ ] A changed fact makes its answers stale.
  - [ ] Exports carry the library version.
  - [ ] The same question gets the same words.
  - [ ] Out of scope items are listed with a reason.
- **Test plan:** a library test that every answer resolves its fact, a staleness test after a settings change.
- **Sources:** our design.
- **Baseline:** `[ ]` no answers library exists.
- **Arabic and RTL:** The library is written in English for buyers, and the UI labels are Arabic.

### PRM-491 The evidence set

- **Parent / sub-features:** parent PRM-490
- **What it does:** The product can produce a fixed set of evidence documents, each from a source that is checked, so a buyer gets the same pack every time.
- **Rules and edge cases:**
  - 1. The set is: the permission model summary, the audit log schema and retention, the data residency options, the encryption summary, the subprocessor list, the access review procedure, and the incident response procedure.
  - 2. Each document is generated from the product's own configuration and schema, with the workspace's actual values filled in.
  - 3. The permission model summary lists the roles and permissions with their ids, taken from the code constants rather than retyped.
  - 4. The audit log section names the event kinds and the retention period the workspace actually has.
  - 5. The encryption summary states what is encrypted, with what, and what is not encrypted, without claiming more than the code does.
  - 6. The subprocessor list is maintained by the service operator and carries a last updated date.
  - 7. A document that cannot be generated, because a value is missing, is listed as unavailable rather than filled with a placeholder.
- **Data:** generators per document reading settings and schema.
- **API and events:** an export endpoint returning a zip of the documents.
- **UI:** The evidence pack page with the seven documents and their generated times.
- **Repo placement:** `packages/core/src/security/evidence.ts` (new).
- **Dependencies:** PRM-490, PRM-100, ENC-170.
- **Acceptance:**
  - [ ] All seven documents exist.
  - [ ] Each is generated from configuration or schema.
  - [ ] Role and permission ids come from the constants.
  - [ ] The retention value is the workspace's own.
  - [ ] The encryption summary states gaps as well as coverage.
  - [ ] The subprocessor list carries a date.
  - [ ] Missing values produce unavailable, not a placeholder.
- **Test plan:** a generator test per document, a snapshot test for the permission summary.
- **Sources:** our design.
- **Baseline:** `[ ]` no evidence generators exist.
- **Arabic and RTL:** Document titles are English with Arabic UI labels around them.

### PRM-492 What the product will not attest

- **Parent / sub-features:** parent PRM-490
- **What it does:** Some claims are outside what the software can say, and the library refuses them rather than producing comfortable wording.
- **Rules and edge cases:**
  - 1. The product does not attest to a certification it does not hold, and the library has no answer for one.
  - 2. It does not state a compliance status for a regime, only the controls it implements, because compliance depends on the operator's whole organisation.
  - 3. It does not claim a security property that a test does not cover, and the answer says which test covers it.
  - 4. It does not promise a recovery time or a recovery point for data the operator does not back up, and the answer says what is actually backed up.
  - 5. It does not state that data is never lost, only what the durability rules are.
  - 6. It does not answer a question about a customer's own configuration, because that is the customer's answer to give.
  - 7. Each refusal answer explains in one sentence what the buyer should ask the operator instead.
- **Data:** the refusal answers with their explanations.
- **API and events:** the library returns the refusal text like any answer.
- **UI:** The library marks refusal answers with a distinct label.
- **Repo placement:** `packages/core/src/security/answers.ts` (new).
- **Dependencies:** PRM-490, PRM-491, PRM-170.
- **Acceptance:**
  - [ ] No certification is claimed.
  - [ ] No regime compliance status is stated.
  - [ ] Each security property names its test.
  - [ ] Recovery claims match what is backed up.
  - [ ] No data never lost claim.
  - [ ] Customer configuration questions are refused.
  - [ ] Each refusal names the right recipient.
- **Test plan:** a copy review of every refusal answer, a test that no answer contains a certification name.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The refusal label is a short Arabic word and the answer text stays English.

### PRM-493 Questionnaire import

- **Parent / sub-features:** parent PRM-490
- **What it does:** A buyer's spreadsheet can be imported, matched to the library, and filled, with unmatched questions left visibly blank.
- **Rules and edge cases:**
  - 1. The import accepts a CSV or spreadsheet with a question column and an answer column, and it does not require a fixed order.
  - 2. Matching is by exact question text first, then by a normalised form, and the match method is shown per row.
  - 3. A question with no match is left blank and listed at the end, never filled with the nearest answer.
  - 4. The filled file keeps the buyer's own row order and column order.
  - 5. A row that the library answers with a refusal gets the refusal text and a marker, so the seller can decide whether to send it.
  - 6. The import never changes the library, and a suggested new question is a separate action.
  - 7. The filled file carries a header note naming the library version and the date.
- **Data:** none new beyond the library.
- **API and events:** an import endpoint returning a filled file and a match report.
- **UI:** The import screen with the match report.
- **Repo placement:** `packages/core/src/security/questionnaire.ts` (new).
- **Dependencies:** PRM-490, PRM-491.
- **Acceptance:**
  - [ ] Both formats are accepted in any order.
  - [ ] Match method is shown per row.
  - [ ] Unmatched questions stay blank and listed.
  - [ ] Row and column order are preserved.
  - [ ] Refusals are marked for a decision.
  - [ ] The import never edits the library.
  - [ ] The header note names version and date.
- **Test plan:** an import fixture with mixed matches, an order preservation test.
- **Sources:** our design.
- **Baseline:** `[ ]` no import exists.
- **Arabic and RTL:** Buyer question text is passed through unchanged, including any right to left text.

### PRM-494 Evidence for one workspace versus the product

- **Parent / sub-features:** parent PRM-491
- **What it does:** The pack separates what is true of the product from what is true of this workspace, so a buyer is not misled by the other one.
- **Rules and edge cases:**
  - 1. Product level facts are marked product, and workspace level facts are marked workspace, on every line of the pack.
  - 2. The workspace section fills in the actual role list, the actual retention, the actual residency, and the actual integrations in use.
  - 3. A workspace with a setting that differs from the product default says so explicitly, with both values.
  - 4. The pack never includes another workspace's configuration, and a person can only generate it for a workspace they own.
  - 5. The product section is identical across workspaces at the same version, so two buyers can compare.
  - 6. The pack states the generation time and the person who generated it.
  - 7. A workspace level fact that cannot be determined is marked unknown rather than defaulted.
- **Data:** workspace configuration read at generation time.
- **API and events:** the export endpoint takes a workspace id and requires ownership.
- **UI:** The pack page with the two sections.
- **Repo placement:** `packages/core/src/security/evidence.ts` (new).
- **Dependencies:** PRM-491, PRM-050, PRM-180.
- **Acceptance:**
  - [ ] Every line is marked product or workspace.
  - [ ] Workspace values are the real ones.
  - [ ] A non default setting shows both values.
  - [ ] No other workspace's configuration appears.
  - [ ] The product section is identical at one version.
  - [ ] Generation time and person are stated.
  - [ ] Unknown facts are marked unknown.
- **Test plan:** a two workspace fixture test, a permission test for non owners.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Section headings are English with Arabic labels in the UI.

### PRM-495 Keeping the answers honest over time

- **Parent / sub-features:** parent PRM-490
- **What it does:** A change to the product or a workspace setting flags the answers it touches, and nothing silently drifts.
- **Rules and edge cases:**
  - 1. A settings change that a fact references flags every answer that references it, with the change id.
  - 2. A code change that alters a referenced constant is caught by a test that compares the constant to the answer text where the answer quotes it.
  - 3. A flagged answer shows in the library as needing review, with the reason and the date.
  - 4. An export refuses to include a flagged answer unless the exporter acknowledges it, and the acknowledgement is recorded.
  - 5. The review is a one action confirm or edit, and the reviewer's name is stored.
  - 6. The library shows the count of answers needing review at the top, so the work is visible.
  - 7. A quarterly review reminder is a task the workspace can schedule, and it lists the flagged and the oldest reviewed answers.
- **Data:** a flagged state and a reviewed by field per answer.
- **API and events:** `answer.reviewed` and `answer.flagged`.
- **UI:** The library with the count and the review actions.
- **Repo placement:** `packages/core/src/security/answers.ts` (new).
- **Dependencies:** PRM-490, PRM-240, PRM-260.
- **Acceptance:**
  - [ ] Settings changes flag referencing answers.
  - [ ] A constant comparison test exists.
  - [ ] Flagged answers show the reason and date.
  - [ ] Export needs an acknowledgement for flagged answers.
  - [ ] Review is one action and stores the name.
  - [ ] The count shows at the top.
  - [ ] The quarterly task lists both groups.
- **Test plan:** a flagging test per change kind, an export acknowledgement test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** The count line uses Arabic digits and the plural form for its band.

### PRM-496 Who may generate a pack

- **Parent / sub-features:** parent PRM-491; children PRM-100
- **What it does:** Generating the evidence pack is a permission, and every generation is recorded, because the pack leaves the building.
- **Rules and edge cases:**
  - 1. The permission is `export_security_evidence`, held by owners and by a role the workspace can create for it.
  - 2. Every generation writes an audit row with the person, the workspace, the library version, and the document list.
  - 3. The pack is generated as a download and is not stored on the server after it is sent.
  - 4. A person who loses the permission cannot generate a pack, and a pack generated before the loss is unaffected.
  - 5. The download link is single use and expires in 15 minutes.
  - 6. A machine identity cannot hold the permission, because it is on the excluded list for sharing out of the workspace (PRM-441).
  - 7. The pack never includes the audit log itself, only its schema and retention.
- **Data:** the permission id and the audit row kind.
- **API and events:** the export endpoint behind the permission.
- **UI:** The generate action visible only with the permission.
- **Repo placement:** `packages/core/src/security/evidence.ts` (new).
- **Dependencies:** PRM-100, PRM-441, PRM-491.
- **Acceptance:**
  - [ ] The permission id exists and is assignable.
  - [ ] Every generation writes an audit row.
  - [ ] Nothing is stored after the download.
  - [ ] Loss of the permission blocks new packs only.
  - [ ] The link is single use and expires in 15 minutes.
  - [ ] A machine identity cannot hold it.
  - [ ] The audit log itself is never included.
- **Test plan:** a permission test, an audit row test, a link expiry test.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/permissions/index.ts` lists the permission ids; `export_security_evidence` is not among them.
- **Arabic and RTL:** The generate action label is a short Arabic phrase.

### PRM-497 Answering about a past version

- **Parent / sub-features:** parent PRM-490
- **What it does:** A buyer asking about an older version gets the answers as they were, clearly dated, rather than today's answers applied backwards.
- **Rules and edge cases:**
  - 1. The library keeps every reviewed version of an answer with its dates.
  - 2. A past version export names the version and the dates the answers were in force.
  - 3. An answer changed for a reason carries the reason, so a past answer can be explained rather than excused.
  - 4. The past export never mixes versions within one answer.
  - 5. A question that did not exist in the past version is listed as not asked rather than answered.
  - 6. The current export always wins for a current question, and the past one is for a specific request about a period.
  - 7. The past export is generated under the same permission and audit rules.
- **Data:** answer versions with valid from and valid to.
- **API and events:** the export endpoint takes a version parameter.
- **UI:** The library with a version history per answer.
- **Repo placement:** `packages/core/src/security/answers.ts` (new).
- **Dependencies:** PRM-490, PRM-496, PRM-495.
- **Acceptance:**
  - [ ] Every reviewed version is kept with dates.
  - [ ] A past export names the version and dates.
  - [ ] A changed answer carries the reason.
  - [ ] No mixing of versions within an answer.
  - [ ] Missing questions are listed as not asked.
  - [ ] The current export is the default.
  - [ ] The same permission and audit rules apply.
- **Test plan:** a version fixture test, a past export test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Dates in the export use the reader's timezone where shown in the UI.

### PRM-498 Evidence about the vault

- **Parent / sub-features:** parent PRM-491; children ENC-170
- **What it does:** The pack can state what the vault encrypts and what it does not, and it says the second part as clearly as the first.
- **Rules and edge cases:**
  - 1. The vault section lists what is encrypted end to end, what is encrypted at rest only, and what is not encrypted, in three lists.
  - 2. The end to end list names item bodies, version bodies, the search index, and titles, per the vault design.
  - 3. The at rest list names everything the service stores that the person cannot decrypt alone.
  - 4. The not encrypted list names the metadata the service sees, such as counts, timestamps, and device identifiers.
  - 5. The section states that a lost device key with no recovery route means the vault is unrecoverable, in one sentence a buyer will read.
  - 6. The section never claims that the service cannot see anything, because the metadata list would contradict it.
  - 7. The section names the algorithms and the key derivation cost as they are configured, with the values.
- **Data:** the vault configuration values read at generation time.
- **API and events:** part of the evidence export.
- **UI:** The vault section of the pack.
- **Repo placement:** `packages/core/src/security/evidence.ts` (new).
- **Dependencies:** PRM-491, ENC-170, ENC-020.
- **Acceptance:**
  - [ ] The three lists exist.
  - [ ] The end to end list matches the vault design.
  - [ ] The at rest list is complete for service stored data.
  - [ ] The metadata list is stated.
  - [ ] The unrecoverable sentence is present.
  - [ ] No claim that nothing is visible.
  - [ ] Algorithms and costs carry their values.
- **Test plan:** a generator test comparing the lists to the design constants, a copy review.
- **Sources:** our design.
- **Baseline:** `[~]` `packages/core/src/sync-crypto.ts` fixes AES-256-GCM and 210,000 iterations; no evidence section exists.
- **Arabic and RTL:** Algorithm names stay in Latin script inside the English document.

### PRM-499 Reviewing the evidence library

- **Parent / sub-features:** parent PRM-490
- **What it does:** The library is reviewed on a schedule, and the review output is a list of what changed and what needs a person's decision.
- **Rules and edge cases:**
  - 1. The review lists answers flagged since the last review, answers not reviewed in 180 days, and questions with no answer.
  - 2. Each item gets one of three decisions: keep, edit, or mark out of scope, with a reason.
  - 3. The review cannot be closed with an undecided flagged answer, because a stale claim is the thing being prevented.
  - 4. The review writes one audit row with the counts and the decisions.
  - 5. The review is a task the workspace can schedule quarterly (PRM-260).
  - 6. The next review shows the previous decisions per answer, so reasoning travels.
  - 7. The review never edits answers automatically, and a suggested edit is a draft a person accepts.
- **Data:** the review record with decisions.
- **API and events:** `review.completed` for the evidence library.
- **UI:** The review page with the three groups.
- **Repo placement:** `apps/web/src/app/workspace/[id]/settings/security-answers.tsx` (new).
- **Dependencies:** PRM-495, PRM-260, PRM-497.
- **Acceptance:**
  - [ ] The three groups are listed.
  - [ ] Every item gets one of three decisions with a reason.
  - [ ] Closure is blocked while a flagged answer is undecided.
  - [ ] One audit row carries the counts.
  - [ ] The quarterly schedule exists.
  - [ ] Previous decisions are shown.
  - [ ] No automatic edit.
- **Test plan:** a review fixture test, a closure blocking test.
- **Sources:** our design.
- **Baseline:** `[ ]` nothing exists.
- **Arabic and RTL:** Group headings are Arabic and the answer text stays English.
