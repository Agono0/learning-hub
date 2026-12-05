> QUARANTINED (access-compliance hold, 2026-11-29): excluded from credit and reuse. Provenance kept. No factual falsity implied. Reason: the source site terms may restrict automated or systematic retrieval (Discourse meta ToS; Zotero terms 6(h) and Elsevier terms for citations), and earlier fetches predated that check. Do not fetch those domains automatically. Counted separately from credited totals.

> BOOKKEEPING: cross-product support synthesis. Design only, zero new mechanics, zero credit. Coverage incomplete: depends on Zendesk 02 states and SLA, not yet received.

# Chunk 4 - Cross-product model: community moderation plus a support desk

Lane: learning-hub support and moderation mechanics. English only. Retrieval dates for every external fact are 2026-11-29 and live in chunks 1 to 3.
This chunk adds no new external research. It maps what chunks 1 to 3 established onto one design for our app, and it is design only: nothing implemented, nothing tested, no repo or PR touched.

## 0. Dedup against the chunks I hold

I hold 01-discourse-moderation.md, 02-zendesk-states-and-sla.md, and 03-zendesk-automation-routing-kb.md.

Already covered there, not repeated here:

- Discourse: flag types and custom flag fields, weighted score auto-hide, edit-unhides behaviour, auto-silence of sub-TL1 users, topic auto-close, review queue composition and action bundles, notes and insights, notification routing, trust level numbers and permissions, warning/silence/suspend/lock, content approval, slow mode. Source: chunk 01.
- Zendesk: six standard statuses and their categories, custom status fields and limits, closing at 4 days or the fixed 28-day system rule, reopen and follow-up, the seven SLA metrics with pause rules, advanced activation and fulfillment options, policy ordering and one-policy-per-ticket, badge thresholds and rounding, retro-application. Source: chunk 02.
- Zendesk: macros, immediate triggers with cycle semantics and caps, time-based automations with hourly runs, skills and omnichannel routing, help center structure and article visibility. Source: chunk 03.

Not covered anywhere in my three chunks, and therefore still [U] if the design needs them: Discourse watched words, category-level moderator permissions in detail, whispers mechanics beyond the setting name, user notes plugin behaviour; Zendesk views, organizations, CSAT and satisfaction, Explore reporting internals, help center theming, AI agents.

This chunk's own contribution is the join: which surface a learner issue belongs on, how the two action vocabularies line up, and the open decisions that only the owner can settle.

## 1. The two surfaces and the rule between them

The two products answer different questions, and the difference is not cosmetic.

- A community surface (Discourse model) is for content that many people can see: room messages, shared notes, comments on a lesson. Moderation there is about visibility and reputation, it is triggered by other learners, and the outcome is a decision about the content plus a decision about the author's standing.
- A support desk (Zendesk model) is for one learner's private problem: an account issue, a payment question, a broken exercise. Moderation there is about time and ownership, it is triggered by the learner's own message, and the outcome is a reply, a state change, and an SLA clock.

Design rule to adopt: the surface is chosen by who needs to see the outcome, not by how angry the message is. If the fix helps everyone, it belongs in the community, possibly as an article afterward. If the fix is specific to that learner's account or progress, it belongs on the desk. A report about a person's behaviour always goes to the community review queue, never to the desk, because the desk is visible only to staff and would hide a community safety problem from the moderation record.

## 2. Shared standing, separate queues

One learner record, two queues.

- `learner_standing` holds trust tier, warnings, silences, suspensions, reports received, helpful reports given, and report accuracy. It is written by community moderation decisions and read by the desk to prioritise (for example, a learner with repeated upheld reports does not get to consume a human SLA slot for a low-priority question).
- Queue A, content review: reports on messages and notes, held first posts, held accounts. Action vocabulary: agree, disagree, ignore, hide, restore, delete, warn, silence, suspend, lock tier. This is the Discourse vocabulary from chunk 01.
- Queue B, support desk: learner requests. Action vocabulary: reply, internal note, set state, assign, close via automation. This is the Zendesk vocabulary from chunk 02.

The two queues share one identity and one audit log, but they do not share a status enum. A support request is not "agreed" and a report is not "solved", and merging those words would make both records unreadable later.

## 3. Trust tier as the bridge

The Discourse tier ladder is the only part of either product that both surfaces can use, because it is earned by reading rather than by paying or by being liked.

Proposed ladder for learners, adapted, not copied: tier 0 new (read only, rate limited, reports weighted low), tier 1 reader (can post in rooms, cannot create rooms), tier 2 contributor (can flag, can be assigned as a peer helper, reports weighted normally), tier 3 trusted (can hide a tier 0 spam post with one report, can edit shared notes), tier 4 helper (staff-granted, can act on reports in their subject area). Keep the documented safety property from chunk 01: the low tier is auto-silenced on enough independent spam reports, but can still read and can still message staff.

