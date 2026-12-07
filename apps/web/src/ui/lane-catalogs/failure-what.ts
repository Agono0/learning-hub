/**
 * Static English catalog for the `failure-what` lane, registered before this surface renders.
 *
 * One lane per module so a component carries the words it paints and no others (#2260).
 *
 * This one is the whole lane, not a generated subset, because the noun arrives as a prop:
 * `RelatedPanel` renders `<LoadFailure what="failure.what.relatedContent" />` and
 * `LoadFailure` passes that string to `lib/load-failure`, so no `t('...')` call under this
 * surface names the key and `scripts/gen-surface-catalogs.mjs` has nothing to read. A subset
 * for this lane cannot be generated, and the surface still needs the words at first paint.
 */
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_failure_what } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'

registerLaneCatalogs({ 'failure-what': en_failure_what })
