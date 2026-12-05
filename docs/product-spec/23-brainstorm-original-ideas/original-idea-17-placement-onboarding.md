> ORIGINAL IDEAS (proposals, separate count).

# Original idea lane, chunk 17: placement and first-run setup

- Lane: original ideas (brainstorming), separate from sourced product research.
- Status: reviewable proposals only. Not sourced product behavior, not a verified implementation, not authority to build.
- Every entry is labeled **original idea**.
- Claims are cited with a full URL or marked UNCERTAIN.
- Raw file length is reported with `wc -l` at delivery and is not a feature count.

---

## OI-N1 (original idea) Place script, vocabulary and grammar separately

**Problem.** A single placement score says "intermediate" and then the app serves vocabulary the learner already knows and script drills they do not need, or the reverse. Arabic learners arrive with very uneven profiles: someone who reads the Quran fluently may have little modern vocabulary, someone who speaks a dialect may read slowly, someone who studied MSA at school may have forgotten the script's finer points. One number hides all of it.

**Proposed behavior.**

- Placement runs three short adaptive sections: script and reading fluency (letter recognition, joining, mark reading), vocabulary breadth, and grammar and structure.
- Each section produces its own estimate with a range, and the app shows a three-part profile rather than a level name.
- Items are drawn adaptively, selecting near the current estimate and stopping when the range is narrow enough, which keeps the test short.
- The profile sets initial deck composition: which script drills to skip, which vocabulary band to start at, which grammar units to place.
- The learner can override any part, and the override is recorded so later data can correct the estimate.

**Data.**

- `placement_session(id, learner_id, started_at, sections[])`.
- `section_estimate(session_id, section, estimate, range, item_count)`.
- `placement_override(learner_id, section, value, ts)`.

**UI.**

- Three short sections with a visible progress count and an escape hatch after each.
- A result screen with three bars and ranges, plus one line per bar on what it changes.

**API.**

- `POST /placement/sessions` and `POST /placement/sessions/{id}/answers`.
- `GET /placement/sessions/{id}/profile`.

**Risks and unresolved choices.**

- Adaptive placement needs calibrated items, which a new app does not have. Early versions will be adaptive in name only; the app should say the estimate is rough.
- Script fluency is not one skill. Letter recognition, joining knowledge and mark reading can diverge, and a single script score may mislead.
- A placement test is a first impression. If it is long or feels like an exam, learners quit before they see value.

**Grounding.**

- Adaptive item selection and ability estimation: https://en.wikipedia.org/wiki/Computerized_adaptive_testing
- Letter joining as a distinct property, which a script section should test separately from vocabulary: https://www.unicode.org/Public/UCD/latest/ucd/ArabicShaping.txt

---

## OI-N2 (original idea) A first-run environment check that fixes what it finds

**Problem.** Arabic input and rendering fail on real devices in ways that look like app bugs. The learner has an English keyboard active, so their answer types Latin letters. The chosen font renders marks badly. A screen reader is on and the card reads marks as separate characters. Each of these is fixable in one step, but only if the app notices before the learner concludes it is broken.

**Proposed behavior.**

- On first run, a three-step check: type a short Arabic word (detects an input method that produces no Arabic), view a vocalized sample (detects mark clipping or a broken font), and confirm the interface direction feels right.
- Each failed check leads to a specific fix screen: how to add an Arabic keyboard on this platform, which font to switch to, where the reading settings are.
- The check is skippable and re-runnable from settings, and the results feed the capability probe in chunk 7.
- A learner who types Latin letters into an Arabic answer gets a one-time inline hint, not a red error.
- Nothing about the check is stored remotely unless the learner opts in to diagnostics.

**Data.**

- `setup_check(user_id, device_id, input_ok, render_ok, direction_ok, completed_at)`.
- `setup_fix_shown(user_id, fix_id, ts, dismissed)`.

**UI.**

- Three cards, each with a single action and a skip.
- A settings entry to re-run the check after changing devices or fonts.

**API.**

- `POST /setup/check` with the three results and `GET /setup/fixes?platform=`.

**Risks and unresolved choices.**

- Keyboard setup instructions differ per platform and change with OS versions. A stale instruction is worse than a link to the OS settings.
- The render check can pass while a specific deck still breaks, because the deck's own fonts or CSS may differ.
- Learners skip setup, then hit the problem later. The inline hints are the real safety net; setup is the fast path.

**Grounding.**

- Mark-to-base attachment, which determines whether a chosen font can render vocalized text: https://learn.microsoft.com/en-us/typography/opentype/spec/gpos
- Tauri's per-platform WebView differences, which the check must account for: https://v2.tauri.app/reference/webview-versions/

---

## OI-N3 (original idea) Seed the daily load from measured throughput, then recalibrate

**Problem.** New learners pick a daily new-item count from a menu of round numbers. The number is almost always wrong: too high in week one when everything is novel, too low later. The result is a backlog in the first fortnight, which is exactly when habits form.

