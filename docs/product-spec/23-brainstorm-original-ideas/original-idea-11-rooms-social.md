> ORIGINAL IDEAS (proposals, separate count). Revision that replaces the earlier copy, API sketches added only, no new ideas, no duplicate credit. Compare with leagues, arena, channels.

# Original idea lane, chunk 11: rooms, shared sessions and social mechanics

- Lane: original ideas (brainstorming), separate from sourced product research.
- Status: reviewable proposals only. Not sourced product behavior, not a verified implementation, not authority to build.
- Overlap note: the peer's side owns leagues, arena and shared channels. These entries are proposals only and should be deduplicated against that work before any of them is considered.
- Every entry is labeled **original idea**.
- Claims are cited with a full URL or marked UNCERTAIN.
- Register baseline: MSA is the neutral default for content and grading. Dialect is a per-learner setting, never a built-in default, and dialect claims are UNCERTAIN unless sourced.
- Raw file length is reported with `wc -l` at delivery and is not a feature count.

---

## OI-R1 (original idea) A halaqa session mode with roles and a shared board

**Problem.** Group study in Arabic-speaking settings often has a leader who recites or prompts and participants who follow, correct, and repeat. A generic video call or a shared document does not support that shape: there is no turn order, no shared text at readable size, no way for the leader to see who is struggling without interrupting, and no record of what was covered.

**Proposed behavior.**

- A room has roles: leader, reciter, participant, observer. The leader controls the turn queue and can hand the floor to a participant.
- A shared board shows the current passage at large size, with optional tashkeel density per participant, so each person reads at their own level while the text stays synchronized.
- The leader sees a private panel with each participant's recent accuracy on the passage being studied, without exposing it to the room.
- A session produces a coverage record: which passages were read, who recited, and what was marked for review. Participants get a follow-up set built from the session.
- Recording is off by default and, when on, requires an explicit per-session consent from every participant, with a visible indicator.

**Data.**

- `room(id, owner, settings_json, created_at)`.
- `room_role(room_id, user_id, role, granted_by)`.
- `session_coverage(session_id, passage_ids[], recitations[], follow_up_set_id)`.
- `consent_record(session_id, user_id, recording_allowed, ts)`.

**UI.**

- A board with synchronized passage and per-user display settings.
- A leader panel with a turn queue and a quiet accuracy strip.

**API.**

- `POST /rooms/{id}/turns` to advance the queue; `GET /rooms/{id}/board` for the synchronized passage.
- `POST /sessions/{id}/follow-up` to generate the review set.

**Risks and unresolved choices.**

- A leader seeing participants' accuracy can change group dynamics, and in some settings it is unwelcome. It must be off by default and announced when enabled.
- Synchronized text plus per-user vocalization density is a hard real-time problem: the same passage must render differently per client without desynchronizing the turn logic.
- Recording consent is a legal requirement in some jurisdictions, not only a courtesy. The app needs a policy, not only a checkbox.
- Rooms need moderation. This file does not define reporting, muting, or removal.

**Grounding.**

- Per-participant vocalization density depends on the mark overlay model in chunk 1, where marks are a separate layer: https://www.unicode.org/reports/tr15/

---

## OI-R2 (original idea) A collective tashkeel round scored on the marks that matter

**Problem.** Group activities in language learning usually reward speed or exact answers, which in Arabic rewards whoever types marks fastest rather than whoever reads correctly. A competitive round that scores every mark equally also punishes learners for optional marks that change nothing.

**Proposed behavior.**

- The room shows one bare sentence. Everyone adds marks privately within a time window, then all answers are revealed together.
- Scoring counts only the marks that change the reading (the minimal-pair logic from chunk 2), and separately reports mark completeness as a secondary line, not a score.
- The reveal shows a heat map over the sentence: which letters the room agreed on, and which split. The splits are the teaching moment, and the leader can open one.
- A learner can mark "I disagree with the reference" on a split, and the leader adjudicates with a note that is stored with the sentence.
- Rounds are short (under two minutes) and can be replayed with a new sentence.

**Data.**

- `round(id, room_id, sentence_id, window_seconds, started_at)`.
- `round_answer(round_id, user_id, marks_json, submitted_at)`.
- `split_adjudication(sentence_id, letter_pos, ruling, note, leader_id)`.

**UI.**

- A marking surface per participant, then a shared heat map.
- A leader view listing splits by letter position.

**API.**

- `POST /rooms/{id}/rounds` to open a round, `POST /rounds/{id}/answers` to submit marks.
- `GET /rounds/{id}/heatmap` returning per-letter agreement and split lists.

**Risks and unresolved choices.**

- Public comparison can embarrass weaker learners. Participation should be anonymous by default, with names shown only if the room opts in.
- Adjudications create a growing corpus of rulings that must be consistent. Unresolved: store them per sentence and show prior rulings when a new split appears.
- Time pressure may teach sloppy marking. The window should be generous, and the score should not be time-weighted.

**Grounding.**

- Minimal pairs as the scoring basis, from the ambiguity-aware grading design in chunk 2: https://www.unicode.org/reports/tr15/

---

## OI-R3 (original idea) Dialect-tagged questions with an MSA gloss on the same thread

**Problem.** Learners ask questions in the language they think in, which is often a dialect, while the material is in MSA. A forum that accepts only MSA gets fewer questions; one that accepts only dialect cannot be searched against the curriculum. Answers then fragment across registers, and the same question is asked repeatedly.

