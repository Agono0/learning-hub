# S6-AJ shared edits

Slice S6-AJ (PAGE-2 readers: home-layout, human-id, knowledge/anchors, links/dead-ends,
links/external-check). Base: 9eaeddb7a on feat/section-6-product-areas.

These files are shared with other slices, so the slice patch does not touch them. Apply these
edits once, after the patch lands.

## docs/wiring-backlog.md

Update the reader column of these rows (line numbers at 9eaeddb7a):

- Line 835 `core/links/dead-ends.ts`: now read by `web/server/handlers/pages/dead-ends/route.ts`
  (GET /api/pages/dead-ends) and `web/components/pages/DeadEndsPanel.tsx`.
- Line 836 `core/links/external-check.ts`: now read by
  `web/server/handlers/pages/[id]/external-links/route.ts` (GET+POST /api/pages/[id]/external-links)
  and `web/components/pages/ExternalLinksPanel.tsx`.
- Line 988 `core/pages/home-layout.ts`: now read by `web/server/handlers/home/route.ts` (layout
  applied, pinned cards, note, guest plan), `web/server/handlers/home/layout/route.ts` (GET+PUT
  /api/home/layout), `web/server/handlers/home/note/route.ts` (PUT+DELETE+POST /api/home/note),
  `web/server/handlers/home/landing/route.ts` (GET /api/home/landing) and
  `web/components/pages/HomeCustomizePanel.tsx`.
- Line 989 `core/pages/human-id.ts`: now read by `web/server/handlers/pages/human-id/route.ts`
  (GET+PUT /api/pages/human-id), page creation in `web/server/handlers/pages/route.ts` and
  `web/components/pages/HumanIdPanel.tsx`.
- Line 1078 `core/knowledge/anchors.ts`: now read by
  `web/server/handlers/pages/[id]/heading-anchors/route.ts` (GET+POST
  /api/pages/[id]/heading-anchors) and `web/components/pages/HeadingAnchorsPanel.tsx`.

## Lane loaders (generated, do not hand-edit)

The lane pair `packages/core/src/i18n/catalogs/lanes/s6aj-home-links.ts` and
`s6aj-home-links.ar.ts` ships in the patch. Regenerate the aggregators once:

    node scripts/gen-lane-catalogs.mjs

That adds `en_s6aj_home_links` / `ar_s6aj_home_links` imports and map entries to
`lanes/en-lanes.ts`, `lanes/ar-lanes.ts` and `lanes/files.ts` (sorted between
`s6ad-library-copy` and `s6b-search-library`).

## scripts/module-callers-baseline.json

Remove these rows (line numbers at 9eaeddb7a); each now has live callers:

- Line 100: `"packages/core/src/knowledge/anchors.ts",`
- Line 105: `"packages/core/src/links/dead-ends.ts",`
- Line 106: `"packages/core/src/links/external-check.ts",`
- Line 150: `"packages/core/src/pages/home-layout.ts",`
- Line 151: `"packages/core/src/pages/human-id.ts",`

## Migrations

The patch registers 691-external-link-checks, 692-home-prefs, 693-workspace-home-notes and
694-workspace-human-ids (renumbered from the original 696-699 allocation after S6-AM took 696).
Add a row per migration to docs/migrations/reserved.md when the section lands the numbers.
