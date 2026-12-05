/**
 * Every lane's Arabic strings, merged. Imported only by catalogs/ar, which is loaded on demand, so
 * the Arabic half of the lane catalogs stays out of the browser's static graph (see ./index).
 *
 * English is the other half: LANE_EN, built in ./index from the same lane files.
 */
import { LANE_AR_MAPS } from './ar-lanes'

export const LANE_AR: Record<string, string> = Object.assign({}, ...LANE_AR_MAPS)
