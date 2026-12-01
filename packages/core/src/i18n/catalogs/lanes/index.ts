/**
 * Per-lane message catalogs. Each implementation lane owns one file here and adds its keys there,
 * so en.ts and ar.ts stop being a merge hotspot (the old way conflicted on the same lines and on the
 * key count). `LANE_EN` and `LANE_AR` are spread at the end of the legacy catalogs; the count test
 * adds up the legacy total and these. To add a lane, add a file and one line in each list below.
 */
import * as l1 from './l1-editor-databases'
import * as l2 from './l2-pages-graph'
import * as l2c from './l2-pages-collab'
import * as l3 from './l3-designer-settings'
import * as l3m from './l3-design-marketplace'
import * as l3l from './l3-page-designer-layout'
import * as l4 from './l4-sync-collab'
import * as l4c from './l4c-collab'
import * as l5 from './l5-security-vault'
import * as l5o from './l5-owner-auth'
import * as l6 from './l6-learning-capture'
import * as l7 from './l7-forms-export'
import * as l8 from './l8-platform-a11y'
import * as l9 from './l9-courses-social'
import * as l10A from './l10a-arena-economy'
import * as l10B from './l10b-inbox-insights'
import * as l10C from './l10c-studios'
import * as l11 from './l11-template-builder'
import * as l12 from './l12-device-discovery'
import * as l13 from './l13-a2-databases'
import * as a3 from './a3-pages-workspace'
import * as l8d from './l8d-platform'
import * as a15 from './a15-settings-a11y'
import * as a15t from './a15-route-titles'
import * as a6 from './a6-ambient-blocklist'
import * as l11bg from './l11b-daily-goal'
import * as l11bv from './l11b-card-versions'
import * as l11bs from './l11b-saved-selections'
import * as l11bp from './l11b-deck-pause'
import * as l7rf from './l7-review-flow'
import * as l11b from './l11b-calendar-feed'
import * as l11br from './l11b-card-replace'
import * as a16captureaccessibi from './a16-capture-accessibility'
import * as a16captureclipper from './a16-capture-clipper'
import * as a16captureocr from './a16-capture-ocr'
import * as a16capturequick from './a16-capture-quick'
import * as a16capturereliabili from './a16-capture-reliability'
import * as a16capturerouting from './a16-capture-routing'
import * as a16capturesettings from './a16-capture-settings'
import * as a16captureshare from './a16-capture-share'
import * as a16capturetemplates from './a16-capture-templates'
import * as a16conversionfideli from './a16-conversion-fidelity'
import * as a16siteaccess from './a16-site-access'
import * as a16watchedfolders from './a16-watched-folders'

export const LANE_FILES = {
  'l1-editor-databases': l1,
  'l2-pages-graph': l2,
  'l2-pages-collab': l2c,
  'l3-designer-settings': l3,
  'l3-design-marketplace': l3m,
  'l3-page-designer-layout': l3l,
  'l4-sync-collab': l4,
  'l4c-collab': l4c,
  'l5-security-vault': l5,
  'l5-owner-auth': l5o,
  'l6-learning-capture': l6,
  'l7-forms-export': l7,
  'l8-platform-a11y': l8,
  'l9-courses-social': l9,
  'l10a-arena-economy': l10A,
  'l10b-inbox-insights': l10B,
  'l10c-studios': l10C,
  'l11-template-builder': l11,
  'l12-device-discovery': l12,
  'l13-a2-databases': l13,
  'a3-pages-workspace': a3,
  'l8d-platform': l8d,
  'a15-settings-a11y': a15,
  'a15-route-titles': a15t,
  'a6-ambient-blocklist': a6,
  'l11b-card-replace': l11br,
  'l11b-card-versions': l11bv,
  'l11b-saved-selections': l11bs,
  'l11b-daily-goal': l11bg,
  'l11b-deck-pause': l11bp,
  'l7-review-flow': l7rf,
  'l11b-calendar-feed': l11b,
  'a16-capture-accessibility': a16captureaccessibi,
  'a16-capture-clipper': a16captureclipper,
  'a16-capture-ocr': a16captureocr,
  'a16-capture-quick': a16capturequick,
  'a16-capture-reliability': a16capturereliabili,
  'a16-capture-routing': a16capturerouting,
  'a16-capture-settings': a16capturesettings,
  'a16-capture-share': a16captureshare,
  'a16-capture-templates': a16capturetemplates,
  'a16-conversion-fidelity': a16conversionfideli,
  'a16-site-access': a16siteaccess,
  'a16-watched-folders': a16watchedfolders,
} as const

export const LANE_EN: Record<string, string> = Object.assign(
  {},
  ...Object.values(LANE_FILES).map((l) => l.en),
)
export const LANE_AR: Record<string, string> = Object.assign(
  {},
  ...Object.values(LANE_FILES).map((l) => l.ar),
)