Design warning carried from the source: tiers earned by activity are gameable, which is why the Discourse model adds unique-user and unique-day conditions for its top tier and excludes private messages from the count. If we copy the ladder without those anti-gaming conditions we get the worst of it.

## 4. Where an SLA makes sense and where it does not

Chunk 02 shows SLA targets are cheap to add and expensive to get wrong: seven metrics, per-priority targets, pause rules per metric, ordering, retro-application, and a badge that rounds. For a learning app the honest scope is small.

- One metric, first reply time, on requests that a human promised to answer. Nothing else.
- Pause it while waiting on the learner, which is the requester-wait idea, so a learner who disappears does not manufacture a breach.
- No total resolution target at launch: three due times on one request is the confusion the source itself warns about.
- Priority as the only driver of targets, with a blank priority meaning no promise at all. That is the source's hard rule and it prevents a target appearing on a request nobody triaged.
- Badge thresholds worth copying as-is: green above 15 minutes, amber below, red at breach, with the rounding direction documented so two screens never disagree.

## 5. Automations worth having on day one

From chunk 03, only the rules that remove a human decision:

1. Immediate: a new request with no category gets one from its entry point, and a blank priority gets a default so an SLA either applies or clearly does not.
2. Immediate: a request mentioning payment or access gets the matching skill and a higher priority.
3. Time: a request waiting on the learner for N days gets one reminder, then closes, and the rule must be unable to fire twice.
4. Time: a solved request closes on schedule, because nobody should be closing tickets by hand.

Everything else waits. The trigger cycle semantics from chunk 03 (restart on change, no double fire, order matters, caps on rule count and size) are the constraints any rule editor has to respect, so the editor should show the order and warn on two rules touching the same field.

## 6. Knowledge base as the first responder

Chunk 03's structure rules translate directly: categories, sections, articles, visibility set per article, a section invisible until it has an article, one category hidden from learners, and a draft mode that hides everything until published. Add one rule the source does not need but a learning app does: every article that answers a recurring support question should be linked from the reply template that used to answer it, so the desk shrinks over time instead of growing.

## 7. i18n and RTL

Status for both products: Arabic coverage and RTL behaviour are [U]. Chunk 01 found a French translation and a multilingual plugin setting mentioned by a user; chunk 02 found dynamic content placeholders for custom status names; chunk 03 found localized help center paths and a plain-text fallback for channels without rich text. None of that establishes Arabic or RTL behaviour.

Design requirements to carry, all design only and all unverified against either product:

- Every user-visible status name, reason code, and template body stored as a translation key with per-locale values, never as English prose in the database.
- Bidi isolation on any field that can mix Arabic and English in one string, such as a learner name beside a Latin course title or a URL inside an Arabic message.
- Mirrored layout for the queue, badges, and timelines, with numbers and timestamps kept in locale-appropriate direction.
- Per-locale knowledge base articles, with a visible marker when an article exists only in one language.
- A test string set that includes Arabic with diacritics, Arabic-Indic digits, and a mixed-direction sentence, checked in the review queue, the SLA badge, and the reply composer.

## 8. Decisions only the owner can settle

1. Do learners get trust tiers at all, or is every learner equal and only staff act? The tier ladder is the largest behavioural change in this design.
2. Is support staffed by humans with a promise, or is it best effort with no SLA? An SLA without staffed hours is a false promise and worse than no badge.
3. Who is allowed to silence a learner, and can a peer helper at the top tier do it, or only staff?
4. Does the community get a public "report received" acknowledgement, or is the report silent to everyone but the reporter?
5. Which language is the app's default, and is Arabic a launch locale or a later one?

## 9. Unexecuted acceptance criteria for the combined model

None run.

1. A behaviour report lands in the content review queue and never in the desk queue.
2. A private account issue lands on the desk with a priority and a first-reply target, and creates no review item.
3. A learner's upheld-report history is visible on both queues and is written once, in one place.
4. A support request paused on the learner does not breach its first-reply target.
5. A blank priority produces no SLA target and a visible "no promise" state.
6. A reminder automation cannot fire twice for the same request.
7. A solved request closes on schedule with no human action, and a learner reply after close creates a linked follow-up.
8. An article restricted to a segment is invisible to a learner outside it, and a section with no articles is invisible to everyone but staff.
9. Every status, reason, and template renders from a translation key, with an Arabic string shown in a mirrored layout without breaking a mixed-direction sentence.
10. No report path emails the reported learner; no desk path changes a learner's standing without an explicit staff action.

## 10. Open items

- [U] Discourse watched words and category-level moderator permissions, if the design needs keyword-triggered holds.
- [U] Zendesk views and CSAT, if the desk needs saved filters or satisfaction tracking.
- [U] Arabic and RTL behaviour in both products, as stated in section 7.
- [U] Staffing model, which decides whether any SLA ships at all.
