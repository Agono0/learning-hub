# Wonderspace — Chunk 05: Stats and Journal

> Assembly label: account gates limit the evidence and Journal is mostly undocumented. The Today chart is a dated vendor description. April Fools weekly reports are excluded. Broad reporting and integrity boilerplate is treated as shared design proposals, and sync and plan semantics stay unknown. Spec entries derived from this chunk are in `../08-ambient-focus/02-stats-and-journal.md`.

Docs-only research for the Learning Hub feature spec. Area: the Stats panel (analytics over
focus time) and the Journal panel (reflection entries), including the data-integrity features
that decide what those two surfaces are allowed to show.

Assembly notes for this chunk:

- Covers area E (Stats and Journal). Section ids E-01 … E-11.
- Cross-references, not restatements: chunk 01 owns the timer, the session record, the recovery
  safeguard and the edit-logged-time feature; chunk 04 owns tasks and the tag question. This
  chunk owns the reporting surfaces and states what they require from those models.
- No repository, branch, PR or implementation-status claim. Acceptance checks are proposed tests.

## Evidence conventions

| Tag                | Meaning                                                        |
| ------------------ | -------------------------------------------------------------- |
| `[OBS 2026-11-29]` | Observed live, logged-out Chrome, 29 Nov 2026.                 |
| `[DOC <date>]`     | Vendor-published, dated.                                       |
| `[3P <date>]`      | Third-party publication, attributed, used only to corroborate. |
| `[INF]`            | Inferred design idea or data-model hint. Proposal only.        |
| `[UNK]`            | Unknown or inaccessible; reason given.                         |

## Evidence ceiling, stated plainly

`[OBS 2026-11-29]` — Both panels are account-gated. Clicking `Stats` raises
`Create an account to access our Stats feature`; clicking `Journal` raises
`Create an account to access our Journal feature`. Neither panel renders while signed out.

Stats is nevertheless the best-documented _non-visible_ feature in the product, because the
vendor published a detailed description of one chart `[DOC 2025-01-27]`. Journal has almost
nothing: one plan line, one gate string, and one third-party sentence.

So this chunk splits cleanly: E-02 to E-06 are grounded in vendor statements and are worth
specifying; E-07 onwards is a brief.

---

# E-01. The plan boundary around reporting

`[DOC pricing, current]` — Free: `No Advance Analytics`. Unlimited: `Premium Analytics`, plus
`Cloud Sync Between Devices`. Pro's list does not mention analytics at all.

`[OBS 2026-11-29]` — The upsell dialog states `Advance Analytics` with the line "Unlock the full
capability of our stats and analytics to better understand your productivity habits".

`[DOC 2025-01-27]` — the Today chart was released "Free for All".

Read together, the product draws three tiers of reporting, not two:

1. **The Today chart** — free for everyone, per the release note.
2. **Advanced analytics** — the paid layer, unnamed in public copy beyond "Advance Analytics".
3. **Cloud sync** — Unlimited only, which is a prerequisite for cross-device reporting rather
   than a reporting feature itself.

The word "Advance" (rather than "Advanced") appears in both the pricing page and the upsell
dialog, so it is the vendor's own spelling, not a transcription slip.

**Acceptance checks (proposed tests)**

- [ ] The free tier's analytics are named explicitly in the product, so a person knows what they already have.
- [ ] The paid layer names the specific reports it unlocks, not "full capability".
- [ ] A paywalled report shows its shape (a preview, a locked chart with axes) rather than disappearing, so the value is legible.
- [ ] Cross-device sync is described as a prerequisite where it is one.
- [ ] Tier names and feature names are spelled consistently across pricing page, upsell and settings.

**Data-model hint (proposal)** `[INF]` — `AnalyticsEntitlement { userId, tier:'basic'|'advanced', cloudSync:boolean }`
and a per-report `ReportDef { id, label, requiredTier, description }` so the paywall is data, not branches.

---

# E-02. The Today chart

## E-02.1 The four components

`[DOC 2025-01-27]`, verbatim, the chart "includes":

- `Total Focus Time Today` — "See the total amount of time you dedicated to focused work today"
- `Break Time Today` — "Track how much time you've taken for breaks, helping you balance productivity and rest"
- `Day Start and End time` — "See what time you started your first session and what time you ended your last session"
- `Tag-Based Session Insights` — "Gain deeper insights into your day by viewing how much time was spent on sessions with each tag, allowing you to understand where your energy and attention are going"

That is a tight, defensible design: two durations, a span, and a breakdown. Four numbers and a
bar, and it answers "how did today go" without asking the person to configure anything.

**Testable detail**

