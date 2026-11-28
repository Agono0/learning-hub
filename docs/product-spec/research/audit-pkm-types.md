> BOOKKEEPING: PKM type audit (37 lines), zero credit.

# Feature-type coverage audit — my held chunks only (2026-11-29)

Built from the 46 chunk files I delivered and hold in /downloads. No new research. Nothing here claims distinctness for chunks I do not hold (Obsidian originals 01-05, Anytype01/02: not held). Raw wc -l per chunk was reported at delivery; no unique-line totals invented.

## Evidence: coverage per type (mechanic — chunk file, product)

1. **Admin/billing**: role/permission matrices + audit-log surfaces — gap1-permissions-roles-audit-logs-research.md (all lane products); plan gates, seat costs, AI-credit metering — capacities-pricing-limits, roam-pricing-limits, tana-pricing-limits, remnote-pricing-limits, affine-core-pricing, coda-automations-packs-pricing, heptabase-ai-pricing-portability; admin export/limits — gap9-limits-admin-export.
2. **Accessibility**: nothing beyond passing mentions. (gap, see below)
3. **Offline**: local-first/offline notes — appflowy-delta (AppFlowy), obsidian chunks (files-on-disk model), capacities-import-export (local data), Roam offline queue for capture — gap5 chunk (roam-mobile mirror).
4. **Security/privacy**: E2E encryption scope (only blocks/pages/media, not metadata) — roam-import-export; local-first + self-host — appflowy-delta, affine-core-pricing; permission gating of notifications — gap6 (Coda/Airtable); SSO/SCIM rows — gap1, gap9.
5. **Integrations**: Packs ecosystem — coda-automations-packs-pricing; API surface incl. append API + Chicago-TZ caveat — roam-api-research; URI/CLI — obsidian-uri-cli; importer coverage — obsidian-importer, tana-import-export, roam-import-export, remnote-import-export, capacities-import-export; Readwise/Web Highlights tiers — gap5; Apple-Calendar-only bridge — gap6 (Craft).
6. **Analytics**: doc/page analytics on published docs — obsidian-publish, gap4 (publishing sections), craft-documents-sharing-dailynotes (share analytics mention).
7. **Gamification**: none found in my lane's official docs (learning-app SRS streaks belong to the sibling's Anki/Quizlet lane; RemNote SRS here is scheduling, not gamification).
8. **Social/collaboration**: comments/mentions/inbox-zero — heptabase-core-model, gap6 (Heptabase Inbox, Airtable/Coda mention rules); multiplayer/sharing — craft, capacities-core-model, tana-core-model; presence semantics — gap1.
9. **Content authoring**: block models, references/portals, properties, queries — roam-core-model, tana-core-model, capacities-core-model, remnote-rems-references-queues, obsidian-editing-syntax/properties/bases; templates/clippers/capture — gap5.
10. **Moderation**: none (single-user-first tools; closest = Coda Gallery publish rules, Airtable Universe publish profile — gap5).
11. **Support**: help-center structure observed incidentally; in-app What’s New/guide — capacities mobile (gap5). No dedicated research.
12. **Onboarding**: Heptabase "Research a topic" starter flow — heptabase-core-model; AFFiNE ask-every-time new-doc default — gap5; template galleries as onboarding — gap5 (Coda/Airtable/Craft).
13. **Product bilingual/i18n mechanics** (English research; Arabic/RTL observed-or-unknown): Craft Template Gallery locale fallback to English + per-language template download — gap5 [V]; Capacities AI summarize/translate actions — capacities-ai; Tana voice auto language detection + manual override — gap5; Obsidian Web Clipper localized UI languages — obsidian-web-clipper. Arabic/RTL specifically: not observed in any fetched page in my lane (unknown, not absent).

## Remaining gaps per type (concrete, not yet covered in my held chunks)

1. Admin/billing: per-product invoice/receipt/tax handling; downgrade behavior; grace periods.
2. Accessibility: screen-reader support, keyboard-only navigation completeness, focus management, contrast/reduced-motion settings — zero coverage, gap 7 candidate.
3. Offline: conflict-resolution semantics on reconnect; offline edit ceilings per product; Roam desktop offline caveats beyond capture.
4. Security/privacy: data-residency options, SOC2/GDPR attestations per vendor, encryption-at-rest claims, telemetry opt-outs.
5. Integrations: Zapier/Make coverage per product; webhook inbound/outbound directionality; rate limits (partially in gap9).
6. Analytics: per-doc view/click analytics details; event export; creator dashboards beyond one-line mentions.
7. Gamification: N/A for my lane — flag as out-of-scope for note-tool official docs unless a product ships streaks/XP.
8. Social/collaboration: comment threads vs block-level discussion parity; guest/external-collaborator limits; read receipts (Heptabase has read/done status; others unknown).
9. Content authoring: RTL editing behavior, mixed-direction text handling — unknown for all lane products.
10. Moderation: report/abuse flows for published content (Coda Gallery, Airtable Universe, Tana Publish) — only publish-side rules covered.
11. Support: support-channel SLAs, priority-support plan gates — scattered in pricing chunks, not consolidated.
12. Onboarding: first-run checklists, sample spaces, import-wizard UX beyond file-format coverage.
13. i18n: Arabic UI availability per product (unknown for all 11); RTL text support (unknown); Arabic full-text search/tokenization (unknown); Hijri calendar (not observed anywhere); translation-memory/glossary workflows (N/A for these products; relevant to family (c) only if a vendor ships one).

## Proposals (design only, separate from evidence)

- (proposal) Treat types 2, 9-RTL and 13 as the real blind spots: they need source-checking per product, not more feature shopping.
- (proposal) Any Learning Hub i18n design should copy Craft's locale-fallback rule (show English when a locale lacks content) and Tana's detect-then-override language control.
