# 15.112 Pausing a subscription over a break

Header: repo read at branch head `bf9e2b98` (`docs/product-spec-1`). Template: `../00-entry-template.md`. This file asks what a learner or owner can do between "keep paying" and "cancel" during an exam break. Whether the payment provider offers a pause is `[unverified]`; no research in the tree states it, so this entry is conditional on it. Proration is BIL-002, the failed-payment promise is BIL-004, the downgrade behaviour is `15-downgrade-over-limit.md` (DGL-001), retention is RET-001, and the delete two-step is ADX-006.

### SPA-001 A pause is a stated downgrade with a return date, never a silent lapse

- **Parent / sub-features:** BIL-002's family. Children: none.
- **What it does:** If the provider supports pausing, the billing screen offers "pause until" with a date and states what the workspace becomes while paused; if the provider does not support it, the screen offers nothing and never fakes it.
- **Rules and edge cases:**
  - 1. A pause behaves as a downgrade to the free limits for its length, with DGL-001's rules: nothing already published or stored is deleted, only new over-limit writes are refused.
  - 2. The screen shows the resume date, the amount that resumes and the day before it is charged; a reminder goes to the billing contact before the resume.
  - 3. Resuming early is one action; the provider prorates (BIL-002) and the app states so.
  - 4. A paused workspace's data retention keeps its own schedule (RET-001) and the pause screen says so in one line.
  - 5. A pause never extends past the length the provider allows; the maximum is read from the provider, never hard-coded.
  - 6. A failed resume payment follows BIL-004: no lockout from the user's own data.
- **Data:** a pause record with resume date on the subscription (`new`), migration placeholder 129.
- **API and events:** `subscription.paused` and `subscription.resumed` events; provider webhooks update the record.
- **UI:** the pause action with date picker, the resume date line and the early-resume action on the billing screen.
- **Repo placement:** the billing module (`new`), the screen in web (`new`), tests (`new`).
- **Dependencies:** BIL-002; BIL-004; DGL-001; RET-001; the billing contact (BCT-003).
- **Acceptance:**
  - [ ] No pause control shows when the provider lacks the feature.
  - [ ] A paused workspace loses no stored or published item.
  - [ ] The billing contact is reminded before resume.
- **Test plan:** a provider-capability gating test; a paused-downgrade no-deletion test; a reminder timing test; a failed-resume test.
- **Sources:** our design; the provider capability is `[unverified]`.
- **Baseline:** `[ ]` the whole entry is new and conditional on the provider; BIL-002 and BIL-004 are `[~]` spec'd.
- **Arabic and RTL:** The date picker and the resume date follow the reader's calendar and locale digits; the screen mirrors in RTL.
