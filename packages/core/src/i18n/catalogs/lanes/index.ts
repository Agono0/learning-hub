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
import * as l4cLinks from './l4c-search-links'
import * as l4cFind from './l4c-page-find'
import * as l4cSaved from './l4c-saved-search'
import * as l4cExport from './l4c-search-export'
import * as l4cShare from './l4c-search-share'
import * as l4cCopy from './l4c-search-copy'
import * as l4cAsk from './l4c-search-ask'
import * as l4cResults from './l4c-search-results'
import * as l5 from './l5-security-vault'
import * as l5o from './l5-owner-auth'
import * as l5c from './l5c-permissions-audit'
import * as a8 from './a8-vault-keys'
import * as l6 from './l6-learning-capture'
import * as l6c from './l6c-capture-surfaces'
import * as l6u from './l6u-reading-lists'
import * as l6v from './l6v-resume'
import * as l6x from './l6x-excerpts'
import * as l6y from './l6y-shelf'
import * as l6z from './l6z-lookup'
import * as l7a from './l7a-prompts'
import * as l7b from './l7b-sessions'
import * as l7 from './l7-forms-export'
import * as l8 from './l8-platform-a11y'
import * as l9 from './l9-courses-social'
import * as l9b from './l9b-tutor-attendance'
import * as l9c from './l9c-tutor-counter'
import * as l9d from './l9d-tutor-lifecycle'
import * as l10A from './l10a-arena-economy'
import * as l10B from './l10b-inbox-insights'
import * as l10C from './l10c-studios'
import * as l11 from './l11-template-builder'
import * as l12 from './l12-device-discovery'
import * as l13 from './l13-a2-databases'
import * as l1c from './l1c-editor-ui'
import * as a3 from './a3-pages-workspace'
import * as a11 from './a11-metacognition'
import * as l8d from './l8d-platform'
import * as a15 from './a15-settings-a11y'
import * as a6st from './a6-scene-tasks'
import * as a16w from './a16-watched-folders'
import * as a15t from './a15-route-titles'
import * as a15f from './a15-route-focus'
import * as a15n from './a15-announce'
import * as a4 from './a4-knowledge-links'
import * as a4r from './a4-link-relations'
import * as a4g from './a4-graph-edges'
import * as a4h from './a4-heading-anchors'
import * as a16b from './a16b-cognitive-forms'
import * as a4e from './a4-external-links'
import * as a4d from './a4-link-display'
import * as a4p from './a4-passage-links'
import * as a6 from './a6-ambient-blocklist'
import * as l11bg from './l11b-daily-goal'
import * as l11bv from './l11b-card-versions'
import * as l11bs from './l11b-saved-selections'
import * as a11m from './a11-calibration-panel'
import * as l11bcd from './l11b-card-draft'
import * as l11bsr from './l11b-share-reach'
import * as l11brs from './l11b-deck-reset'
import * as l11bpr from './l11b-print'
import * as l11bcd from './l11b-card-draft'
import * as l11bdc from './l11b-deck-color'
import * as l11brp from './l11b-card-reports'
import * as l11bp from './l11b-deck-pause'
import * as l5d from './l5d-invites'
import * as a7 from './a7-history-settings'
import * as a16os from './a16-offline-stale'
import * as a16t from './a16-time-limits'
import * as a16p from './a16-privacy-lock'
import * as a16d from './a16-destructive'
import * as a16cc from './a16-cognitive'
import * as a16ssd from './a16-shared-device'
import * as l7rf from './l7-review-flow'
import * as l5e from './l5e-principals'
import * as l11b from './l11b-calendar-feed'
import * as a16l from './a16-large-lists'
import * as a4lgf from './a4-local-graph-filters'
import * as l11br from './l11b-card-replace'
import * as a16 from './a16-idea-inbox'
import * as l11bpx from './l11b-publish'
import * as l11bn from './l11b-card-note'
import * as l11bpr from './l11b-print'
import * as l11bcd from './l11b-card-draft'
import * as l11bdc from './l11b-deck-color'
import * as l11bp from './l11b-deck-pause'
import * as l11bpr from './l11b-print'
import * as l11bcd from './l11b-card-draft'
import * as l11bsr from './l11b-share-reach'
import * as l11bdc from './l11b-deck-color'
import * as l11bp from './l11b-deck-pause'
import * as l11bpr from './l11b-print'
import * as l11bcd from './l11b-card-draft'
import * as l11bsr from './l11b-share-reach'
import * as l11brs from './l11b-deck-reset'
import * as l11bdc from './l11b-deck-color'
import * as l11bp from './l11b-deck-pause'
import * as a16s from './a16-settings-state'
import * as a16o from './a16-offline-use'
import * as a16m from './a16-maint'
import * as a11w from './a11-weakness-history'
import * as l11br from './l11b-card-replace'
import * as a16dd from './a16-discover'
import * as a16pvo from './a16-private-vault-offline'
import * as a16k from './a16-keyfirst'
import * as a16c from './a16-capture-clipper'
import * as a16ccq from './a16-capture-quick'
import * as a16cs from './a16-capture-settings'
import * as l11sr from './l11-share-reader'
import * as a16captureclipper from './a16-capture-clipper'
import * as a16capturequick from './a16-capture-quick'
import * as a16captureshare from './a16-capture-share'
import * as a16capturetemplates from './a16-capture-templates'
import * as a16ea from './a16-exam-a11y'
import * as a16eg from './a16-exam-grading'
import * as l7cn from './l7c-site-nav'
import * as l7c from './l7c-chunks'
import * as l7d from './l7d-resurface'
import * as l7d from './l7d-resurface'
import * as l7f from './l7f-observed'
import * as l7g from './l7g-exposure'
import * as l7h from './l7h-idle'
import * as a4lm from './a4-links-mentions'
import * as a18 from './a18-fragments'
import * as a18o from './a18-outline'
import * as a18f from './a18-footnotes'
import * as a18q from './a18-quotes'
import * as a18r from './a18-resume'
import * as p2pb from './p2-page-building'

