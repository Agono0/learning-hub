/**
 * The settings screens that live on their own page and have no row in the sidebar.
 *
 * The sidebar carries a row for most of the settings routes, so those screens are reachable. These
 * eight are not: about, accessibility, billing, embeds, performance, platform-intake, privacy and
 * storage. Six of them were reachable only from a link buried in a section, and two had no way in at
 * all until #4441 gave them one.
 *
 * `/settings` renders a card per entry here (see `app/settings/sections/SubScreensSection.tsx`), and
 * `apps/web/tests/settings-index-covers-subroutes.test.ts` fails when a settings page has neither a
 * sidebar row nor a card, or when a card here is stale or duplicates a sidebar row. That keeps one
 * inventory instead of two that drift.
 *
 * Labels are the route titles (`route.title.settings.*`), which exist in both interface languages,
 * so this list adds no copy of its own.
 */
export const SETTINGS_INDEX_CARDS: readonly string[] = [
  '/settings/about',
  '/settings/accessibility',
  '/settings/billing',
  '/settings/embeds',
  '/settings/performance',
  '/settings/platform-intake',
  '/settings/privacy',
  '/settings/storage',
]