- Focus time and break time are separate totals, not one net figure.
- The day span is defined by first session start and last session end, not by a fixed 00:00-24:00 window.
- The breakdown is by tag, which means tags exist on sessions and are optional (an untagged session must still be counted somewhere).

**Acceptance checks (proposed tests)**

- [ ] Focus total equals the sum of focus durations recorded today, and matches the session list for the same day.
- [ ] Break total equals the sum of break durations recorded today, and is shown as its own figure rather than subtracted from focus.
- [ ] Day start is the earliest session start today and day end is the latest session end today, both in local time.
- [ ] A day with one session shows a span of that session, not an empty state.
- [ ] A day with no sessions shows an explicit empty state, not zeros presented as data.
- [ ] Tag breakdown lists each tag with its duration, sorted by duration descending.
- [ ] Untagged time appears as its own bucket rather than being dropped or merged into the first tag.
- [ ] Percentages in the breakdown sum to 100 within rounding tolerance.

**Data-model hint (proposal)** `[INF]`

```
DailySummary { userId, dayKey, focusSeconds, breakSeconds, firstStartAt?, lastEndAt?,
               byTag:[{ tagId?, seconds }], computedAt }
```

`dayKey` computed in the person's timezone at write time, and recomputed if the timezone changes
for a past day only with an explicit rule. Storing `byTag` as a small array keeps the chart a
single read; deriving it live is also fine at this scale, but the spec should pick one and say
which.

## E-02.2 The span is the interesting part

`[INF]` "Day Start and End time" is unusual and worth keeping. Most trackers report totals; this
reports the _shape_ of the day — when work began and when it stopped. For a learner, a late end
time is a more actionable signal than a total.

**Acceptance checks (proposed tests)**

- [ ] The span renders as a time range, and the chart shows the focus and break blocks inside it.
- [ ] A session that crosses midnight is split at local midnight for the day it belongs to, with a stated rule for which day owns it.
- [ ] The span does not imply that the time between start and end was all work; gaps are visible.
- [ ] A day that starts before 04:00 local is not misfiled into the previous day by a naive UTC conversion.

## E-02.3 Free for all, and why that matters

`[DOC 2025-01-27]` — the chart shipped "Free for All" while the other two features in the same
release (recovery safeguard, archiving options) were premium.

`[INF]` That is a deliberate split: the _daily glance_ is free because it is the retention
surface, and the _data safety and history management_ are paid. A Learning Hub should decide the
same question explicitly — what is the free daily signal, and what is paid.

**Acceptance checks (proposed tests)**

- [ ] The free daily signal is identified as a product decision, with its rationale, before the paywall is drawn.
- [ ] The free signal is complete enough to be useful on its own, not a teaser with a hole in it.
- [ ] Nothing that protects a person's existing data is behind a paywall.

---

# E-03. Beyond today

`[UNK]` — Nothing published describes weekly, monthly, streak or trend reporting, despite
`Advance Analytics` / `Premium Analytics` being sold. The vendor's dated posts mention
"weekly reports" only in an April Fools post `[DOC 2025-04-01]`, which is a joke and must not be
read as a roadmap.

**What the product does expose publicly** `[OBS 2026-11-29]` — two bare numeric counters in the
utility bar (both `0` when signed out). `[DOC 2024-06-22]` refers to "purchasing a streak repair
item from the store with wonder coins", which implies a streak exists and can be broken and
repaired, and a currency exists that can be spent. `[INF]` the two counters are most plausibly
streak and coins.

**Acceptance checks (proposed tests)**

- [ ] Any period longer than a day has a stated definition of its window and its timezone.
- [ ] Streaks have a stated rule for what counts as a day, what breaks one, and whether a repair is allowed and how often.
- [ ] A repaired streak is marked as repaired in history, so the number is auditable.
- [ ] Aggregate reports reconcile with the daily summaries they are built from, exactly, with no rounding drift.

**Data-model hint (proposal)** `[INF]` — `Streak { userId, current, longest, lastActiveDayKey, repairsUsed, repairedDays[] }`
and `Wallet { userId, coins, ledger:[{ delta, reason, at }] }`. A coin balance without a ledger
is untestable.

---

# E-04. Tags: the dependency nobody specs

`[DOC 2025-01-27]` — "Tag-Based Session Insights" and "how much time was spent on sessions with
each tag". Tags are a prerequisite for the free chart's most interesting component.

`[UNK]` Where tags are set. Chunk 04 found no evidence of tags on tasks in public copy; the
phrase "sessions with each tag" suggests tags live on sessions (or on the task a session
references).

**Acceptance checks (proposed tests)**

