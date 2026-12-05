# RemNote pricing and plan limits — docs-only research chunk

Area: RemNote → pricing/limits as documented (chunk 17). Claim tags: `[V]` source-verified, `[D]` dated/version-bound, `[I]` inferred, `[U]` unknown.

## 1. Sources and fetch measurements

All times measured with the shell `date` command around the call on 2026-11-29 ~00:57–00:58 EET; not estimated.

| #   | URL                                                                                        | Status                                                                                                          | Measured time                        |
| --- | ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| P1  | https://www.remnote.com/pricing                                                            | Fetched (page render is a partially garbled JS table; rows quoted below only where attribution was unambiguous) | 166 ms                               |
| P2  | https://help.remnote.com/en/articles/9416169-ai-credits                                    | Fetched (dated 2026-08-21)                                                                                      | 173 ms wall clock, 3-URL batch P2–P4 |
| P3  | https://help.remnote.com/en/articles/6084981-remnote-pro-frequently-asked-questions        | Fetched (dated 2026-08-21)                                                                                      | same batch                           |
| P4  | https://help.remnote.com/en/articles/7000659-what-s-included-in-the-life-long-learner-plan | Fetched (dated 2026-08-20)                                                                                      | same batch                           |
| —   | one `web_search` call to find articles                                                     | succeeded                                                                                                       | 246 ms                               |

## 2. Plan tiers [V P1, P3]

Four tiers: Free; Pro (monthly or yearly subscription); Pro+AI (monthly or yearly); Life-Long Learner (one-time purchase). The pricing page title also mentions "EDU Plans" (education discount, §5). [V P1, P3]

## 3. Prices [V P1, P3] — dated 2026-11-29 fetch

- Free: $0. [V P1]
- Pro: $8/month when billed yearly ($96 billed yearly). Monthly price is not on the rendered page (toggle default); the FAQ's discount worked example uses $10/month for the Pro portion. [V P1, P3] [D]
- Pro+AI: $18/month when billed yearly ($216 billed yearly); the same FAQ example implies $20/month monthly ($10 Pro + $10 AI). [V P1, P3] [D]
- Adding AI to Pro or Life-Long Learner costs $10/month, billed monthly or yearly. [V P3]
- Life-Long Learner: one-time purchase; the fetched pages give no dollar figure. [U]
- Prices can vary by region (FAQ: "compare features and current prices in your area"). [V P3]

## 4. Free-plan limits [V P1]

- Unlimited notes and flashcards; unlimited synced devices. [V P1]
- Capped Pro-feature trials: 3 annotated PDFs, 5 image occlusion cards, 1 handwritten document. [V P1]
- 250 AI credits/month (resets on the 1st of the month). [V P2]
- No time-limited free trial; instead, limited-use trials of each Pro feature (e.g. annotate three PDFs, then upgrade prompt). [V P3]

## 5. Pro and Pro+AI entitlements [V P1, P2, P3]

- Pro unlocks the capped features: PDF annotation, image occlusion, handwritten notes, plus (per the pricing table, some row-to-plan attribution in the garbled render) aliases beyond the free limit, multiple knowledge bases, math/LaTeX cloze flashcards, daily cloud backups, Labs features access, automation power-ups, custom date formatting, priority support, exam scheduler. [V P1, partially U — table rows visible but per-plan checkmarks did not all survive rendering; the exam scheduler is separately confirmed Pro in the Preparing for an Exam article (chunk 15 source Q5)]
- AI credits: Free 250/month, Pro 1,000/month, Pro+AI 20,000/month. Credits are consumed proportionally to tokens; reset monthly on subscription renewal day (1st of month for Free); unused monthly credits do NOT carry over. [V P2]
- Pro+AI users who exhaust 20,000 credits can buy another 20,000 for $10 in Settings > AI; purchased credits never expire. [V P2]
- AI model access: Smart Balanced and Smart Fast on every plan; frontier models from OpenAI/Anthropic/Google require Pro+AI or purchased-credit balance. [V P3]
- Referral-earned free Pro months redeem only against monthly/annual Pro subscriptions, not LLL or AI credits. [V P3]

