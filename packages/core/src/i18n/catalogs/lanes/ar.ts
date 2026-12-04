/**
 * Every lane's Arabic strings, merged. Imported only by catalogs/ar, which is loaded on demand, so
 * the Arabic half of the lane catalogs stays out of the browser's static graph (see ./index).
 *
 * English is the other half: LANE_EN, built in ./index from the same lane files.
 */
import { LANE_FILES } from './files'

export const LANE_AR: Record<string, string> = Object.assign(
  {},
  ...Object.values(LANE_FILES).map((l) => l.ar),
)
