# 15.65 Requesting a quote before subscribing

Header: repo read at branch head `49ec9bc5` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the paperwork-first buyer: the owner whose organization needs a written quote before any card exists. Subscribing and plan changes are 36's and 41's files; prices live in the billing system, never the spec (PLN-005); the billing contact is BCT-003's family; invoices are BIL-001's family.

Read in the tree before writing:

- PLN-005 is load-bearing: the quote's numbers come from the billing system at issue time, and this spec never names a price, only the document's shape and life.
- A quote is not an invoice: it charges nothing, binds nobody, and expires, and every surface keeps the two documents apart, per BIL-001's document discipline.
- The quote rides the billing contact's mail (BCT-003's family, MLG-001's states), like every billing document.

### QTE-001 The owner can request a written quote for a stated plan and seat count, delivered as a document with an expiry

- **Parent / sub-features:** root of 15.65. Children QTE-002 (the quote's content and its honesty), QTE-003 (accepting a quote).
- **What it does:** The owner requests a quote for a stated plan, seat count and billing period; the quote arrives as a document to the billing contact, carrying the current prices at issue time and a stated expiry.
- **Rules and edge cases:**
  - 1. The request names the plan, the seat count and the period (monthly or annual, 41's file), because a quote for "whatever we need" is a document that answers nothing, and the request form makes the three choices explicit.
  - 2. The quote's numbers come from the billing system at issue time, per PLN-005, with the issue date on the document, because a price without its date is a promise nobody made.
  - 3. The quote carries a stated expiry, shown on its face, because prices change and an undated open quote is a lawsuit's favorite exhibit.
  - 4. The quote charges nothing and starts nothing: no subscription, no payment method request, no trial clock, stated on the document, because paperwork-first buyers are exactly the people who read the small print, and the small print should be kind.
  - 5. The quote goes to the billing contact (BCT-003's family) as a document mail with MLG-001's delivery states, and it is downloadable from the billing screen like an invoice (INR-003's discipline), because a quote that lives only in a mailbox is a quote that gets lost before the meeting.
  - 6. A test requests a quote and asserts the document, its numbers' dating, its expiry and its no-charge statement.
  - 7. A test asserts the mail states and the download path.
- **Data:** `quotes (workspace_id, plan, seats, period, issued_at, expires_at, document)` (`new` table), migration number placeholder.
- **API and events:** the billing write path. Events `quote.issued`.
- **UI:** the request form on the plan screen and the quotes list on the billing screen.
- **Repo placement:** core `packages/core/src/billing/quotes.ts` (`new`), tests (`new`).
- **Dependencies:** BCT-003, MLG-001, INR-003, PLN-005.
- **Acceptance:**
  - [ ] Plan, seats, period are explicit.
  - [ ] Prices at issue time, dated, with expiry.
  - [ ] Nothing starts and nothing charges.
  - [ ] Mailed with states, downloadable.
- **Test plan:** a document test; a delivery test.
- **Sources:** our design.
- **Baseline:** `[ ]` no quote flow exists.
- **Arabic and RTL:** The form and the document are translated per BIL-003's formats.

### QTE-002 The quote's content is a plan summary, the dated prices, the expiry and the acceptance path, and nothing else

- **Parent / sub-features:** QTE-001. Children QTE-002.1 (the content), QTE-002.2 (what the quote never says).
- **What it does:** The quote document states the plan's name and its entitlement summary (02's file), the dated prices, the total per period, the expiry, and how to accept; it carries no legal terms beyond pointers.
- **Rules and edge cases:**
  - 1. The document states: the plan and its entitlement summary as 02's file states them at issue time, the dated prices, the period total, the expiry, and the acceptance path, because a quote is a decision document and those are its parts.
  - 2. The entitlement summary is a snapshot with its date, named as such, because plans change and a quote whose feature list silently updates is a document that lies retroactively (the same immutability rule as TOU-002's versions).
  - 3. The quote references the workspace's own terms and the DPA (27's file) by pointer, never by inclusion, because a quote that carries forty pages of terms is a quote nobody reads.
  - 4. The quote never promises availability, discounts or grandfathering beyond its expiry, and says so in one line, per 10's file's grandfathering discipline, because a salesperson's promise baked into a template is a contract nobody reviewed.
  - 5. A test asserts the content parts, the snapshot's dating and the pointers.
  - 6. A test asserts the no-promises line.
- **Data:** the quote row carries the entitlement snapshot (`new` column).
- **API and events:** none.
- **UI:** the document rendering.
- **Repo placement:** core `packages/core/src/billing/quotes.ts` (`new`), tests (`new`).
- **Dependencies:** QTE-001, DPA-001, TOU-002.
- **Acceptance:**
  - [ ] The five content parts, dated.
  - [ ] A snapshot, never a live list.
  - [ ] Terms by pointer.
  - [ ] No promises beyond expiry.
- **Test plan:** a content test; a snapshot test.
- **Sources:** our design.
- **Baseline:** `[ ]` no quote content exists.
- **Arabic and RTL:** The document renders per BIL-003's formats.

### QTE-003 Accepting a quote starts the subscription at the quoted terms while the quote is unexpired

- **Parent / sub-features:** QTE-001. Children QTE-003.1 (the acceptance), QTE-003.2 (the expired quote).
- **What it does:** The owner accepts an unexpired quote from the billing screen; the subscription starts at the quoted plan, seats and period; an expired quote stays on the record, marked, and cannot be accepted.
- **Rules and edge cases:**
  - 1. Acceptance is owner-only, re-authenticated and audited like any billing act (CNL-001's discipline), with the quote's version named in the audit entry, because "which quote did they accept" is the first question when prices differ.
  - 2. The subscription starts at the quoted terms even if current prices differ, while the quote is unexpired, because the expiry is the whole point of a quote, and honoring it is the whole product.
  - 3. An expired quote cannot be accepted: the action is replaced by a stated request-new-quote path, because an expired price honored silently is a pricing decision made by a date bug.
  - 4. Acceptance requires a payment method at the ordinary step (PMT-001's family) unless the workspace's billing is arranged otherwise by support action (SUP's family), stated on the screen, because the quote covered the terms, never the mechanism.
  - 5. A declined or ignored quote needs no action and no cleanup: it expires and sits on the record, marked, because paperwork that demands attention after its expiry is a chore generator.
  - 6. A test accepts an unexpired quote and asserts the quoted terms start with the audit entry.
  - 7. A test changes prices, accepts inside the expiry and asserts the quoted terms hold.
  - 8. A test accepts an expired quote and asserts the refusal with the new-quote path.
- **Data:** the quote rows (QTE-001) plus `quotes.accepted_at` (`new` column).
- **API and events:** the billing write path. Events `quote.accepted`, `quote.expired`.
- **UI:** the accept action on the quote row with its state.
- **Repo placement:** core `packages/core/src/billing/quotes.ts` (`new`), tests (`new`).
- **Dependencies:** QTE-001, CNL-001, PMT-001, PRM-040.
- **Acceptance:**
  - [ ] Quoted terms hold inside the expiry.
  - [ ] Expired quotes refuse with the renewal path.
  - [ ] Acceptance is audited with the version.
  - [ ] Ignored quotes expire quietly.
- **Test plan:** an accept test; a price-change test; an expiry test.
- **Sources:** our design.
- **Baseline:** `[ ]` no quote acceptance exists.
- **Arabic and RTL:** The actions are translated.
