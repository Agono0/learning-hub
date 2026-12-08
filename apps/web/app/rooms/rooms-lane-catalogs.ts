/**
 * Static lane catalogs for the room route: the lanes `RoomScreen` and its panels paint
 * (`./rooms-lane-catalogs` in `src/components/rooms` names the same two).
 *
 * The room screen is a component under `src/components/rooms`, but the surface that renders it is
 * this route: a person who opens `/rooms/:code` pays for these lanes, and a surface that renders
 * words it never registers shows the key itself at first paint. Registering them here puts them in
 * this route's own module graph, so the served HTML carries the words rather than the keys.
 *
 * `check:surface-lanes` cannot see this from the route file: `/rooms/:code/page.tsx` paints no key
 * of its own, it renders a component that does. The row in `CATALOGS_EXTRAS` in
 * `apps/web/tests/surface-lane-manifests.test.ts` is where that is written down for the gate.
 */
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { COMPONENT_ROOMS_LANES } from '@/components/rooms/rooms-lanes'
import { en as en_l3_designer_settings } from '@learning-hub/core/i18n/catalogs/lanes/l3-designer-settings'
import { en as en_l9b_tutor_attendance } from '@learning-hub/core/i18n/catalogs/lanes/l9b-tutor-attendance'

registerLaneCatalogs({
  'l3-designer-settings': en_l3_designer_settings,
  'l9b-tutor-attendance': en_l9b_tutor_attendance,
} satisfies Record<(typeof COMPONENT_ROOMS_LANES)[number], Record<string, string>>)