- [ ] The spec says where a tag is set, and the answer is one place, not two.
- [ ] Tags are optional and an untagged session is a valid session.
- [ ] Tag names are per person, case-insensitive for grouping, and preserved in display case.
- [ ] Renaming a tag updates history rather than creating a second tag.
- [ ] Deleting a tag keeps the time and moves it to the untagged bucket, never deleting seconds.
- [ ] A tag filter in the session list (chunk 01 §3.7) and the tag breakdown use the same tag identity.

---

# E-05. What the reporting surfaces require from the timer

Four things documented in chunk 01 are, in fact, reporting requirements. Listed here so the
spec does not treat them as timer niceties:

| Requirement                                  | Why reporting needs it                                                         | Source                            |
| -------------------------------------------- | ------------------------------------------------------------------------------ | --------------------------------- |
| Sessions store planned and actual separately | The chart's totals must reflect what was logged, and an edit must be auditable | chunk 01 §3.4, `[DOC 2025-06-20]` |
| Breaks are recorded, not inferred            | `Break Time Today` is a stored total, not a subtraction                        | `[DOC 2025-01-27]`                |
| Interrupted sessions can be recovered        | A crash must not silently lose the day's total                                 | chunk 01 §3.8, `[DOC 2025-01-27]` |
| Archived sessions still count                | Archiving tidies the list, it does not erase history                           | chunk 01 §3.6, `[DOC 2025-01-27]` |

**Acceptance checks (proposed tests)**

- [ ] Editing a logged duration changes the day's total and leaves an audit trail.
- [ ] Archiving a session removes it from the list and does not change any total.
- [ ] A recovered session appears in the total for the day it actually happened, not the day it was recovered.
- [ ] Breaks count toward break time even when a break was extended or cut short.
- [ ] Deleting a session is the only action that reduces a past total, and it asks first.

---

# E-06. Journal: what is actually known

`[DOC pricing, current]` — `Unlimited Journal Entries` appears on the Unlimited tier only. Pro's
list does not include journal entries, and Free's does not mention them either. That implies a
journal exists, that entries are counted, and that the counting is a paid boundary `[INF]`.

`[OBS 2026-11-29]` — the `Journal` dock item exists and gates with
`Create an account to access our Journal feature`.

`[3P 2025-09-19]` — a comparison article describes Wonderspace as offering "the journal and task
tracking tools" and "work journaling", which corroborates that a journal exists and is
positioned as reflection on work.

`[UNK]` — Everything else: whether entries are tied to a day, a session, a task or nothing;
whether prompts exist; whether entries are free text, structured, or both; whether they are
searchable; whether mood or rating is captured; whether entries can be attached to a completed
session.

**What the name and placement imply** `[INF]` — Journal sits last in the dock, after Stats. In a
product whose loop is _plan (Todo) → work (Focus) → review (Stats) → reflect (Journal)_, the
position is the tell: journaling is the closing step of the day, not a note-taking tool.

**Acceptance checks (proposed tests)**

- [ ] The spec states whether a journal entry is per-day, per-session, or free-standing, and the UI never offers two of those at once.
- [ ] An entry created with no session or task is valid.
- [ ] The entry count boundary is stated in the product at the point it is reached.
- [ ] Entries are not deleted or hidden on downgrade; only new creation is limited.
- [ ] An entry is editable after saving, with its edit time recorded.
- [ ] Entries are private to the person by default, with no path that publishes them accidentally.

---

# E-07. A journal design that fits the product

`[INF]` Proposed, derived from the loop implied by the dock order and from the Today chart's
shape.

The natural journal entry for this product is one screen that opens at the end of a working day
and shows the day's numbers beside a free-text field:

- What the chart already knows: focus total, break total, span, tag breakdown.
- One prompt, optional, one line of context ("what got in the way today").
- One free-text body.
- Save closes it; nothing is required.

That design uses data the product already has, asks for thirty seconds, and gives the person
something they could not get from the chart alone: the reason behind the numbers.

**Acceptance checks (proposed tests)**

- [ ] An entry can be created in under 30 seconds with the keyboard alone.
- [ ] The day's numbers shown in the journal match the Today chart for the same day, exactly.
- [ ] An entry can be saved empty of text if the person only wants the day marked.
- [ ] The prompt is dismissible and never blocks saving.
- [ ] Entries are listed by day, newest first, with a one-line preview.
- [ ] A day with no entry is not shown as a gap or a failure.

**Data-model hint (proposal)** `[INF]`

```
JournalEntry { id, userId, dayKey, sessionId?, taskId?, promptId?, title?, body,
               mood?, createdAt, updatedAt }
```

`dayKey` rather than a timestamp, because the entry belongs to a day, not an instant. If entries
are also per-session, `sessionId` is nullable and the spec must say whether a day can hold many.

