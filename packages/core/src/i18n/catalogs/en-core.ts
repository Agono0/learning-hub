/**
 * The English core: what `CATALOGS.en` starts as once the catalog is split per lane. It sits in a
 * module of its own so that nothing a route reaches imports it before the split lands; the registry
 * switches to it in part (c), and until then only the tests and the lane gate read it.
 */
import { LEGACY_EN } from './legacy-en'
import { en as navEn } from './lanes/a16-nav'
import { en as routeTitlesEn } from './lanes/a15-route-titles'
import { en as announceEn } from './lanes/a15-announce'

/**
 * The English the shell needs on first paint in every route: the legacy keys plus the lanes behind
 * `apps/web/src/components/nav.ts` (nav labels), the route titles and the live-region announcements.
 * Every other lane is per surface and arrives through `ensureLanes` (./registry). The tags are
 * `EAGER_LANE_TAGS` in ./registry; a test holds the two in step.
 */
export const EN_CORE: Record<string, string> = {
  ...LEGACY_EN,
  ...navEn,
  ...routeTitlesEn,
  ...announceEn,
}