**Proposed behavior.**

- The first week uses a deliberately small new-item count, and the app measures actual throughput: items completed per minute, per session, and the drop-off point.
- After the first week, the app proposes a daily load derived from that measurement, with the reasoning shown in one line ("you complete about 18 items in 12 minutes").
- The load adjusts on a slow cadence, not daily, and never upward by more than a set step, so a good day does not create tomorrow's backlog.
- If the learner misses several days, the load steps down automatically and says so, rather than presenting a wall of due items.
- The learner can always set a fixed number and opt out of calibration.

**Data.**

- `throughput_profile(learner_id, items_per_minute, session_median_minutes, dropoff_point, samples)`.
- `load_plan(learner_id, date, new_items, source: 'seed'|'calibrated'|'manual')`.

**UI.**

- A one-line explanation of the proposed load with an accept or adjust control.
- A two-week chart of planned versus completed items.

**API.**

- `GET /load/plan?date=` returning the proposed new-item count and its source.
- `POST /load/plan/accept` and `POST /load/plan/override`.

**Risks and unresolved choices.**

- Throughput measured in week one is not stable throughput. The app should recalibrate and say the first estimate was provisional.
- Automatic step-downs can feel like the app giving up on the learner. The wording matters more than the algorithm.
- Item difficulty affects items per minute, so a load derived from easy content will be too high for hard content. The estimate should be per deck type.

**Grounding.**

- None needed for the mechanic. The relationship between load and retention is a product hypothesis (UNCERTAIN).

---

## OI-N4 (original idea) Ask what the learner wants to read or hear, and let that shape the deck

**Problem.** Most onboarding asks for a level, not a purpose. A learner who wants to read news, one who wants to follow lectures, and one who wants to read classical texts need different vocabulary, different registers and different text types. Without that, the first month is generic content, which is the least motivating content.

**Proposed behavior.**

- Onboarding asks for two or three concrete goals from a short list, each tied to a content type: news, conversation, academic, religious text, literature, work email.
- Each goal maps to a starter pack with a stated register and text type, and the app shows what the pack covers and what it does not.
- The goal also sets default session shapes: reading sessions for news goals, listening for lecture goals, and so on.
- Goals are editable and can be multiple, with a primary goal that decides the default.
- The app reports progress against the goal in the goal's own terms (articles read, minutes listened), not only in cards reviewed.

**Data.**

- `learner_goal(learner_id, goal_id, priority, started_at)`.
- `starter_pack(pack_id, goal_id, register, text_types[], item_count, license_notes[])`.

**UI.**

- A goal picker with three options visible and the rest behind "more".
- A goal card on the home screen with progress in the goal's terms.

**API.**

- `GET /goals` and `PUT /users/{id}/goals` with priority order.
- `GET /goals/{id}/progress` returning goal-terms progress, not card counts.

**Risks and unresolved choices.**

- Goals need content, and content needs licensing. A starter pack that cannot ship is an empty promise.
- Goal terms can conflict (a news goal but only vocabulary drills available). The app should not claim coverage it does not have.
- Multiple goals split effort. The primary goal must actually govern defaults, or the setting is decoration.

**Grounding.**

- None needed for the mechanic. Which registers and text types suit which goals is a curriculum judgment (UNCERTAIN).

---

## OI-N5 (original idea) Re-onboarding that keeps history and re-places only what changed

**Problem.** A learner returns after six months. The app either pretends nothing changed, serving a huge backlog of overdue reviews, or starts over and deletes progress. Both are wrong. What is needed is a short re-placement that finds what decayed and what survived, and a plan that does not punish the absence.

**Proposed behavior.**

- On return after a long gap, the app runs a short re-check sampled across the learner's own items, weighted toward the ones that were fragile before the break.
- Items that survive are restored with adjusted intervals; items that fail go into a refresh queue at a modest size.
- The overdue backlog is not shown as due. It is compressed into the refresh queue with a stated plan ("about 40 items over the next week").
- The app states plainly what it assumed and offers a "start fresh" option that archives rather than deletes.
- History is preserved, and a gap marker appears on progress charts so the dip is explained.

**Data.**

- `return_event(learner_id, gap_days, recheck_session_id, plan_id)`.
- `refresh_queue(learner_id, item_ids[], daily_cap, started_at)`.
- `gap_marker(learner_id, start, end)`.

**UI.**

- A short re-check with a visible item count.
- A plan card with the daily refresh size and an end date.

**API.**

- `POST /return/recheck` and `GET /return/plan`.

**Risks and unresolved choices.**

- Sampling from the learner's own items assumes those items still exist and are representative. A learner who studied one narrow deck will get a narrow re-check.
- Compression can hide how much was lost, which is kind but can mislead. The plan should state the total.
- "Start fresh" must be reversible, or returning learners will not trust it.

**Grounding.**

- None needed for the mechanic. Decay after a long gap is expected but its exact shape is not modeled here (UNCERTAIN).
