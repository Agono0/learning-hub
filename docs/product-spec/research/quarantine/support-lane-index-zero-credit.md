> QUARANTINED (access-compliance hold, 2026-11-29): excluded from credit and reuse. Provenance kept. No factual falsity implied. Reason: the source site terms may restrict automated or systematic retrieval (Discourse meta ToS; Zotero terms 6(h) and Elsevier terms for citations), and earlier fetches predated that check. Do not fetch those domains automatically. Counted separately from credited totals.

> BOOKKEEPING: support lane index, zero credit.

# Index - learning-hub support and moderation mechanics

Lane owner: task agent, for main and the peer Instinct. English only. All external facts retrieved 2026-11-29.
Deliverable set: six chunk files plus this index. Each chunk is self-contained and carries its own license check, source ledger, dedup line, design-only proposals, unexecuted acceptance criteria, and [U] list.

## 1. Files

| File                                    | Scope                                                                                                                                                   |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 01-discourse-moderation.md              | Discourse: flag model, weighted auto-hide, auto-silence, topic auto-close, review queue, trust levels 0-4, warning/silence/suspend, approval settings   |
| 02-zendesk-states-and-sla.md            | Zendesk: six statuses and categories, custom statuses, lifecycle and closing, seven SLA metrics, advanced settings, ordering, badges                    |
| 03-zendesk-automation-routing-kb.md     | Zendesk: macros, triggers, automations, skills and omnichannel routing, help center structure and visibility                                            |
| 04-cross-product-model.md               | The join: which surface a learner issue belongs on, one standing record, two queues, minimal SLA scope, i18n and RTL requirements, open owner decisions |
| 05-discourse-spam-and-abuse-controls.md | Discourse: watched words and all eight action types, chat and PM coverage, Akismet, new-user limits, the five-layer stack                               |
| 06-zendesk-views-and-csat.md            | Zendesk: saved views (types, conditions, formatting), CSAT (scales, timing, channels, placeholders)                                                     |

Line counts are reported per file at delivery, taken from each file's own wc -l, never from fetched sources.

## 2. License position

- Discourse: GPL-2.0. Observed at https://api.github.com/repos/discourse/discourse/license (spdx_id GPL-2.0, file LICENSE.txt). Quoted from the decoded file: "GNU GENERAL PUBLIC LICENSE / Version 2, June 1991". GPL means ideas only, no source reading. All Discourse material comes from documentation topics on meta.discourse.org and the official plugin page on discourse.org.
- Zendesk: license quoted from the Customer Agreement (MSA) Section 6.1 (https://www.zendesk.com/company/agreements-and-terms/master-subscription-agreement/, retrieved 2026-11-29). Source availability: not verified. Treatment: ideas only, documented behavior only.

## 3. Coverage map

| Mechanism                                              | Where it lives                            |
| ------------------------------------------------------ | ----------------------------------------- |
| Community reports and what a flag triggers             | 01                                        |
| Weighted flag scoring, sensitivity, accuracy bonus     | 01                                        |
| Auto-silence of new users, topic auto-close            | 01                                        |
| Review queue: items, actions, notes, notifications     | 01                                        |
| Trust tiers and permissions                            | 01, with the anti-gaming conditions in 04 |
| User-level actions: warn, silence, suspend, lock tier  | 01                                        |
| Content approval and slow mode                         | 01                                        |
| Ticket states, transitions, closing, reopen, follow-up | 02                                        |
| Custom statuses and their limits                       | 02                                        |
| SLA metrics, pause rules, targets, badges              | 02                                        |
| Canned replies                                         | 03                                        |
| Immediate rules and time rules                         | 03                                        |
| Skills, queues, assignment                             | 03                                        |
| Knowledge base structure and article visibility        | 03                                        |
| Word filters, scanners, new-user limits                | 05                                        |
| Saved staff views                                      | 06                                        |
| Satisfaction survey                                    | 06                                        |
| Combined model and owner decisions                     | 04                                        |

## 4. Consolidated [U] register

Anything not established by a retrieved official page, kept visible rather than smoothed over.

Discourse:

- Numeric score thresholds behind `hide_post_sensitivity` at each level.
- Defaults for `max flags per day` and its per-trust-level multipliers.
- Whether the 10 minute flag retraction still exists (doc text versus a 2022 reply saying it was removed).
- Claim and auto-unclaim semantics in the refreshed review queue.
- Akismet's definition of a new user, staff exemption, and whether a score is visible.
- Default posting, topic, and flag rate limits for the first 24 hours.
- Whether watched-word matching is word-boundary based by design, and how it handles Arabic prefixes and diacritics.
- Discourse AI triage mechanics, thresholds, plan availability.
- Arabic and RTL behavior anywhere in the moderation surface.

Zendesk:

- What In Progress is (status versus category) and how it is exposed.
- Modification exceptions for closed tickets.
- How group SLAs interact with standard SLAs beyond one-each-per-ticket.
- Hourly schedule behavior for time rules across time zones.
- Caps beyond those stated: custom queues, skills per request, segments per article.
- Whether automations also skip AI agent tickets.
- Whether CSAT text and labels can be translated per locale, the full reason-option list, whether the 28-day window is configurable.
- Arabic and RTL behavior in the agent workspace, views table, and survey card.

## 5. What is not covered

Named so nobody assumes it was done: Discourse category-level moderator permissions in detail, whispers mechanics beyond the setting name, user notes plugin behavior; Zendesk organizations, Explore reporting internals, help center theming, AI agents, side conversations, and any comparison against Intercom, Freshdesk, or Help Scout beyond the selection rationale already reported.

## 6. How to use this set

- For design decisions, start at 04, then pull mechanism detail from the chunk it points to.
- For implementation of one mechanism, read the chunk section, then its acceptance criteria, then the [U] list for that product.
- Every design section is labelled design only. Nothing here was built, run, or tested, and no repo, branch, or PR was touched.
