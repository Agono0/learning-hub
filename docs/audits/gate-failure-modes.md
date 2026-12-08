# Gate failure modes

Written by the queue lane, 2026-12-07.

These are observations from one evening on this repo, not principles. Each entry is a way a gate
failed to be a gate, with the instance that taught it and the rule that follows. They are collected
here so the next lane that suspects a gate can check whether the shape is already known before
writing an issue.

A list like this ages: an entry that stops being true should be struck out with the date, not
silently deleted.

---

## 1. A gate that cannot start looks like coverage

Three i18n gates were dark because lanes ran `node scripts/<gate>.mjs` while the npm scripts run the
same file under `tsx`. The gate did not fail; it did not run, and a lane that saw no output read that
as no findings.

**Rule:** a gate that could not start says so in the same shape as a failure. Silence is not a pass.

#6450

## 2. A gate that prints a failure-shaped block and exits 0 is not a gate

`check-perf-budget` printed `route prefetch: 29 link(s) let the default decide` - a sentence that
reads like a finding - and exited 0. Nothing consumed it, so nothing failed.

**Rule:** if the output reads like a finding, the exit code has to agree, or the line has to say it is
a note.

#6508

## 3. A baseline set from the post-fix count can only ever see future adoptions

#6293 landed a load-failure gate whose baseline was set from the state it had just fixed. Its first
act on main was to be red, and it can never see the adoption that prompted it.

**Rule:** a ratchet's baseline is set from before the fix, or the entry says why it will never shrink.

#6293

## 4. An AND where the intent is an OR is a blind spot proportional to the thing measured

`check:route-bytes` refuses only when a route grows past 2% **and** past 8KB. On a 5.7MB route that
lets roughly 114KB of growth through with no row.

**Rule:** when a threshold is written as a conjunction, ask what the smaller operand is worth in
absolute terms on the largest thing measured.

#6494

## 5. A gate that reports a count but not the members forces the next person to re-derive it

`check:perf` reported 259 against a ceiling of 258 and could not say which of three routes had
joined the set.

**Rule:** a count is actionable only with the members, or with the delta against the previous run.

#6508

## 6. A condition that cannot be met by construction

"The branch deletes a line the base added after the merge-base" is unsatisfiable: a line the base
added after the merge-base was never in the branch, so the branch cannot remove it. The same shape
sits inside branch mode's line-level check, which is why the whole-file case is the only one it has
ever caught.

**Rule:** before trusting a negative result from a comparison, check that the comparison has a
satisfying case at all. A check that can only ever return zero is not evidence of zero.

#6504

## 7. A red list is a photograph, not a property

Of 22 gates recorded red at `84c1cab32`, nine went green without anyone fixing them, three got worse,
and one moved to a different file. The list described the gates that happened to be red when it was
taken.

**Rule:** a red list is re-measured, never inherited. Say which tree it was taken on.

`84c1cab32`

## 8. A green is a statement about the gate you ran, not about the tree

A 12/12 typecheck could not see `check:parses` go red, and `check:parses` could not see `../../grades`
fail to resolve. Parse-clean is not resolve-clean, and typecheck-clean is not parse-clean.

**Rule:** name the gate with the green. "Green" alone is a claim about an unnamed instrument.

## 9. A check nothing runs has no failure mode at all

Four generators and two test files exist, are correct, and are named by no script the runner runs.
Their only failure mode is that nobody runs them.

**Rule:** a check is routed or it is documentation.

#6509

## 10. A gate ignoring something you believe is a violation is not evidence of a defect

Four suspects, four gates working as designed, one real defect in five. The gates were right about
their own rule sets and the reader was wrong about what they covered.

**Rule:** read the gate's rule set before filing the defect. "It did not catch X" usually means "X is
not in its set".

## 11. A measurement names the tree it was taken on, or it is a claim

Two lanes disagreed about whether a subset was stale because one number was measured on a working
tree and read as the base's.

**Rule:** every number carries its commit. A number without a tree is an opinion with a decimal
point.

## 12. A gate's failure mode and its success mode must not read the same

`check-land-ready` called a genuine stale-manifest finding "the crash" for two rounds, because both
arrived as a first line of output with no verdict attached.

**Rule:** a crash and a finding are different sentences. A gate that dies says it died.

## 13. A hand-derived list of findings undercounts against a gate that reports sites

The aria-label batch was built as "20 names, one site per file". Fixing one site in a file exposed a
second: `PlatformCapabilitiesPanel` line 294 behind line 280, then `MaxFocusAllowlistEditor:191`,
`MaxFocusReportCard:130`, `PlatformCapabilitiesPanel:317`, `PretestingLab:274`. The gate said 22 and
the list said 20.

**Rule:** the gate's number is the count; a list derived from it by hand is a sample. Same shape as the
mount baseline's eight stale entries and `check:dupbind` moving to a different file once its old
offender was cleaned.

## 14. A shallow clone's boundary commit reads as a root commit that touched every file

An attribution pass blamed one commit, `a21e67f5db`, for 18,635 files and all three gates under
investigation. It was the clone's boundary commit, with the whole tree counted as insertions - an
artefact of the clone, not a landing. `git fetch --deepen=200` costs three seconds and the same
attribution re-ran clean against real history.

**Rule:** before attributing anything with `git log -- path` on a shallow clone, deepen it. A boundary
commit looks exactly like the most catastrophic landing of the evening, and it is the cheapest false
answer in the file.
