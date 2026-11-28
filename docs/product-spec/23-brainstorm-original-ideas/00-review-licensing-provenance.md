> REVIEW and PLANNING, not ideas: licensing and provenance review (192 lines). Zero idea entries, zero feature credit, no legal clearance implied. Replaces the earlier file that was filed as idea 19.

# Review and planning artifact: licensing, provenance and takedown (not an idea chunk)

- Artifact type: review and planning. This file carries **zero new-feature credit** and is excluded from the original-idea total.
- Lane: proposals for an Arabic-first study system, kept separate from sourced product research.
- Status: reviewable proposals only. Not sourced product behavior, not a verified implementation, not authority to build.
- The entries below are labeled **original idea** as proposals about rights and provenance mechanics. That label does not make them features, does not make them approved, and does not add to any feature count.
- No legal clearance is given or implied here. Nothing in this file authorizes collecting, scraping, downloading, storing, or redistributing any content.
- No-effects boundary: no accounts, no installs, no purchases, no content acquisition, no repository changes. Any actual use of third-party content needs a decision by the party named in the gaps section, with the evidence named there.
- Raw file length is reported with `wc -l` at delivery and is not a feature count.

## Rights and evidence gaps, and who would have to decide

None of these is resolved. Each row names the decision that is missing, the evidence that would be needed, and the party who would have to decide. The app can record a decision; it cannot make one.

| Gap                                      | What is unresolved                                                                                | Evidence needed before any use                                                                               | Who would have to decide                                                        |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------- |
| Corpus for sentences and collocations    | Whether the text may be stored, excerpted, redistributed in a deck, and used to derive examples   | The corpus license text, redistribution terms, attribution wording, and any per-sentence restrictions        | The corpus rights holder, plus the product owner's counsel                      |
| Audio content                            | Whether clips may be streamed, cached offline, clipped to sentences, and shipped in a shared deck | Per-clip license or written permission, performance and mechanical rights where relevant, a takedown contact | The recording's rights holder (label, publisher, or speaker) and counsel        |
| Page layout coordinates                  | Whether verse positions tied to a printed mushaf edition may be reproduced, and under what terms  | The publisher's terms for the edition, or a public-domain edition with a verifiable source                   | The mushaf publisher, or a scholarly body that can confirm the edition's status |
| Child data and children's voices         | What consent is required, at what age, for study data, recordings and shared content              | The applicable jurisdictional rules, a parental-consent mechanism, and a retention limit                     | Legal counsel and the product's data-protection owner, per market               |
| Dictionary and analyzer data             | Whether senses, lemmas and morphology may be stored and shown to learners                         | The dictionary's license, the analyzer's license, and terms for derived output                               | Each data provider, and the product owner                                       |
| Fonts for vocalized text and large marks | Whether a font may be bundled, subsetted, and shipped per deck                                    | The foundry's license terms for embedding and subsetting                                                     | The font foundry or licensor                                                    |

These rows are the same gaps referenced in the dependency map. They are listed here so a reviewer can see, in one place, what would have to be settled before any content work starts.

---

## OI-K1 (original idea) License metadata on the item, with inheritance and conflict detection

**Problem.** A deck mixes sources: a teacher's own sentences, a public-domain text, a CC BY article, an audio clip from a podcast, and a translation someone made. The deck as a whole then has no single license, and whoever shares it cannot say what is allowed. Most apps record a license at the deck level, which is either wrong or so restrictive that nothing can be shared.

**Proposed behavior.**

- Every content item carries its own license record: license id, version, source URL, attribution text, and whether modification is allowed.
- A deck computes a combined status from its items: fully shareable, shareable with attribution, shareable non-commercially, or not shareable as a whole. The status is derived and shown, never self-declared.
- When a deck's combined status changes because an item was added, the share flow warns before publishing.
- Items without a license record are treated as unknown, and unknown blocks sharing rather than defaulting to permissive.
- The license record travels with the item through export, so a deck that leaves the app does not lose it.

**Data.**

- `license(id, name, version, url, allows_modification, allows_commercial, share_alike, attribution_required)`.
- `item_license(item_id, license_id, source_url, attribution_text, recorded_by, recorded_at)`.
- `deck_license_status(deck_id, status, blocking_item_ids[], computed_at)`.