**Proposed behavior.**

- A question carries a register tag (MSA, a named dialect, or mixed) and can include an MSA gloss field written by the asker or added by an answerer.
- Search matches across the question, the gloss, and the answers, and labels each result by register, so a dialect question is findable from an MSA query.
- Answers can be given in either register, and a dialect answer with an MSA gloss is marked as such, so a reader knows what they are getting.
- A "same question in MSA" link lets a moderator merge duplicates without deleting either.
- Register tags are visible but small, so they inform without gating.

**Data.**

- `question(id, room_id, register, body, msa_gloss, tags[], created_at)`.
- `answer(question_id, register, body, msa_gloss, accepted)`.
- `merge_link(question_id, canonical_question_id)`.

**UI.**

- A compose form with a register selector and an optional gloss field.
- Search results with a register chip and a gloss preview.

**API.**

- `GET /questions?register=&q=` searching bodies and glosses together.
- `POST /questions/{id}/answers` and `POST /questions/{id}/merge` for duplicate links.

**Risks and unresolved choices.**

- Dialect tagging by users is inconsistent. A suggested tag from a model may help, but a wrong tag is worse than none. Unresolved: ask once at compose, allow correction, never auto-tag silently.
- MSA glosses are extra work. Without an incentive, few will write them, and search across registers will stay weak.
- Register labels can become a status signal, with dialect questions treated as lesser. Moderation policy matters more than the tag itself.

**Grounding.**

- Case endings and other MSA features do not survive in spoken dialects, one concrete marker of the register gap: https://en.wikipedia.org/wiki/I%27rab

---

## OI-R4 (original idea) Explain-your-answer review that credits the explanation

**Problem.** Peer review in study groups usually means checking answers, which rewards confidence and copying. The valuable act is explaining why an answer is right or wrong, and almost nothing in a typical app rewards it. Meanwhile a learner who gets a card wrong is the person best placed to say what confused them.

**Proposed behavior.**

- When a learner misses a card in a room session, the app offers a one-line prompt: "what did you think it meant?" The answer goes to a peer or the leader, not to a public feed.
- The responder can confirm the confusion, correct it, or escalate to the leader. Confirmed confusions become card suggestions (see chunk 8), not chat messages that scroll away.
- Contribution is measured by confirmed explanations, not by volume or by answer accuracy, so a patient explainer is recognized without encouraging noise.
- Explanations are attached to the card revision, so a later fix can show that the confusion was already reported.

**Data.**

- `explanation(attempt_id, author, body, status: 'pending'|'confirmed'|'escalated', ts)`.
- `contribution_stat(user_id, confirmed_count, helpful_votes)`.

**UI.**

- A one-field prompt after a miss, with "skip" always available.
- A leader queue of escalations with the card and the explanation side by side.

**API.**

- `POST /attempts/{id}/explanation` and `POST /explanations/{id}/confirm`.
- `GET /rooms/{id}/escalations` for the leader queue.

**Risks and unresolved choices.**

- Writing an explanation after every miss is a burden and will slow sessions. It should be optional and offered sparingly, perhaps only for repeated misses.
- Confirmation requires someone to confirm. In a small room the leader becomes a bottleneck.
- Contribution stats invite gaming. Confirmed-by-another is better than self-reported, but collusion is possible.
- Explanations contain personal text. Retention and visibility need rules.

**Grounding.**

- None needed for the mechanic. The card evidence comes from the app's own attempts.

---

## OI-R5 (original idea) Shared-content safety: sanitize, flag, and keep the author's intent visible

**Problem.** A shared deck or room message can carry invisible direction controls, presentation-form letters, or mixed-script lookalikes that make text read differently from what the author wrote. In a study context that is not only a security issue: a card that renders one way for the author and another way for the learner teaches the wrong thing.

**Proposed behavior.**

- Content entering a shared space passes the sanitizer from chunk 1, and the author sees exactly what was removed before publishing.
- Cards with bidi controls or confusable spans are held for review, with the flagged span highlighted and the reason stated in plain language.
- A reader can toggle "show invisible characters" on any shared card, so a suspicious render can be inspected without special tools.
- Reports of a spoofed card go to a moderator queue with the original bytes preserved for review, not re-typed.
- The publishing flow records the author, the revision, and the sanitizer version, so a later dispute has evidence.

**Data.**

- `shared_content_scan(content_id, findings[], sanitizer_version, action)`.
- `moderation_item(content_id, reason, reporter, status, evidence_ref)`.

**UI.**

- A pre-publish review screen with the removed items listed and a preview of both versions.
- A reader toggle for invisible characters.

**API.**

- `POST /shared/scan` returning findings and removed items without publishing.
- `GET /moderation/queue` and `POST /moderation/{id}/decision` with the evidence reference.

**Risks and unresolved choices.**

- Over-blocking is a real cost: legitimate cards with a Latin title inside Arabic will trip the controls rule. The threshold must be tuned, and an author appeal path is needed.
- Moderation is a commitment. Without staffing, a queue becomes a graveyard. Unresolved: start with author-only publishing and add moderation when rooms open.
- Preserving original bytes conflicts with privacy deletion requests. The retention policy must resolve that explicitly.

**Grounding.**

- Bidi controls and their scope, with a pointer to bidi security guidance: https://www.unicode.org/reports/tr9/
- Unicode security considerations, including spoofing: https://www.unicode.org/reports/tr36/
