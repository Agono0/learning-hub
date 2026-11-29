# 14.74 A privacy notice on a form

Header: repo read at branch head `52520c40` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the short text that tells the respondent who collects their answers and why. The respondent's view is FRS-009's family; the submitter's identity rules are FRS-006; the purpose-line discipline for contact fields is PHN-003's family.

Read in the tree before writing:

- FRS-009 states what a submitter can and cannot see; nothing there obliges the owner to say who they are. A public form that collects personal answers with no stated collector is the bad pattern this file closes.

### PNO-001 Every public form shows a stated collector line: who runs this form and where their answers go

- **Parent / sub-features:** root of 14.74. Children PNO-002 (the owner's own notice text), PNO-003 (what the notice never claims).
- **What it does:** A published form carries a small fixed block naming the collecting workspace's display name and the fact that answers go to that workspace, shown before the first field.
- **Rules and edge cases:**
  - 1. The block names the workspace's display name (folder 15's workspace identity family) as the collector, because "this form collects your answers" without a name is a mystery box asking for your email.
  - 2. The block states where answers go in one plain line - stored with the collector, visible to them - because the respondent's mental model of the destination is the whole point.
  - 3. The block sits before the first field on every page of a multi-page form, per FFM-004's structure, because a notice after the questions is a notice after the answers.
  - 4. The block cannot be removed from a public form; the owner extends it (PNO-002), never deletes it, because the platform's name for itself is that forms here say who is asking.
  - 5. A test publishes and asserts the block with the workspace name before the first field.
  - 6. A test tries to remove the block and asserts no such control exists.
- **Data:** reads the workspace identity; no new storage.
- **API and events:** the public form render path.
- **UI:** the collector block at the top of the form.
- **Repo placement:** the public form renderer beside FRS-001's family (`new`), tests (`new`).
- **Dependencies:** FRS-001, FRS-009, FFM-004.
- **Acceptance:**
  - [ ] Named collector before the first field.
  - [ ] Destination stated in one line.
  - [ ] Non-removable.
- **Test plan:** a render test; a no-removal test.
- **Sources:** our design.
- **Baseline:** `[ ]` no collector block exists.
- **Arabic and RTL:** The block is translated and mirrors, with the workspace's name in its own script.

### PNO-002 The owner can add their own notice text and policy link, shown with the block and never instead of it

- **Parent / sub-features:** PNO-001. Children PNO-002.1 (the text), PNO-002.2 (the link).
- **What it does:** The owner writes an optional notice (what they collect, why, how long they keep it) and links their policy; both render with the fixed block.
- **Rules and edge cases:**
  - 1. The owner's text renders under the fixed block, plainly marked as the collector's own words, because the platform's guarantee and the collector's claim must never blur into one voice.
  - 2. The text is bounded to a stated length and rendered as plain text with one optional link, because a notice field with full formatting is a decoration channel, not a notice.
  - 3. The link renders with its URL visible and opens externally per the link safety rules, because a policy link that hides its destination is a phishing shape on a trusted page.
  - 4. Changing the notice text versions with the form (FFM-008's family), because what the respondent was told at submit time is a fact worth keeping beside their answers, as CNS-001's snapshot discipline states for terms.
  - 5. A test sets text and link and asserts the rendering and the marking.
  - 6. A test versions the text and asserts the old response keeps its snapshot reference.
- **Data:** the notice text on the form definition, versioned with it.
- **API and events:** the builder write path.
- **UI:** the notice editor in settings and its rendering on the form.
- **Repo placement:** the builder settings and the public renderer (`new`), tests (`new`).
- **Dependencies:** PNO-001, FFM-008, CNS-001.
- **Acceptance:**
  - [ ] Owner text marked as the collector's.
  - [ ] Bounded, plain, one link with visible URL.
  - [ ] Versioned with the form.
- **Test plan:** a rendering test; a versioning test.
- **Sources:** our design.
- **Baseline:** `[ ]` no owner notice mechanism exists.
- **Arabic and RTL:** The owner's text keeps its own words and script; the chrome around it mirrors.

### PNO-003 The notice never claims compliance, certification or safety; it states facts and leaves judgment to the respondent

- **Parent / sub-features:** PNO-001. Children PNO-003.1 (the banned claims), PNO-003.2 (the respondent's exit).
- **What it does:** The fixed block states facts only - collector, destination - and the product never decorates it with trust badges, compliance claims or safety wording.
- **Rules and edge cases:**
  - 1. No badge, seal or "secure form" wording is rendered by the platform on any form, because a trust mark we issue for free to every collector is a lie we tell every respondent.
  - 2. Owner text claiming platform endorsement ("verified by", "certified by") is refused at authoring with a stated reason, because the block's credibility dies the first time a scammer wears it.
  - 3. The block links the respondent's stated rights path - how to ask the collector about their answers, per the respondent lookup and withdrawal files (52's and 16's files) - because telling people their data goes somewhere without telling them the way back out is half the truth.
  - 4. A respondent who distrusts the notice has one honest exit: not submitting; the block never pressures, per the no-dark-patterns discipline, because consent under pressure is not consent.
  - 5. A test authors banned wording and asserts the refusal.
  - 6. A test asserts the rights-path link renders.
- **Data:** no new storage.
- **API and events:** the builder validation path.
- **UI:** the block and its rights link.
- **Repo placement:** the builder validation and the renderer (`new`), tests (`new`).
- **Dependencies:** PNO-001, PNO-002, FRS-006.
- **Acceptance:**
  - [ ] No platform trust marks.
  - [ ] Endorsement claims refused.
  - [ ] The rights path is linked.
- **Test plan:** a refusal test; a link test.
- **Sources:** our design.
- **Baseline:** `[ ]` no claim rules exist.
- **Arabic and RTL:** The refusal reasons are translated.
