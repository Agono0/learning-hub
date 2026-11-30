# 15.73 The seller identity on invoices

Header: repo read at branch head `4e72dc11` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the "from" block: who issues the invoice, stated once and printed identically on every one. Invoice content is BIL-001's family; the buyer's side is 16's file (BCT-001's family); the document's byte rules are INR-002's family.

Read in the tree before writing:

- BIL-001 states an invoice says what it charges for; an invoice that does not say who charges is not a valid document in most jurisdictions, and this file owns that block.
- The seller identity is our own company fact, not user data: it lives in configuration, changes rarely, and every change is a deliberate, recorded act.

### SEL-001 Every invoice carries the seller's legal name, address and registration details from one stated source

- **Parent / sub-features:** root of 15.73. Children SEL-002 (changing the identity), SEL-003 (per-region entities).
- **What it does:** The seller block (legal name, registered address, tax registration number, contact line) is defined once in configuration and rendered identically on every issued invoice.
- **Rules and edge cases:**
  - 1. The block comes from one configuration source, never typed per invoice and never editable in any UI, because a seller block that can drift between invoices is a compliance failure that looks like a typo.
  - 2. The block renders exactly as configured, including non-Latin legal names, with no normalization, because the registered name is the registered name and "tidying" it breaks the match with the register.
  - 3. Every element an invoice law commonly requires is present or the build refuses: name, address, registration, contact, because a seller block missing its registration line is a document an accountant must reject (`proposal` for the refusal list per region).
  - 4. The block is separate from the buyer block (BCT-001's family) in data and in layout, always, because merging the two columns is the classic template bug that bills the customer from themselves.
  - 5. A test renders an invoice and asserts the configured block byte-for-byte.
  - 6. A test removes a required element from configuration and asserts the build refuses.
- **Data:** configuration, not a table; the generated document stores the rendered block per INR-002.
- **API and events:** none; generation-time read.
- **UI:** the invoice's seller block.
- **Repo placement:** invoice generation beside BIL-001's family (`new`), configuration under the deploy config, a build test (`new`).
- **Dependencies:** BIL-001, INR-002.
- **Acceptance:**
  - [ ] One configuration source.
  - [ ] Rendered exactly, never editable per invoice.
  - [ ] Required elements or no build.
  - [ ] Never merged with the buyer block.
- **Test plan:** a render test; a missing-element test.
- **Sources:** our design.
- **Baseline:** `[ ]` no seller block exists on invoices.
- **Arabic and RTL:** The block keeps its registered script and direction inside either invoice language (INL-003's rules).

### SEL-002 Changing the seller identity is a deploy-level act that marks the boundary, and old invoices keep the old block

- **Parent / sub-features:** SEL-001. Children SEL-002.1 (the change), SEL-002.2 (the boundary).
- **What it does:** When the seller identity changes (a re-registration, an entity move), the new configuration applies to invoices issued after the change; issued invoices keep the block they were issued with.
- **Rules and edge cases:**
  - 1. The boundary is issue time, per INR-002's byte-identical rule, because an old invoice re-rendered with a new seller is a false document.
  - 2. The change is a code-and-config change with its ordinary review, never a runtime toggle, because the seller identity is the kind of fact that should require a pull request to touch.
  - 3. The first issue after the change is noted in the operations record with the date, because "from which invoice is the new entity the seller" is a question an auditor will ask exactly once and expect a one-line answer.
  - 4. Resends of pre-change invoices carry the original block, per 50's file, because a resend is a copy.
  - 5. A test issues across a configured boundary and asserts both blocks on their own sides.
- **Data:** configuration versions; no runtime storage.
- **API and events:** none.
- **UI:** none beyond the documents themselves.
- **Repo placement:** the deploy configuration, a generation test (`new`).
- **Dependencies:** SEL-001, INR-002.
- **Acceptance:**
  - [ ] Issue-time boundary.
  - [ ] Review-level change only.
  - [ ] The boundary is recorded.
- **Test plan:** a boundary test.
- **Sources:** our design.
- **Baseline:** `[ ]` no change handling exists.
- **Arabic and RTL:** Direction and script follow INL-003 on both sides of the boundary.

### SEL-003 If more than one legal entity sells, the subscription names its seller and the invoice follows it

- **Parent / sub-features:** SEL-001. Children SEL-003.1 (the assignment), SEL-003.2 (a mid-subscription entity move).
- **What it does:** Where the business bills through more than one entity, each workspace's subscription records which entity is its seller, and every invoice for that subscription carries that entity's block (`proposal`).
- **Rules and edge cases:**
  - 1. The seller entity is a recorded field on the subscription, chosen at start (PDS-001's family) by the billing address's stated mapping, never by hand per invoice, because the seller follows the deal, not the document.
  - 2. The mapping from billing region to entity is configuration, reviewed like SEL-002's change, because a region mapped to the wrong entity bills the whole region from the wrong company.
  - 3. An entity move mid-subscription is a stated event with a boundary date: invoices before the move name the old entity, after it the new, and the subscription screen says when it changed, because the customer's own books need to know who they are paying.
  - 4. The customer is told of an entity move through the billing contact's channel (BCT-003's family) before the first invoice under the new entity, because the seller changing on paper with no word is how payments get frozen by careful accountants.
  - 5. A test moves a subscription's entity and asserts the boundary and the notice.
- **Data:** `subscriptions.seller_entity` (`new` column, migration placeholder); entity definitions in configuration.
- **API and events:** the subscription read path. Event `subscription.seller_changed`.
- **UI:** the subscription screen's seller line and the invoice block.
- **Repo placement:** core `packages/core/src/billing/subscription.ts` (`new`), configuration, tests (`new`).
- **Dependencies:** SEL-001, SEL-002, PDS-001, BCT-003, INR-002.
- **Acceptance:**
  - [ ] Seller recorded on the subscription.
  - [ ] Mapping in reviewed configuration.
  - [ ] Moves bounded, noticed and displayed.
- **Test plan:** an entity-move test.
- **Sources:** our design.
- **Baseline:** `[ ]` one seller only is assumed today; no multi-entity handling exists.
- **Arabic and RTL:** The seller line and notice are translated; the entity block keeps its registered script.
