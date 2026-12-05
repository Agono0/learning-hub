# Platform Spec Entries - GitHub Meta

Platform-specific entries for the platform-specific lane. Batch 166, file 3 of 3: the repository meta files - Dependabot, PR template, issue templates - and the scripts archive. Entries are descriptive records of what the repo contains, with checkable rules taken from the source itself.

---

## Entries

### PLAT-1818 Dependabot config contract

What it does: Dependabot configuration. Workflow actions are pinned to commit SHAs; Dependabot bumps the SHA and the trailing version comment together. Ecosystem github-actions, weekly schedule, commit prefix chore(ci), at most 5 open PRs.

Repo placement: `.github/dependabot.yml`.

Rules:

- github-actions ecosystem, weekly.
- SHA pinning preserved: the bump updates SHA plus version comment.
- Open-PR limit 5; commit prefix chore(ci).

Acceptance:

- [x] Weekly action pinning maintenance
- [x] Recorded limits and prefix

Baseline: Implemented. Dependabot config shipped.

Dependencies: the workflows DISC-1303 family (whose actions it pins).

Notes: SHA pinning plus Dependabot is the supply-chain stance: exact commits, kept current by automation.

### PLAT-1819 Pull request template contract

What it does: The PR template. Title format `<type>: <short summary>` with types feat|fix|docs|refactor|test|chore. Sections: "What changed and why" (short description and motivation; behavior changes explain before/after; link the closing issue), a "Type of change" checkbox list starting with bug fix.

Repo placement: `.github/pull_request_template.md`.

Rules:

- Conventional-type title prefix from the recorded set.
- Closes # linking expected.
- Behavior changes must explain before/after.

Acceptance:

- [x] Recorded title format and sections

Baseline: Implemented. PR template shipped.

Dependencies: commit convention used by spec batches (docs: prefix with [skip ci]).

Notes: My own spec commits follow the same type-prefix convention with [skip ci] to avoid burning CI on docs.

### PLAT-1820 Issue templates contract

What it does: Two issue templates. bug_report.md: name "Bug report", about "Report something that behaves differently from what is documented", title prefix [bug], label bug. feature_request.md: about "Suggest a learning system, plugin capability, AI provider or other improvement".

Repo placement: `.github/ISSUE_TEMPLATE/bug_report.md`, `.github/ISSUE_TEMPLATE/feature_request.md`.

Rules:

- Bug reports frame misbehavior as divergence from the documented spec.
- Feature requests cover learning systems, plugin capabilities, AI providers.

Acceptance:

- [x] Two templates with recorded framing

Baseline: Implemented. Issue templates shipped.

Dependencies: the product spec itself (bugs are defined against documented behavior).

Notes: "Behaves differently from what is documented" makes this spec the bug-report baseline.

### PLAT-1821 Scripts archive contract

What it does: Archived utility scripts - one-off data utilities and stress-testing scripts kept for historical provenance (adversarial-challenger1-anki.ts, extract-pdfs.mjs, import-math333.mjs, stress-m2-fsrs-game-analytics.ts). Not wired to any npm script; each file header carries its original usage instructions.

Repo placement: `scripts/archive/` with its README.md.

Rules:

- Archive residents are unwired: no npm script references them.
- Provenance, not maintenance: headers keep the original usage.

Acceptance:

- [x] Recorded archive purpose and membership rule

Baseline: Implemented. Scripts archive shipped.

Dependencies: DISC-1292 Check package scripts guard contract (which warns on unreferenced top-level scripts and points them here).

Notes: The drift guard is what keeps the archive honest: unreferenced one-offs move here instead of rotting in scripts/.

---

_Batch 166, file 3 of 3. Entries PLAT-1818 through PLAT-1821. Sources: .github heads (dependabot.yml, pull_request_template.md, ISSUE_TEMPLATE), scripts/archive/README.md, 2026-11-29._
