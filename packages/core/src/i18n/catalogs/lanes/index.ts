/**
 * Per-lane message catalogs, English side. Each implementation lane owns one file here and adds its
 * keys there, so en.ts and ar.ts stop being a merge hotspot (the old way conflicted on the same
 * lines and on the key count). The lane files themselves are listed in ./files; the Arabic merge is
 * ./ar, reachable only from catalogs/ar, so a reader who is not reading Arabic never downloads it.
 */
import { LANE_FILES } from './files'

export { LANE_FILES }

// LANE_AR lives in ./ar on purpose: this module is in the browser's static graph through
// catalogs/en, and a locale's words are only worth bundling for a reader of that locale. Keeping the
// Arabic merge here would drag every lane's Arabic strings into every route that translates, which
// is 1,617,657 bytes measured on main 688e0ba9c. ./ar is reachable only from catalogs/ar, which
// catalogs/registry loads on demand.
export { LANE_AR } from './ar'

export const LANE_EN: Record<string, string> = Object.assign(
  {},
  ...Object.values(LANE_FILES).map((l) => l.en),
)