export const LANE_FILES = {
  'l1-editor-databases': l1,
  'l2-pages-graph': l2,
  'l2-pages-collab': l2c,
  'l3-designer-settings': l3,
  'l3-design-marketplace': l3m,
  'l3-page-designer-layout': l3l,
  'l4-sync-collab': l4,
  'l4c-collab': l4c,
  'l4c-search-links': l4cLinks,
  'l4c-page-find': l4cFind,
  'l4c-saved-search': l4cSaved,
  'l4c-search-export': l4cExport,
  'l4c-search-share': l4cShare,
  'l4c-search-copy': l4cCopy,
  'l4c-search-ask': l4cAsk,
  'l4c-search-results': l4cResults,
  'l5-security-vault': l5,
  'l5-owner-auth': l5o,
  'l5c-permissions-audit': l5c,
  'a8-vault-keys': a8,
  'l6-learning-capture': l6,
  'l6c-capture-surfaces': l6c,
  'l6u-reading-lists': l6u,
  'l6v-resume': l6v,
  'l6x-excerpts': l6x,
  'l6y-shelf': l6y,
  'l6z-lookup': l6z,
  'l7a-prompts': l7a,
  'l7b-sessions': l7b,
  'l7-forms-export': l7,
  'l8-platform-a11y': l8,
  'l9-courses-social': l9,
  'l9b-tutor-attendance': l9b,
  'l9c-tutor-counter': l9c,
  'l9d-tutor-lifecycle': l9d,
  'l10a-arena-economy': l10A,
  'l10b-inbox-insights': l10B,
  'l10c-studios': l10C,
  'l11-template-builder': l11,
  'l12-device-discovery': l12,
  'l13-a2-databases': l13,
  'l1c-editor-ui': l1c,
  'a3-pages-workspace': a3,
  'a11-metacognition': a11,
  'l8d-platform': l8d,
  'a15-settings-a11y': a15,
  'a6-scene-tasks': a6st,
  'a16-watched-folders': a16w,
  'a15-route-titles': a15t,
  'a15-route-focus': a15f,
  'a15-announce': a15n,
  'a4-knowledge-links': a4,
  'a4-link-relations': a4r,
  'a4-graph-edges': a4g,
  'a4-heading-anchors': a4h,
  'a16b-cognitive-forms': a16b,
  'a4-external-links': a4e,
  'a4-link-display': a4d,
  'a4-passage-links': a4p,
  'a6-ambient-blocklist': a6,
  'l11b-card-replace': l11br,
  'p2-page-building': p2pb,
  'l11b-card-versions': l11bv,
  'l11b-card-draft': l11bcd,
  'l11b-share-reach': l11bsr,
  'l11b-deck-reset': l11brs,
  'l11b-deck-color': l11bdc,
  'l11b-print': l11bpr,
  'l11b-card-reports': l11brp,
  'l11b-saved-selections': l11bs,
  'l11b-daily-goal': l11bg,
  'a11-calibration-panel': a11m,
  'l11b-card-note': l11bn,
  'l11b-deck-pause': l11bp,
  'l5d-invites': l5d,
  'a7-history-settings': a7,
  'a16-offline-stale': a16os,
  'a16-time-limits': a16t,
  'a16-privacy-lock': a16p,
  'a16-destructive': a16d,
  'a16-cognitive': a16cc,
  'a16-shared-device': a16ssd,
  'l7-review-flow': l7rf,
  'l5e-principals': l5e,
  'l11b-calendar-feed': l11b,
  'a16-idea-inbox': a16,
  'l11b-publish': l11bpx,
  'a16-large-lists': a16l,
  'a16-settings-state': a16s,
  'a16-offline-use': a16o,
  'a16-maint': a16m,
  'a11-weakness-history': a11w,
  'a16-discover': a16dd,
  'a16-private-vault-offline': a16pvo,
  'a16-keyfirst': a16k,
  'a16-capture-clipper': a16c,
  'a16-capture-quick': a16ccq,
  'a16-capture-settings': a16cs,
  'l11-share-reader': l11sr,
  'a16-capture-share': a16captureshare,
  'a16-capture-templates': a16capturetemplates,
  'a4-local-graph-filters': a4lgf,
  'a16-exam-a11y': a16ea,
  'a16-exam-grading': a16eg,
  'l7c-site-nav': l7cn,
  'l7c-chunks': l7c,
  'l7d-resurface': l7d,
  'l7f-observed': l7f,
  'l7g-exposure': l7g,
  'l7h-idle': l7h,
  'a4-links-mentions': a4lm,
  'a18-fragments': a18,
  'a18-outline': a18o,
  'a18-footnotes': a18f,
  'a18-quotes': a18q,
  'a18-resume': a18r,
} as const

export const LANE_EN: Record<string, string> = Object.assign(
  {},
  ...Object.values(LANE_FILES).map((l) => l.en),
)
export const LANE_AR: Record<string, string> = Object.assign(
  {},
  ...Object.values(LANE_FILES).map((l) => l.ar),
)
