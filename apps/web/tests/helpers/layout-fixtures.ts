/**
 * Layout document ids for dashboard test fixtures (#5782).
 *
 * `listLayouts` in `src/lib/dashboard-layout.ts` drops every saved layout whose id starts with
 * SYSTEM_DOC_PREFIX, because the box grid keeps its own arrangements in the same table under
 * `dashboard-<system>`. That is right for the product and invisible in a test: a fixture named
 * `dashboard-default` never reaches the hook, so the list comes back empty, `activeId` is null and
 * a save takes the create path instead of the save path, and the test then fails, or passes, for a
 * reason it does not assert.
 *
 * Build fixture ids here rather than naming them after the feature. The guard is what turns a
 * future change to the prefix into a loud failure at the fixture instead of a quiet one in a test.
 */
import { SYSTEM_DOC_PREFIX } from '../../src/components/dashboard/systems/registry'

export function layoutFixtureId(name: string): string {
  const id = `fixture-${name}`
  if (id.startsWith(SYSTEM_DOC_PREFIX)) {
    throw new Error(
      `layout fixture id "${id}" starts with the system document prefix "${SYSTEM_DOC_PREFIX}" and would be filtered out of the dashboard list`,
    )
  }
  return id
}
