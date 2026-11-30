# 05.30 Glossary and term links

Defining terms once and linking every use of them: glossary entries, auto links, hover definitions, and per course or space glossaries. This differs from aliases (KNW-290), which name pages, and from unlinked mentions (KNW-310), which suggest links by title.

Research: `../research/capacities-inventory-01-core-model.md` (typed objects for terms), `../research/anytype-inventory-01-objects-types-properties.md` (types and relations), `../research/obsidian-inventory-06-properties.md` (aliases for terms). Behavior sources only.

Migration note: any new table below says "new migration, number assigned at implementation".

## What exists

- No term entity exists. Definitions live as ordinary pages with no hover support or term index.

### KNW-440 [ ] Glossary entry

- **Parent / sub-features:** parent KNW-440. Children .1 fields, .2 forms, .3 scope.
- **What it does:** A glossary entry is a page kind that holds a term, a short definition and related forms.
- **Rules and edge cases:**
  1. An entry has a term up to 80 characters, a definition up to 400 characters, an optional longer page body, and up to 10 alternate forms.
  2. Forms hold plurals, abbreviations and translations, each compared by the normalized form.
  3. A term and its forms must be unique within the glossary scope.
  4. The definition is plain text with links allowed and no headings.
  5. An entry has a scope: workspace, space or course.
  6. An entry can be linked to a card for study.
  7. Deleting an entry leaves term links as plain text with the definition cached for 30 days.
  8. An entry shows its usage count.
- **Data:** `glossary_terms(id, page_id, scope, scope_id, term, definition)` and `glossary_forms(term_id, form, normalized)`. New migration, number assigned at implementation.
- **API and events:** `POST /api/glossary`; emits `term.created`.
- **UI:** an entry editor.
- **Repo placement:** `apps/web/src/components/glossary/EntryEditor.tsx` (new).
- **Dependencies:** KNW-001.
- **Acceptance:**
  - [ ] Terms are unique per scope.
  - [ ] Forms are normalized.
  - [ ] Delete caches the definition 30 days.
- **Test plan:** uniqueness test; form test.
- **Sources:** `../research/anytype-inventory-01-objects-types-properties.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Forms hold Arabic variants with and without diacritics; translations are first class.

### KNW-441 [ ] Term links in text

- **Parent / sub-features:** parent KNW-440. Children .1 mark, .2 manual, .3 auto.
- **What it does:** A term in text can link to its entry manually or by an automatic rule.
- **Rules and edge cases:**
  1. A manual term link is created by selecting text and choosing Link term.
  2. The automatic rule links the first use of a term or form in each page, never every use.
  3. Automatic links are marked as automatic and can be turned into manual or removed.
  4. Automatic links skip headings, code, quotes marked as source and text inside links.
  5. A page can turn automatic linking off.
  6. Matching is by whole word after normalization.
  7. A form that matches two terms prompts a choice once and remembers it for the page.
  8. Automatic links are computed on view, not stored in the text, so text is never rewritten.
- **Data:** `pages.auto_terms` boolean.
- **API and events:** `GET /api/pages/[id]/terms`.
- **UI:** term links with a dotted underline.
- **Repo placement:** `packages/core/src/links/term-match.ts` (new).
- **Dependencies:** KNW-440.
- **Acceptance:**
  - [ ] Only the first use links.
  - [ ] Text is never rewritten.
  - [ ] Page can opt out.
- **Test plan:** matching fixtures.
- **Sources:** `../research/anytype-inventory-01-objects-types-properties.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Whole word matching uses ICU word boundaries and Arabic normalization; clitic prefixes such as the definite article are handled by the form list, not guessed.

### KNW-442 [ ] Hover definition card

- **Parent / sub-features:** parent KNW-440. Children .1 card, .2 keyboard, .3 touch.
- **What it does:** A term shows its definition without leaving the page.
- **Rules and edge cases:**
  1. Hover or focus on a term link shows the term, the short definition and an Open action.
  2. The card shows the scope of the entry as a label when it differs from the page scope.
  3. The card opens on focus only through a shortcut, to avoid noise when tabbing.
  4. On touch a tap opens the card and a second tap opens the entry.
  5. The card closes with Escape and returns focus.
  6. Only one card is open at a time.
  7. The card shows a No access label for an unreadable entry.
  8. The card is a tooltip role with the definition read once by a screen reader.
