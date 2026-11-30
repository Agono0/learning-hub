# 14.126 Branching by section

Header: repo read at branch head `fdeb1289` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns route-through-the-form: a choice answer that sends the respondent to a different section or straight to submit. Per-field visibility is FFM-005 (`02-form-builder-and-fields.md`), the finer tool; pagination is `38-paginating-a-long-form.md`; required-when is `123-a-conditionally-required-field.md` (CRQ-001).

Read in the tree before writing:

- FFM-005 (the hidden-field-is-not-required rule a skipped section relies on)

### SCB-001 A choice option can route to a section or to submit, and the server walks the same route

- **Parent / sub-features:** FFM-005's family.
- **What it does:** Each option of a multiple-choice or dropdown question can carry a destination (a later section, or submit); the respondent's path follows the routes their answers set, and each section's default next-pointer covers the unrouted case.
- **Rules and edge cases:**
  - 1. Only choice questions route, because routing on free text is matching, not choosing, and matching belongs to conditions (FFM-005), stated here so the builder never offers a route row on a text field.
  - 2. Destinations are forward-only: a route may point to a later section or to submit, and the builder refuses a backward or self route with the reason, because a looping form is a trap the respondent cannot see coming.
  - 3. A skipped section is hidden in the FFM-005 sense: its fields are not required, its values are discarded if they arrive, and the respondent's progress indicator counts the sections on their path, because a bar that jumps from 30% to 90% reads as a bug.
  - 4. The server recomputes the path from the submitted answers (03's family): a crafted submission that answers a section its route never visited has those values discarded, and one that skips a routed-required answer is refused, because the respondent's path is the form's logic, not the client's claim.
  - 5. A section no route can reach is flagged in the builder as unreachable with the reason, publishable only with the warning acknowledged, because an orphaned section is usually a routing mistake, and sometimes a deliberate draft - the owner decides with both eyes open.
  - 6. Editing routes on a live form follows LFE-001's discipline: responses already gathered keep their validity; the route table applies from its save onward.
  - 7. A test covers the forward-only refusal, the skipped-section discard, the crafted-submission cases and the unreachable warning.
- **Data:** sections gain `defaultNextSectionId`; choice options gain `routeToSectionId` or `routeToSubmit`, in a new migration `0117_section_routing`.
- **API and events:** none new; submit validation walks the route table.
- **UI:** the builder's route picker per option; the respondent's path-following page flow.
- **Repo placement:** the builder (`apps/web`, `edit`), the path walker with 03's submit validation (`edit`), the migration with the others.
- **Dependencies:** FFM-005; 03's family; LFE-001; 38's family.
- **Acceptance:**
  - [ ] Routes hold server-side; skipped sections neither require nor keep values; unreachable sections are flagged.
- **Test plan:** the four cases.
- **Sources:** `../research/google-forms-inventory-02.md` (section-based branching: choice-only routes, per-section next, submit as a destination) and our design.
- **Baseline:** [ ] no routing exists; only linear sections.
- **Arabic and RTL:** the route picker and progress indicator mirror; section names keep the owner's direction.

### SCB-002 The respondent never needs the map, so the product never shows one

- **Parent / sub-features:** SCB-001.
- **What it does:** The respondent sees only the next page, never a path diagram; the owner sees the route map in the builder as a flat list of routes per question, not a graph.
- **Rules and edge cases:**
  - 1. The owner's route list is per question ("option A goes to section 3"), sorted in form order, because a node graph is a drawing tool, and the owner needs an answer to "where does this option send people," not a picture to maintain.
  - 2. A route that would skip a section containing a payment-of-attention question (a consent checkbox) gets no special pass: the owner is warned at route time when their route bypasses a required consent, because skipping consent by routing is a legal shape, not a UX one, and the warning is all we own.
  - 3. A test covers the route list's completeness against the stored routes.
- **Data:** none.
- **API and events:** none.
- **UI:** the per-question route list.
- **Repo placement:** with SCB-001.
- **Dependencies:** SCB-001.
- **Acceptance:**
  - [ ] The list shows every route; the consent-bypass warning fires.
- **Test plan:** the two cases.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** the list mirrors.