---

# E-08. Data model (proposal, area E)

```
DailySummary     { userId, dayKey, focusSeconds, breakSeconds, firstStartAt?, lastEndAt?, byTag[], computedAt }
ReportDef        { id, label, requiredTier, description, window }
AnalyticsEntitlement { userId, tier, cloudSync }
Streak           { userId, current, longest, lastActiveDayKey, repairsUsed }
Wallet           { userId, coins, ledger[] }
Tag              { id, userId, name, displayName }
JournalEntry     { id, userId, dayKey, sessionId?, taskId?, body, mood?, createdAt, updatedAt }
```

Invariants:

- Totals are derived from session records, never maintained by incrementing a counter that can drift (E-02.1).
- Break time is its own series, never computed as span minus focus (E-05).
- `dayKey` is computed in the person's timezone at write time (E-02.1, E-06).
- Journal entries survive downgrade; the limit applies to creation (E-06).
- Every paid report is a `ReportDef` row with a tier, not a conditional in a template (E-01).

---

# E-09. Consolidated proposed test matrix (area E)

**Today chart**

- [ ] Focus and break totals match the underlying sessions for the day.
- [ ] Span matches first start and last end, and gaps inside the span are visible.
- [ ] Tag breakdown includes an untagged bucket and sums to the focus total.
- [ ] Empty day renders an empty state, not zeros.
- [ ] Midnight-crossing sessions are attributed by a stated rule.

**Longer periods**

- [ ] Weekly and monthly totals equal the sum of their daily summaries.
- [ ] Period boundaries follow local time.
- [ ] A timezone change does not rewrite history silently.

**Streaks and currency**

- [ ] A streak breaks by a stated rule and a repair is recorded.
- [ ] A coin balance reconciles with its ledger.

**Paywall**

- [ ] The free daily signal is complete and useful on its own.
- [ ] Paid reports show their shape when locked.
- [ ] Data-protecting features are never paywalled.

**Journal**

- [ ] Entry creation in under 30 seconds, keyboard only.
- [ ] Numbers in the entry match the chart.
- [ ] Entries survive downgrade and remain editable.
- [ ] Entries are private by default.

---

# E-10. Unknowns (this chunk)

| Item                                                  | Why unknown                                      | What would settle it              |
| ----------------------------------------------------- | ------------------------------------------------ | --------------------------------- |
| What `Advance Analytics` actually contains            | No public description beyond the phrase          | A premium session, or vendor docs |
| Whether weekly/monthly views exist                    | Nothing published                                | A signed-in session               |
| Streak definition and repair mechanics                | One sentence in a 2024 bug post                  | Signed-in observation             |
| Whether the two utility counters are streak and coins | No labels                                        | Signed-in observation             |
| Where tags are set                                    | Only "sessions with each tag" is published       | Signed-in observation             |
| Journal structure, prompts, per-day vs per-session    | Nothing published                                | Signed-in observation             |
| Whether journal entries attach to sessions            | Nothing published                                | Signed-in observation             |
| Free-tier journal entry limit                         | Only "Unlimited Journal Entries" on the top tier | Signed-in observation             |

Every unknown here is a gate, not a refusal. Stats is the area where one signed-in hour would
convert the most guesswork into fact.

---

# E-11. Source ledger

Observed live, 29 Nov 2026, logged-out Chrome at 1280x720:

- https://www.wonderspace.app/track — `Stats` and `Journal` dock items, both gate toasts, the two unlabelled utility counters, the `Advance Analytics` upsell bullet
- https://www.wonderspace.app/pricing — `No Advance Analytics`, `Premium Analytics`, `Cloud Sync Between Devices`, `Unlimited Journal Entries`
- https://www.wonderspace.app/stats — returns `WonderSpace - Invalid Link`
- https://www.wonderspace.app/journal — returns `WonderSpace - Invalid Link`

Vendor-dated posts used in this chunk:

- https://wonderspace.beehiiv.com/p/feature-update-new-stats-chart-focus-safeguard-and-archiving-options-v3-1-1 — 27 Jan 2025 — the Today chart's four components, free for all; recovery safeguard and archiving as premium
- https://wonderspace.beehiiv.com/p/v2529 — 22 Jun 2024 — streak repair, wonder coins store
- https://wonderspace.beehiiv.com/p/focus-poop — 1 Apr 2025 — April Fools; "weekly reports" appears only here and is not a roadmap claim

Third-party corroboration:

- https://clickup.com/blog/aesthetic-pomodoro-timers/ — 19 Sep 2025 — describes Wonderspace as offering "journal and task tracking tools" and "work journaling"

End of chunk 05.