- **Data:** none.
- **API and events:** `GET /api/glossary/[id]/card`; cached 60 seconds.
- **UI:** a definition card.
- **Repo placement:** `apps/web/src/components/glossary/TermCard.tsx` (new).
- **Dependencies:** KNW-441.
- **Acceptance:**
  - [ ] Escape returns focus.
  - [ ] Unreadable entries show No access.
  - [ ] One card at a time.
- **Test plan:** card test.
- **Sources:** `../research/anytype-inventory-01-objects-types-properties.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** The card mirrors and keeps its definition direction.

### KNW-443 [ ] Glossary index page

- **Parent / sub-features:** parent KNW-440. Children .1 list, .2 filter, .3 export.
- **What it does:** A glossary lists all terms of a scope.
- **Rules and edge cases:**
  1. The index sorts terms by locale collation and groups by first letter.
  2. A search box filters by term and form.
  3. Each row shows the definition and the usage count.
  4. Terms with no usage are marked and can be bulk deleted with confirm.
  5. The index can be exported as Markdown or CSV.
  6. A course glossary lists its terms first and workspace terms after, in a separate group.
  7. The index loads 100 terms per page.
  8. An empty index offers to create the first term.
- **Data:** none new.
- **API and events:** `GET /api/glossary?scope=`.
- **UI:** an index page.
- **Repo placement:** `apps/web/src/components/glossary/Index.tsx` (new).
- **Dependencies:** KNW-440.
- **Acceptance:**
  - [ ] Grouping by first letter.
  - [ ] Unused terms are marked.
  - [ ] Exports work.
- **Test plan:** sort and group test.
- **Sources:** `../research/anytype-inventory-01-objects-types-properties.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Letter groups use the Arabic alphabet order with its own headings.

### KNW-444 [ ] Scope resolution and precedence

- **Parent / sub-features:** parent KNW-440. Children .1 order, .2 clash, .3 override.
- **What it does:** When the same term exists in several scopes, one rule picks the entry.
- **Rules and edge cases:**
  1. The order is course, then space, then workspace.
  2. A term in a narrower scope overrides the broader one on pages inside that scope.
  3. A page outside any course or space uses the workspace entry.
  4. A clash shows a note in the entry editor that it overrides another and links to it.
  5. Removing the narrower entry restores the broader one at once.
  6. A person can pin a page to a scope to force a choice.
  7. Resolution is a pure function with tests.
  8. Resolution results are cached with the glossary version number.
- **Data:** `glossary_version` counter per workspace.
- **API and events:** none.
- **UI:** an override note.
- **Repo placement:** `packages/core/src/links/term-scope.ts` (new).
- **Dependencies:** KNW-440.
- **Acceptance:**
  - [ ] Narrower scope wins.
  - [ ] Removal restores.
  - [ ] Cache keyed by version.
- **Test plan:** resolution table test.
- **Sources:** `../research/anytype-inventory-01-objects-types-properties.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** No directional content.

### KNW-445 [ ] Glossary and study

- **Parent / sub-features:** parent KNW-440. Children .1 cards, .2 quiz, .3 gaps.
- **What it does:** Terms can feed review without extra authoring.
- **Rules and edge cases:**
  1. A term can generate a card with the term on the front and the definition on the back, on request.
  2. Generated cards are linked back to the term and update their text when the definition changes, after a confirm shown once per edit.
  3. A terms quiz draws from a chosen scope and uses the normal scheduling of the card lane.
  4. A term with no card is listed as not studied.
  5. A term used in cards of a course shows its coverage count.
  6. Generation limits to 200 cards per run with a preview.
  7. Cards use the page language tag for text direction.
  8. Deleting a term keeps its card and marks it detached.
- **Data:** `glossary_terms.card_id`.
- **API and events:** `POST /api/glossary/[id]/card`; emits `term.card.created`.
- **UI:** a make card action.
- **Repo placement:** `apps/web/src/components/glossary/MakeCards.tsx` (new).
- **Dependencies:** KNW-440, KNW-260.
- **Acceptance:**
  - [ ] Preview before generation.
  - [ ] Edits ask once.
  - [ ] Delete detaches.
- **Test plan:** generation test.
- **Sources:** `../research/anytype-inventory-01-objects-types-properties.md` (behavior only); our rules.
- **Baseline:** [ ] nothing exists for this yet.
- **Arabic and RTL:** Cards keep Arabic diacritics from the definition.
