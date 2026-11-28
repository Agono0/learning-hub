# Chunk 27 — Tana: pricing and limits

Scope: plan tiers, quotas, and documented limits for Tana Outliner, plus the separate tana.inc meeting-product pricing surfaced during research. Sources: outliner.tana.inc/pricing and tana.inc/pricing (both official, primary). Retrieved 2026-11-29 (freshness metadata, not a version pin). Tags: [V] source-verified, [D] dated, [I] inferred, [U] unknown.

## 0. Product-identity caveat (load-bearing)

- tana.inc/pricing currently presents a meeting-agent product ("Bring the agents you already pay for into your meetings"), with plans Free / Pro $15 per member per month (billed yearly) / Business from $30 per member per month / Enterprise (SAML SSO, audit logs, custom DPA, US/EU data residency, burn-after-reading transcripts). [V]
- outliner.tana.inc/pricing presents "Tana Outliner" plans (below). [V]
- The relationship between the two products (rebrand, split, or coexistence) is not stated on either fetched page. [U] Treat the tana.inc numbers as a different product line until confirmed.

## 1. Tana Outliner plans (outliner.tana.inc/pricing) [V]

- Free ($0): 500 AI credits/month; knowledge-graph editor (supertags, @ references, public share links); task management (checkboxes, progress bars, live searches); up to 3 workspaces; up to 0.5 GB uploaded-file storage; 5 MB per-file upload; export in Markdown or JSON. AI features consume credits (page lists meeting transcription up to 100 min, AI chat, voice transcription as included-with-credits).
- Plus ($8/month; yearly billing saves 22%): 2,000 AI credits/month; Google Calendar sync with meeting notifications and one-click transcription; AI model selection (OpenAI/Anthropic/Google), command nodes, custom AI chat agents, credit top-ups; password-protected shared pages; unlimited workspaces; Readwise integration; Input API; template publishing.
- Pro: referenced in the page FAQ with 5,000 credits/month, but the plan card (regular price and full feature list) was not present in the fetched page content. [V for the FAQ reference; U for the regular price]

## 2. AI credit equivalents (as documented)

- Free 500 credits ≈ one of: 100 min meeting transcription, 5-12 images (the two page sections differ: plan card says 5, FAQ says 12), 57 blog posts, 106 min voice transcription. [V, internal discrepancy on images]
- Plus 2,000 credits ≈ 400 min meetings / 20-50 images / ~220-225 posts / ~425 min-10 h voice (same card-vs-FAQ variance). [V]
- Pro 5,000 credits ≈ 22 meetings (30 min each) / 125 images / 570 posts / 25 h transcription. [V]
- The Tana AI docs page states "All Tana Outliner paid subscribers get 5000 credits every month," which contradicts the pricing page's 2,000 for Plus. [V both; discrepancy unresolved — pricing page treated as more specific]
- Top-ups: paid plans only (Free cannot top up); top-up credits valid 12 months; nearing/exceeding quota triggers an in-app warning; voice memos keep recording as audio when out of credits. [V]

## 3. Discounts and account management [V]

- Students, academics, NGOs: 50% off — Plus $5/month or $48/year; Pro $9/month or $84/year. Proof of eligibility via help@tana.inc.
- Plan changes via User menu > Account > Manage account; remaining credits and renewal date in Account settings (mobile: Settings); detailed usage via "Open GPT log monitor".
- Downgrade to Free: note-taking retained with 500 monthly credits; integrations stop pulling data; password-protected publishing disabled; core editor remains.

## 4. Documented limits [V]

- Voice memo recording: 1 hour per memo; ~50 credits per 15 min transcription.
- Free plan: 3 workspaces, 0.5 GB storage, 5 MB/file.
- Search nodes: hard cap of 2,500 nodes per search (chunk 25).
- Notion import: up to 1,500 Markdown files per import (chunk 28).
- Voice chat: English only; no cross-session memory; transcripts to default destination only.

## 5. tana.inc (meeting product) plan summary [V]

- Free: 1 external agent per person (Claude, ChatGPT, Lovable); botless meeting agent for Zoom/Teams/Google Meet; unlimited meetings (fair use); 30 days searchable meeting history (older archived, never deleted); basic AI.
- Pro ($15/member/mo billed yearly): unlimited history, up to 5 shared team spaces, 20x Free AI credits, unlimited MCP, meeting prep and people research (asterisked), up to 15 members.
- Business (from $30/member/mo billed yearly): unlimited members/spaces, admin controls, multiple external agents per person, branded meeting rooms (asterisked).
- Enterprise: SAML SSO, audit logs, custom DPA, US/EU data residency + EU inference, burn-after-reading transcripts.

## 6. Proposal-marked Learning Hub hints

- (proposal) Credit equivalents in user-meaningful units (meetings, images, hours) are clearer than raw token counts.
- (proposal) "Archived, never deleted" history retention is a trust-friendly free-tier pattern.

## 7. Proposed acceptance checks

- [ ] Free workspace enforces the 3-workspace and 5 MB/file limits.
- [ ] Out-of-credits state warns in-app and still records voice audio.
- [ ] Top-up credits carry a 12-month validity marker.

## 8. Overlap with delivered chunks

- Duplicates: chunk 24/25/26 cross-referenced (search-node cap, credit rate for transcription); Roam pricing (chunk 21) is a different product — only the pattern of a free tier + AI quota is shared and is counted here as Tana-distinct numbers, not repeated Roam facts. Distinct semantics: Tana plan tiers, credit equivalents, top-up validity, discount program, two-product pricing ambiguity.

## 9. Sources

- https://outliner.tana.inc/pricing [V]
- https://tana.inc/pricing [V]
- https://outliner.tana.inc/learn/features/tana-ai [V] (credit-quota discrepancy)
