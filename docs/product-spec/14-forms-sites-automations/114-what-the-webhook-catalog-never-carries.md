# 14.114 What the webhook catalog never carries

Header: repo read at branch head `6f3f8000` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file owns the catalog's boundary: which events may leave the workspace through a webhook URL and which may not, stated once so each future event proposal has its test written down. The catalog and delivery are `06-webhooks-and-events.md` (WHK-001's family); billing events exist internally (`../15-plans-admin-export/07-billing-hygiene-and-support.md`); the audit log is PRM-040's family.

Read in the tree before writing:

- `06-webhooks-and-events.md` (WHK-001's family) for the catalog and its delivery rules

### WNX-001 Billing, identity and audit events never emit to webhooks, and the catalog page says why in one line

- **Parent / sub-features:** WHK-001's family.
- **What it does:** The webhook catalog carries form and content events only. Billing events (`invoice.paid` and its kin), sign-in and member-identity events, and audit-log events are excluded from the catalog, permanently, with the reason stated where an integrator would look.
- **Rules and edge cases:**
  - 1. A webhook endpoint is a URL the platform cannot vet: it may be logged, forwarded, or run by a third party, and financial and identity events deserve channels with a named reader, so they travel by the audit log and by email to their stated contacts (16's family) and never to a URL.
  - 2. The exclusion is a catalog property, not a filtering option: no plan tier, admin flag or support action adds these event types, because a switch on this boundary is the boundary, gone.
  - 3. The catalog page states the exclusion in one line with the reason, because an integrator hunting for `invoice.paid` should read the no from us, not infer it from absence.
  - 4. Form-side events that touch money indirectly (a response with a calculated total, CLC-001's family) may emit with their ordinary payloads, since the event is the response and the total is form data the owner already owns; the line is drawn at platform billing and identity, stated plainly so the distinction is checkable.
  - 5. A request for these events via support is answered with the audit export (PRM-041's family) for audit needs and the invoice API (`../15`'s billing lane) for billing needs, because the legitimate jobs have legitimate channels.
  - 6. A test enumerates the catalog's event types and asserts none matches the excluded prefixes, so the boundary holds against future additions by code review alone.
- **Data:** none.
- **API and events:** none; the catalog's exclusion list is a constant beside the catalog (`new` constant).
- **UI:** the one-line exclusion note on the catalog page.
- **Repo placement:** the constant with the event catalog (`packages/core` webhook lane, `new`); the note in `apps/web` (`new` copy).
- **Dependencies:** WHK-001's family; PRM-040, PRM-041's family; 16's family; CLC-001.
- **Acceptance:**
  - [ ] The catalog never carries billing, identity or audit events; the note states why.
  - [ ] The support answer routes to the audit export and the invoice API.
- **Test plan:** the prefix test; a catalog-page copy test.
- **Sources:** our design; event-scope exclusion follows the principle that a URL is not a principal.
- **Baseline:** [ ] verify the catalog's current event list contains no excluded prefix today, so the test starts green.
- **Arabic and RTL:** the note localizes; event names stay Latin identifiers.

### WNX-002 New event proposals name which side of the line they fall on before they are added

- **Parent / sub-features:** WNX-001.
- **What it does:** The catalog's contribution rule: every proposed event type declares its class (form/content, or excluded) in its spec entry before implementation.
- **Rules and edge cases:**
  - 1. The declaration is one line in the event's own entry, because a rule that lives only here will be forgotten exactly once, which is all it takes.
  - 2. A proposed event that is a borderline case (touches billing or identity adjacently) is treated as excluded until its entry argues the line, because the default on a privacy boundary is closed.
- **Data:** none.
- **API and events:** none.
- **UI:** none.
- **Repo placement:** the rule lives in this file and in the catalog constant's comment.
- **Dependencies:** WNX-001.
- **Acceptance:**
  - [ ] Every catalog event's entry names its class.
- **Test plan:** a spec-grep test pairing catalog events with their class lines.
- **Sources:** our design.
- **Baseline:** [ ] none.
- **Arabic and RTL:** no user-facing surface.
