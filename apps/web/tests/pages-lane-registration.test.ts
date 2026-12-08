/**
 * The pages surface registers every lane its manifest names.
 *
 * `pages-lanes.ts` is the manifest the gate reads (`check:surface-lanes`), and
 * `pages-lane-catalogs.ts` is what registers those lanes at runtime. The two had drifted: the
 * manifest named 32 lanes and the registration carried 30, so the `p2-page-building` and
 * `l6-learning-capture` keys painted as raw keys on `/p`. A person saw the literal text
 * `pagesWs.workspace` where the workspace picker's name belongs, and the UI spec that asks for that
 * control by name found nothing. The manifest is the source of truth: a lane it names is a lane this
 * surface paints.
 */
import { CATALOGS, isLaneLoaded } from '@learning-hub/core/i18n/catalogs/registry'
import { expect, it } from 'vitest'
// Importing the surface's registration module is the act under test.
import '../src/components/pages/pages-lane-catalogs'
import { COMPONENT_PAGES_LANES } from '../src/components/pages/pages-lanes'

it('registers every lane the pages manifest names', () => {
  expect(COMPONENT_PAGES_LANES.filter((lane) => !isLaneLoaded(lane))).toEqual([])
})

it('gives the workspace picker the name the surface asks for', () => {
  expect(CATALOGS.en['pagesWs.workspace']).toBe('Workspace')
})
