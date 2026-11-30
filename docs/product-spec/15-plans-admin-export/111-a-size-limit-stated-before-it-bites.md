# 15.111 A size limit stated before it bites

Header: repo read at branch head `55fe9d32` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file expands PLN-022 in `01-plan-limits-admin-export.md`; the sketch keeps its id. The limit table is `02-entitlements-and-plan-limits.md` (ENT-001's family); the pre-write refusal is ENT-001; the history size rule it follows is HIS-060 and the form-size sketch is FRM-021.

### PSL-001 One unit for every size limit, shown in the editor while writing

- **Parent / sub-features:** PLN-022's family. Children: none.
- **What it does:** Every document, page or form size limit is stated in one unit everywhere it appears and a remaining-room indicator shows in the editor once the user is within a tenth of the cap, so a save never fails as a surprise.
- **Rules and edge cases:**
  - 1. The unit is characters of text plus a stated per-image allowance; the limit table, the editor indicator and the refusal message all use that same unit, never bytes in one place and characters in another.
  - 2. The indicator is hidden below nine tenths of the cap and shown above it; at the cap the editor refuses further input before the save, matching ENT-001's pre-write refusal, and keeps all text typed so far.
  - 3. A limit seen in another product's page is not ours; the number comes from the entitlement table only, per PLN-022.
  - 4. Pasted text over the cap is accepted up to the cap and the cut point is marked, so nothing is silently dropped.
  - 5. A page already over a lowered cap stays readable and editable down, never truncated, following the grandfathering rule in `10-limit-changes-and-grandfathering.md`.
- **Data:** none new; the cap is an entitlement value.
- **API and events:** a write over the cap returns the same refusal class as ENT-001 with the unit in the message.
- **UI:** the remaining-room indicator and the cut-point marker.
- **Repo placement:** editor indicator in web (`new`), the entitlement value in core (`new`), tests (`new`).
- **Dependencies:** ENT-001's family; HIS-060; FRM-021; the grandfathering file.
- **Acceptance:**
  - [ ] The limit table, indicator and refusal name the same unit.
  - [ ] Typing at the cap is refused before save with all text kept.
  - [ ] A page over a lowered cap is never truncated.
- **Test plan:** a unit-consistency test across the three surfaces; a cap-boundary typing test; a paste-cut marker test; a lowered-cap read test.
- **Sources:** our design; PLN-022's sketch.
- **Baseline:** `[ ]` the indicator and the single unit are new; the pre-write refusal is `[~]` spec'd in 02.
- **Arabic and RTL:** The indicator numbers use the reader's locale digits and the cut-point marker sits at the logical end of the text in both directions.