**UI.**

- A license column in the item list, with a filter for "unknown".
- A deck header chip showing the combined status and the items that block it.

**API.**

- `GET /decks/{id}/license-status` and `POST /items/{id}/license`.
- `GET /licenses` for the supported set.

**Risks and unresolved choices.**

- Combined status is a simplification. A deck with one non-commercial item is not necessarily unusable commercially if that item can be removed; the app should offer "exclude this item" rather than only a red flag.
- License texts change by version, and a record without a version is ambiguous. The version field is mandatory, and an unknown version is unknown.
- Users will pick the most permissive option to unblock sharing. Recording who set a license and when is a deterrent, not a guarantee.

**Grounding.**

- The CC license elements (Attribution, ShareAlike, NonCommercial, NoDerivatives) and CC0: https://en.wikipedia.org/wiki/Creative_Commons_license
- CC's own description of the license suite and "some rights reserved": https://creativecommons.org/share-your-work/cclicenses/

---

## OI-K2 (original idea) A provenance chain for every derived layer

**Problem.** A card's vocalized text may be authored, imported, or machine-suggested. Its translation may be a publisher's, a teacher's, or a learner's. Its example sentence may come from a corpus. Once these are combined, nobody can say which part came from where, so attribution is impossible, and a correction to one layer cannot be traced.

**Proposed behavior.**

- Every derived layer records its parent and its transformation: vocalization of a base text, translation of a sentence, adaptation of a paragraph, transcription of audio.
- The chain is a graph, not a tree, because one sentence can appear in several decks and one vocalization can be reused.
- Attribution text is generated from the chain for whatever is actually used in a deck, including the transformations ("vocalization by X, base text from Y under license Z").
- A change to a parent layer marks children as stale rather than silently updating them, and the author decides whether to re-derive.
- Export carries the chain in a machine-readable sidecar, so a recipient can reconstruct attribution.

**Data.**

- `layer(id, kind, parent_ids[], transform, author, created_at)`.
- `attribution_doc(deck_id, generated_text, generated_at, layer_ids[])`.

**UI.**

- A layer inspector on any text showing its parents and transformations.
- An attribution preview in the share flow.

**API.**

- `GET /layers/{id}/chain` and `GET /decks/{id}/attribution`.

**Risks and unresolved choices.**

- Provenance graphs grow fast and are hard to explain to a teacher. The inspector should show a short human chain, with the full graph behind a toggle.
- A learner's own edits create provenance entries that may be personal data. Whether a learner's edit is attributed publicly needs a consent rule.
- Re-derivation after a parent change can silently alter graded content, which conflicts with deck versioning (chunk 8). The two systems must agree on who wins.

**Grounding.**

- No license claim is made here. The graph records facts about derivation; the legal effect depends on the license, which is OI-K1's problem.

---

## OI-K3 (original idea) Warn when a study feature creates a derivative the license forbids

**Problem.** Adding tashkeel, simplifying a text, or translating a sentence creates a derivative work. Under a NoDerivatives license, that derivative may not be shared, even though the original could be. Under ShareAlike, a deck built from the text must carry the same license. Study apps create derivatives constantly and almost never model this.

**Proposed behavior.**

- When an item is imported under a license that restricts derivatives, the app marks which study features are affected: vocalization layer, simplification, translation, cloze generation, audio adaptation.
- The features remain available for private study where the license permits personal use, but sharing the derived deck is blocked, with the specific reason shown.
- Under ShareAlike, the app proposes the required license for the derived deck and refuses a more restrictive one.
- The item view shows a plain-language line: "this text cannot be shared with added marks", with the license and its source.
- A teacher can replace the item with a permissive alternative; the app suggests candidates from the bank (chunk 8).

**Data.**

- `derivative_restriction(item_id, feature, allowed_private, allowed_share, reason)`.
- `share_block(deck_id, item_ids[], reason, created_at)`.

**UI.**

- A lock icon on affected features when a deck is in share mode, with an explanation.
- A replacement suggestion panel.

**API.**

- `GET /items/{id}/derivatives` returning feature restrictions with the license reason.
- `POST /decks/{id}/share-check` returning blocks and suggested replacements.

