# Guided exam preparation

`/exam-prep` opens with a four-step guide: Exam, Materials, Pace, Preview. Advanced retains the existing read-only model controls. Switching modes resets local inputs; wizard drafts are not persisted.

## What is and is not saved

- Choosing an existing deadline reuses its exam ID. A new title/date is initially only a preview. The optional course link does not select decks.
- Materials are an explicit deck selection, limited to 200 decks. An empty selection is rejected, never interpreted as the entire collection.
- Preview uses the existing `/api/exam-prep` pipeline. The model's baseline, scenario, assumptions, confidence, new-card exclusion, capacity and truncation messages remain visible. Core math is unchanged.
- Day links use the canonical `/review?cardIds=...` entry. They preserve card order, including future-due cards. The learner answers each card. Opening a link does not complete a review.
- **Save exam deadline** explicitly inserts a new deadline through `/api/curriculum/exam`. A course-linked deadline can influence later weekly planner builds. The returned ID is reused during the current wizard session. If the response is lost, the UI stops blind insert retries and tells the learner to check saved exams first.
- **Review weekly template change** shows a second confirmation. **Replace weekly template** writes through the existing `/api/study-plan` endpoint. It replaces the one saved weekly template and covers **all active courses**, not just the selected decks or exam. It uses saved deadlines and current course progress. A new unsaved preview date does not influence that template.
- Weekly minutes are a separate learner-entered budget, 30 to 3000. There is no invented conversion from reviews/day to minutes. The template supports one optional rest day, independent of the card scenario's multiple rest days.

No wizard write changes the core scheduler, card due dates, grades, mastery or course completion. There is no new table, migration, persistence API or schema. No automatic planner save occurs when viewing a preview. Subsequent genuine reviews update history through the existing review service.

## Date and model limits

The existing model interprets study days and rest weekdays in UTC, and a date through the end of that UTC day. It supports at most 366 days of horizon. The guide requires at least one study day, 1 to 100 reviews/day and target recall of 50% to 99%. The API remains the authority for expired or unsupported deadlines. Estimates are not exam scores or guarantees.

## Checks

`tests/exam-prep-guided-flow.test.ts` checks explicit scope, invalid/empty selection, valid calendar dates, no silent numeric clamping, saved-exam precedence, canonical review links and independent weekly template budgets. Existing API tests continue checking the read-only core pipeline.

`tests/ui/exam-prep-guided.spec.ts` drives the real UI over **mocked API fixtures**, including explicit replacement/cancel, exact card links, saved deadline reuse, uncertain save handling and narrow light/dark screenshots. These are not live database or live FSRS end-to-end claims. `tests/ui/exam-prep.spec.ts` enters Advanced before running the original detailed scenario assertions. Actual run status and browser limitations are reported in the PR rather than implied by the presence of these specs.
