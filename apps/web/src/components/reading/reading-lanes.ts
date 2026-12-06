/**
 * The English catalog lanes the reading surface renders.
 *
 * A route carries the lanes it paints (`ensureLanes`, `packages/core/src/i18n/catalogs/registry.ts`)
 * instead of the whole English catalog. This file is the reading surface's answer to "which words do
 * my screens need", and it is derived from the files under this directory rather than guessed:
 * every `t('k')` a reading file calls resolves through one of these lanes, through the eager core the
 * shell paints with (`EAGER_LANE_TAGS`: nav labels, route titles, announcements), or through the
 * legacy catalog. A key outside all three renders as the key itself, in English as well as Arabic,
 * which is why the list has to be right before the registry starts from `EN_CORE`.
 *
 * Two gates hold it, in both directions. `npm run check:surface-lanes` fails when a file under this
 * directory calls a key that is in a lane this list does not name. `apps/web/tests/
 * reading-surface-lanes.test.ts` checks the same thing and its converse: a lane named here that no
 * reading file uses is a lane the surface pays for and does not paint, so it fails too.
 *
 * The three subdirectories are part of this surface until one grows a manifest of its own: the lists
 * panels (l6u), the multi-document split (l6m) and the studio panels (l6d) all live under
 * `components/reading/`, and the surface gate hands a nested `*-lanes.ts` its own subtree the day
 * one lands there. Until then this list is the whole reading route's set: the six l6 lanes plus the
 * three this section added for the pen settings sheet and the first-reading surface, rather than the
 * 194 the catalog holds.
 *
 * `l3-designer-settings` is here for two keys only: `settings.study.readingTypography.open` and
 * `settings.appearance.preview`, both painted by the typography panel. They are the designer
 * settings' own words - the settings appearance section paints the same two - so the lane is named
 * rather than the keys moved, which keeps the settings surface's manifest untouched.
 */
export const READING_LANES = [
  'l18-reading-inbox',
  'l18-review-mode',
  'l3-designer-settings',
  'l6-learning-capture',
  'l6-reading-literals',
  'l6-reading-sq3r',
  'l6-source-trash',
  'l6b-reading-panels',
  'l6d-reading-studio',
  'l6m-multidoc',
  'l6u-reading-lists',
  'l6z-lookup',
  's5-reading-callers',
  's5-reading-pen',
  's5-reading-welcome',
  's5-rv5a-textsearch',
  's5-rv5y-reading',
] as const
