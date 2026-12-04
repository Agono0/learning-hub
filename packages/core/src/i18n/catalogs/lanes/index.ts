/**
 * Per-lane message catalogs, English side. Each implementation lane owns one file here and adds its
 * keys there, so en.ts and ar.ts stop being a merge hotspot (the old way conflicted on the same
 * lines and on the key count). The lane files themselves are listed in ./files; the Arabic merge is
 * ./ar, reachable only from catalogs/ar, so a reader who is not reading Arabic never downloads it.
 */
import { LANE_EN_MAPS } from './en-lanes'

// LANE_AR is not re-exported here, on purpose. A bundler splits by module, and a re-export is an
// edge from this static module to ./ar, which would drag every lane's Arabic strings (1,617,657
// bytes, measured) into every route that translates. Import it from './ar', which only the
// on-demand Arabic catalog reaches.

export const LANE_EN: Record<string, string> = Object.assign({}, ...LANE_EN_MAPS)