**Risks and unresolved choices.**

- This is the most legally sensitive entry in the lane. The mapping from license terms to features is a legal judgment, and the app should present it as a warning with a source, not as a ruling.
- Personal-use exceptions vary by jurisdiction and are not modeled here (OPEN).
- ShareAlike compatibility between versions and between CC and other copyleft licenses is genuinely complex. The app should support only the combinations it can state clearly.

**Grounding.**

- NoDerivatives and ShareAlike definitions, including the 4.0 change that allows derivatives but not their sharing: https://en.wikipedia.org/wiki/Creative_Commons_license

---

## OI-K4 (original idea) Takedown that names the scope and the learner impact

**Problem.** A rights holder reports an item. Most products either remove the whole deck or do nothing. The first punishes learners who paid for unrelated content; the second exposes the operator. Neither tells anyone what happened.

**Proposed behavior.**

- A takedown targets a specific item or layer, with a scope: this item only, this source across all decks, or this media file.
- Before removal, the app computes the impact: which decks are affected, how many learners, and what replaces the item (nothing, or an alternative from the bank).
- Removal preserves the learner's review history under a placeholder, so scheduling does not collapse and the learner is told why the card changed.
- A record of the request, the scope, the decision and the date is kept, with the evidence reference.
- The affected deck owner gets a notice with the reason and a path to appeal or replace.

**Data.**

- `takedown(id, target_type, target_id, requester, evidence_ref, scope, status, decided_at)`.
- `takedown_impact(takedown_id, deck_ids[], learner_count, replacement_plan)`.

**UI.**

- An admin flow with a mandatory impact preview before confirm.
- A learner-facing notice on the affected card, with the reason in one line.

**API.**

- `POST /takedowns` with target, scope and evidence, returning an impact preview.
- `POST /takedowns/{id}/decide` and `GET /takedowns/{id}/record`.

**Risks and unresolved choices.**

- Placeholder cards can confuse learners if they look like normal cards. They need a distinct state and no grading.
- Appeals need a process, and a small team may not have one. The record should still be kept.
- Preserving review history under a placeholder may be legally awkward if the history itself contains the removed text.

**Grounding.**

- None cited. Takedown procedure is an operational and legal matter that this file does not resolve.

---

## OI-K5 (original idea) Contributor consent for user content, including voice

**Problem.** Learners and teachers contribute sentences, translations, recordings and explanations. A shared deck then redistributes their work, sometimes with their voice attached. Most apps take a blanket terms-of-service grant, which is broad enough to be ignored and vague enough to be unfair.

**Proposed behavior.**

- At the point of contribution, the app states in one screen what will happen: who can see it, whether it can be shared, whether it can be reused in other decks, and whether it can be commercialized.
- The contributor picks a license from a short list appropriate to the content type, with a default that is the most restrictive shareable option, not the most permissive.
- Voice contributions get a separate consent, because a recording identifies a person in a way text usually does not. Withdrawal removes the recording from shared decks at the next sync.
- Contributions are attributed by the name the contributor chose, and they can change or remove that attribution.
- A contribution log shows the contributor everything they have shared, with a withdraw action.

**Data.**

- `contribution(id, contributor_id, content_ref, content_kind, license_id, consent_scope, created_at)`.
- `voice_consent(contribution_id, granted, scope, withdrawn_at)`.
- `withdrawal(contribution_id, requested_at, effective_at, affected_decks[])`.

**UI.**

- A one-screen consent with four plain sentences and a license choice.
- A "what I have shared" page with per-item withdraw.

**API.**

- `GET /contributions/mine` and `POST /contributions/{id}/withdraw`.
- `POST /voice-consent` with the scope and a withdrawal endpoint.

**Risks and unresolved choices.**

- Withdrawal conflicts with decks that already copied the content. The app can remove from its own copies, not from a learner's export.
- Children contributing voice or text need a stricter rule, and this file does not define it (OPEN).
- A restrictive default will reduce sharing. That is a product tradeoff, not a bug.

**Grounding.**

- CC0 and the license suite as the vocabulary for the consent choice: https://creativecommons.org/share-your-work/cclicenses/
