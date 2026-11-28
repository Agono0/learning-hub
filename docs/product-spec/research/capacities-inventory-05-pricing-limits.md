# Chunk 33 — Capacities: pricing and limits

Scope: plans, AI budget mechanics, documented limits, cancellation behavior. Sources: capacities.io/pricing and docs.capacities.io subscriptions page (both official, primary). Retrieved 2026-11-29 (freshness metadata, not a version pin). Tags: [V] source-verified, [D] dated, [I] inferred, [U] unknown.

## 1. Plans [V]

- Basic (free forever): unlimited spaces, objects, blocks; unlimited custom object types; media uploads 5 GB total, then 100 MB/month afterwards; no AI.
- Pro ($9.99/month billed yearly in USD; monthly billing exists, yearly saves 16%; free trial in-app, no credit card): everything in Basic plus unlimited media uploads (fair use) and the full feature set with a light monthly AI budget.
- Believer (from $12.49/month billed yearly): same features as Pro plus beta access to major new features, colored app icon, priority support; supports the independent team. Early Believer badge holders keep Believer benefits on any paid plan; pre-Pro Believer pricing is grandfathered while active.
- Pro+ / Believer+ (optional Plus add-on; page advertises "$8.33/month, 2 months free" at checkout): much larger monthly AI budget (pass-through ≈ what you pay minus transaction fees) plus top-ups. Requires the underlying paid plan; can be added/removed anytime.
- Student discount: Believer excluded; a waiting-list application exists for Pro discounts. Regional pricing via Paddle for most currencies; VPN payments rejected.

## 2. Feature gating observed across docs [V]

- Pro/Believer: saved queries (creation/reuse; dashboard filtering stays free), query sections on dashboards, block-based references (existing ones survive cancellation; new ones cannot be created), unlinked mentions, graph topic search, full icon library, PDF export styles (experimental), AI (all workflows, light budget), task actions on checkboxes.
- After cancellation: no data loss; saved queries persist but hide results until resubscription; existing block references keep working.

## 3. AI budget mechanics [V]

- Included Pro/Believer budget is sized "for trying features or very light monthly use"; resets each billing cycle, no rollover.
- Plus budget ≈ add-on price minus fees (~$10/mo example: hundreds of image/OCR analyses, many weblink analyses; long research chats with expensive models consume it fastest — no fixed per-feature quotas published).
- Top-ups: one-time amounts (e.g. 5/10/20 local currency), never expire; auto top-up with a monthly refill cap; Plus required.

## 4. Other documented limits [V]

- Media: Basic 5 GB total then 100 MB/month; paid plans unlimited (fair use).
- Command-palette paste upload: up to 5 files at a time.
- Graph view: simplified (circles) forced above 24 objects on scoped graphs.
- Payments: Paddle is the sole merchant of record; unsupported countries stay on Basic.
- Audio playback import formats: .mp3 and .ogg.
- Bulk import: desktop app only (chunk 34).

## 5. Proposal-marked Learning Hub hints

- (proposal) "Free forever" core with a single mid tier plus a support-the-product tier (Believer) and a usage-pass-through AI add-on is a clean three-lane model.
- (proposal) Published post-cancellation semantics (queries persist but hide, block refs keep working) reduce churn fear honestly.
- (proposal) Grandfathered Early-Believer pricing rewards early supporters without special-case code paths in the plan matrix.

## 6. Proposed acceptance checks

- [ ] Basic plan blocks media upload after the 5 GB + 100 MB/month allowance.
- [ ] Cancelling Pro keeps saved queries but hides their results.
- [ ] Checkout rejects VPN traffic (documented behavior).
- [ ] Top-up balance survives a billing-cycle reset; included budget does not.

## 7. Overlap with delivered chunks

- Duplicates: plan-tier structure overlaps every prior product's pricing chunk; AI budget overlaps Tana credits (chunk 27) conceptually. Distinct semantics counted: Believer supporter tier, pass-through Plus budget, never-expiring top-ups, post-cancellation feature semantics, media allowance shape (total + monthly drip), Paddle-only constraint, graph 24-object simplification threshold.

## 8. Sources

- https://capacities.io/pricing [V]
- https://docs.capacities.io/raw/reference/subscriptions.md [V]
