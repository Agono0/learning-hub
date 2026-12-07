# SHARED-EDITS (S4-S55)

Slice S4-S55 renders the six `/databases` layouts (calendar, gallery, feed, form, timeline, chart)
and the two `/analytics` cards (forecast, heatmap), and fixes what the shots showed.

## Lane registry

**No lane registry change.** This slice adds no i18n key: every string it touched already had an
English and an Arabic entry, so `files.ts`, `en-lanes.ts`, `ar-lanes.ts` and
`node scripts/gen-lane-catalogs.mjs` are untouched. If a later revision adds a key, it goes in a new
pair `s55-db-layouts.ts` / `s55-db-layouts.ar.ts` and this section gains the generated lines.

## What the two fixes change

1. `packages/core/src/i18n/format-dates.ts` — `formatDate` merged the caller's options over a
   whole-date default (`year`, `month`, `day`), so a caller that named one field got all three:
   `{ day: 'numeric' }` rendered "December 5, 2026" and `{ weekday: 'short' }` rendered
   "Sun, November 29, 2026". Naming a calendar field now replaces the default. The calendar's day
   cells and weekday header are the visible case; any other caller that passes a field gets the
   narrower shape it asked for.

2. `apps/web/src/components/databases/DatabaseCalendar.tsx` — a month cell is 40-50px at 360, and an
   event chip grew with its title, turning one day into a column of single characters. The chip is
   clamped to two lines (`line-clamp-2`) inside a cell that clips (`overflow-hidden`).

## The harness

- `apps/web/render-preview/s55-db-entry.tsx` — `?surface=layout&layout=<layout>` mounts one layout
  on its own; `?surface=page` mounts the real `DatabaseWorkspace` with that view as its default.
- `apps/web/render-preview/s55-analytics-entry.tsx` — the real analytics page.
- `apps/web/render-preview/shoot-s55.mjs` — 360/1280 x light/dark x en/ar, with per-shot numbers
  (document width, raw keys, English-on-Arabic lines, text under 3:1, targets under 44px).
