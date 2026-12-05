# 14.118 One response per respondent

Header: repo read at branch head `a0a5f2a0` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the form that accepts each respondent once: what identifies the respondent, what a second attempt sees, and how strong the promise honestly is. Publishing rules are `03-form-publishing-and-responses.md` (FRS-008); the respondent-metadata stance is `110-what-a-response-records-about-its-respondent.md` (RRM); the sign-in gate for respondents is `03-form-publishing-and-responses.md`'s access family.

Read in the tree before writing:

- RRM's stance sets the constraint: we store no IP, fingerprint or user agent, so "one per device" tricks are off the table by design.

### ORP-001 The owner can limit a form to one response per identified respondent

- **Parent / sub-features:** FRS-008's family.
- **What it does:** On a form with the limit on, a respondent must identify - an account sign-in or a verified email - and the form accepts one response per that identity.
- **Rules and edge cases:**
  - 1. Identity is the honest floor: with an account, one response per account; with email verification (a link or code sent to the address), one per verified address, and the setting's label says which strength the owner is getting, in words.
  - 2. A second attempt on the same identity lands on a stated page - "you have already answered this form" - with no copy of their old answers, because echoing answers at that door would hand them to anyone holding the identity (RSP-001's rule 3 discipline).
  - 3. The owner sees the count of refused second attempts as one number, never a list of who tried, because the refusal log is operational, not surveillance (RRM).
  - 4. The limit composes with closing rules: a closed form's message wins over the already-answered message when both apply, because the form's state is the more general fact.
  - 5. Turning the limit off never deletes existing responses; turning it on with existing responses counts them, so a respondent who already answered is held to it from then on.
  - 6. The limit is a form property, so it syncs to every surface (embed included) and is enforced by the server, never the page (FRS-008's discipline).
  - 7. A test covers account identity, email identity, the second-attempt page and the compose-with-closed order.
- **Data:** `forms` gains `oneResponsePer` (`off`, `account`, `email`) in a new migration `0106_one_response_per`; a `responseIdentities` table (formId, identityHash, responseId) keyed by a hash of the normalized identity, never the address itself (RRM's stance).
- **API and events:** the submit path checks the table before accepting; event `response.refused.duplicate`.
- **UI:** the publishing panel's limit setting with the two strengths named; the stated second-attempt page.
- **Repo placement:** the submit path (`apps/web`, existing), the panel with the publishing settings, the migration with the others.
- **Dependencies:** FRS-008; RRM; the access family.
- **Acceptance:**
  - [ ] One response per identity holds server-side on every surface; the second attempt reads plainly and exposes nothing.
- **Test plan:** the four cases.
- **Sources:** our design.
- **Baseline:** [ ] no identity tracking on responses exists.
- **Arabic and RTL:** the page localizes.

### ORP-002 The limit's weakness is stated, not hidden

- **Parent / sub-features:** ORP-001.
- **What it does:** The setting's help text says plainly what the limit does not stop: a determined person with a second email address answers twice, and no response-level rule can prevent that without collecting what we refuse to collect.
- **Rules and edge cases:**
  - 1. The help text names the trade: stronger identity means collecting more about respondents, and the form owner chooses that trade knowingly, never by default (RRM's stance).
  - 2. For contexts that truly need one-per-person, the answer is a signed-in member audience (the access family), stated here so the owner reaches for the right tool.
  - 3. A test asserts the help text is present with the setting.
- **Data:** none.
- **API and events:** none.
- **UI:** the help text.
- **Repo placement:** with ORP-001.
- **Dependencies:** ORP-001; RRM.
- **Acceptance:**
  - [ ] The limitation is stated where the setting lives.
- **Test plan:** the copy test.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** the text localizes.