## 6. Life-Long Learner (one-time purchase) [V P4]

- All local Pro features forever (PDF annotation, image occlusion, search portals, etc.), on any number of devices; all future app updates; free syncing forever within Free-plan limits. [V P4]
- Pro Server Features (higher sync storage/upload limits, 1,000 AI credits/month, future compute-heavy features) are included for 5 YEARS only; afterwards AI credits revert to the Free 250/month and a "top-up" purchase will extend server features (details TBD; promised not to exceed the cost of an equivalent Pro subscription period). [V P4] [D]

## 7. Downgrade, refund, discounts, privacy [V P2, P3]

- Cancellation: anytime in Settings > Plans; no proration; access runs to the end of the paid period, then downgrades to Free. Work created on Pro is kept (aliases, PDF uploads/highlights, image occlusion cards remain accessible; some edits, e.g. search-portal queries, require re-subscribing). Bug fixes reach Free accounts too. [V P3]
- Refunds: full refund within 30 days of any subscription or license purchase. [V P3]
- Discounts: 25% education discount (auto-applied for recognized institution emails) and location-specific discounts on Pro; not combinable (location wins); no discount on the AI-credit portion (sold at cost) — FAQ example: monthly Pro+AI with student discount = $10×75% + $10 = $17.50. Classroom/institution group licenses via support@remnote.com. [V P3]
- Payment methods: credit cards, Google Pay, Apple Pay, Cash App, Link; availability varies by country. [V P3]
- AI privacy: AI features send note content to OpenAI, Anthropic and other providers; notes marked "Super Private" are excluded from automatically triggered AI features; a global AI Features opt-out checkbox exists in Settings > AI. Usage warnings at 80% and 100% of quota. [V P2]

## 8. Overlap notes

- Exam scheduler's Pro status was already noted in chunk 15 (§6) from the exam article; consistent with the pricing page.
- Daily cloud backups (chunk 16) appear in the pricing table as a plan feature; the backup MECHANICS stay in chunk 16.
- "1000/20000 AI Credits" rows on the pricing page match the AI Credits article exactly. [V P1, P2]

## 9. Proposed Learning Hub design hints (proposal — NOT RemNote documentation)

- Data model hint (proposal): monetize compute-heavy features with a metered credit currency (monthly quota per tier, token-proportional consumption, no rollover for subscription credits, non-expiring purchased top-ups). [I]
- Data model hint (proposal): free tier unlimited on core content (notes/cards/devices) with small use-count trials of premium features rather than time-limited trials. [I]
- Data model hint (proposal): downgrade semantics that preserve created content but gate new creation/editing of premium element types. [I]
- Data model hint (proposal): separate local-forever vs server-feature entitlements so a lifetime license can be sold without open-ended server cost. [I]

## 10. Proposed acceptance checks (proposed tests only)

- [ ] A Free account creates unlimited notes/flashcards and syncs unlimited devices, but annotating a 4th PDF prompts an upgrade.
- [ ] Monthly AI credits reset on the renewal date (or 1st of month on Free); 400 unspent credits do not roll into the next month.
- [ ] A Pro+AI user at 0 credits is offered a $10/20,000 top-up that persists across months.
- [ ] Cancelling Pro keeps access until the paid period ends and retains existing Pro-created content afterwards.
- [ ] Frontier AI models are unavailable on Free/Pro without a purchased-credit balance.
- [ ] An LLL account's AI quota is 1,000/month for the first 5 years, then 250/month.

## 11. Unknown / not covered

- Exact per-plan checkmark matrix on the pricing page (render garbled; only limits and prices quoted here are solid). [U]
- Monthly Pro/Pro+AI prices come from the FAQ's worked example, not a labeled price field; LLL price not shown in fetched pages. [V P3] [U]
- "How many credits does each feature use?" per-feature credit table lives on the pricing page and did not render fully. [U]
- Regional/education price values beyond the discount percentages. [U]
