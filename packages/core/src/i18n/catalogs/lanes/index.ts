/**
 * Per-lane message catalogs. Each implementation lane owns one file here and adds its keys there,
 * so en.ts and ar.ts stop being a merge hotspot (the old way conflicted on the same lines and on the
 * key count). `LANE_EN` and `LANE_AR` are spread at the end of the legacy catalogs; the count test
 * adds up the legacy total and these. To add a lane, add a file and one line in each list below.
 */
import * as c3pc from './c3-page-canvas'
import * as proGuest from './pro-guest-reader'
import * as l1 from './l1-editor-databases'
import * as t1StudySync from './t1-study-sync'
import * as l18 from './l18-terms-glossary'
import * as l19 from './l19-vault-shred'
import * as l20 from './l20-billing'
import * as l26 from './l26-timezone'
import * as l2 from './l2-pages-graph'
import * as l2c from './l2-pages-collab'
import * as l3 from './l3-designer-settings'
import * as l3m from './l3-design-marketplace'
import * as l3l from './l3-page-designer-layout'
import * as l3p from './l3p-page-designer-blocks'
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
import * as l5v from './l5v-vault-erase'
import * as l5vBillingTax from './l5v-billing-tax'
import * as l5sBillingSettle from './l5s-billing-settle'
import * as l5o from './l5-owner-auth'
import * as l5c from './l5c-permissions-audit'
import * as a8 from './a8-vault-keys'
import * as l6 from './l6-learning-capture'
import * as l6z from './l6z-lookup'

import * as l7b from './l7b-sessions'

import * as l7a from './l7a-prompts'

import * as l6y from './l6y-shelf'
import * as l6u from './l6u-reading-lists'
import * as l6c from './l6c-capture-surfaces'
import * as l6x from './l6x-excerpts'
import * as l6xAhead from './l6x-review-ahead'
import * as l7 from './l7-forms-export'
import * as l7cChunksNotices from './l7c-chunks-notices'
import * as a28 from './a28-notes-transfer'
import * as l8 from './l8-platform-a11y'
import * as l8e from './l8e-perf'
import * as l9 from './l9-courses-social'
import * as l9b from './l9b-tutor-attendance'
import * as l9c from './l9c-tutor-counter'
import * as l9d from './l9d-tutor-lifecycle'
import * as l10A from './l10a-arena-economy'
import * as l10B from './l10b-inbox-insights'
import * as insightsMethod from './insights-method'
import * as l10C from './l10c-studios'
import * as t7 from './t7-ambient-resurface'
import * as tutorPage from './tutor-page'
import * as l11 from './l11-template-builder'
import * as l12 from './l12-device-discovery'
import * as l13 from './l13-a2-databases'
import * as l1c from './l1c-editor-ui'
import * as l14 from './l14-first-run'
import * as a3 from './a3-pages-workspace'
import * as a11 from './a11-metacognition'
import * as l8d from './l8d-platform'
import * as a15 from './a15-settings-a11y'
import * as a16w from './a16-watched-folders'
import * as a6st from './a6-scene-tasks'
import * as a15t from './a15-route-titles'
import * as a4e from './a4-external-links'
import * as a4g from './a4-graph-edges'
import * as a4r from './a4-link-relations'
import * as a15n from './a15-announce'
import * as a17 from './a17-shell-mobile'
import * as a18 from './a18-install-affordance'
import * as a18b from './a18b-sw-update'
import * as t4Reachability from './t4-reachability'
import * as a4d from './a4-link-display'
import * as a15f from './a15-route-focus'
import * as a4h from './a4-heading-anchors'
import * as a4p from './a4-passage-links'
import * as a6 from './a6-ambient-blocklist'
import * as l12ac from './l12-asset-credits'
import * as a6f from './a6f-focus-goal'
import * as l11bg from './l11b-daily-goal'
import * as l11bh from './l11b-deck-history'
import * as l11bu from './l11b-unsubscribe'
import * as l11bwp from './l11b-weekly-pattern'
import * as l11bConsistency from './l11b-consistency'
import * as l11bv from './l11b-card-versions'
import * as l11bs from './l11b-saved-selections'
import * as a11m from './a11-calibration-panel'
import * as l11bpr from './l11b-print'
import * as l11bcd from './l11b-card-draft'
import * as l11bdc from './l11b-deck-color'
import * as l11bpub from './l11b-publish'
import * as l11bdp from './l11b-deck-presets'
import * as l11brs from './l11b-deck-reset'
import * as l11brp from './l11b-card-reports'
import * as l11bp from './l11b-deck-pause'
import * as a16d from './a16-destructive'
import * as a16t from './a16-time-limits'
import * as a16p from './a16-privacy-lock'
import * as a16c from './a16-cognitive'
import * as a16b from './a16b-cognitive-forms'
import * as l5e from './l5e-principals'
import * as l5d from './l5d-invites'
import * as a16 from './a16-offline-stale'
import * as a16s from './a16-shared-device'
import * as l7rf from './l7-review-flow'
import * as l11b from './l11b-calendar-feed'
import * as a11w from './a11-weakness-history'
import * as p1dp from './p1-designer-panels'
import * as l11bn from './l11b-card-note'
import * as a16m from './a16-maint'
import * as a4lgf from './a4-local-graph-filters'
import * as a16o from './a16-offline-use'
import * as l34 from './l34-card-browser-bulk'
import * as l11br from './l11b-card-replace'
import * as plnw from './pln-workload'
import * as l11bcc from './l11b-channel-close'
import * as p2pb from './p2-page-building'
import * as l7h from './l7h-idle'

import * as a16k from './a16-keyfirst'
import * as a16ai from './a16-arabic-input'
import * as a16ca from './a16-capture-accessibility'
import * as a16cr from './a16-capture-reliability'
import * as a16cro from './a16-capture-routing'
import * as a16cf from './a16-conversion-fidelity'
import * as a16dis from './a16-discover'
import * as a16ss from './a16-settings-state'
import * as a16sa from './a16-site-access'
import * as a16ea from './a16-exam-a11y'
import * as a16cs from './a16-capture-settings'
import * as cap from './cap-capture-organize'
import * as l6cs from './l6c-card-schedule'
import * as l7cn from './l7c-site-nav'
import * as l11cap from './l11c-ambient-presets'
import * as l11sr from './l11-share-reader'
import * as l4d from './l4d-p10-collab'
import * as l11bpd from './l11b-planner-day'
import * as axsPk from './axs-planner-keyboard'
import * as a4 from './a4-links-mentions'
import * as a16captureclipper from './a16-capture-clipper'
import * as a16captureocr from './a16-capture-ocr'
import * as a16capturequick from './a16-capture-quick'
import * as a16captureshare from './a16-capture-share'
import * as a16capturetemplates from './a16-capture-templates'
import * as a14hm from './a14-hand-marks'
import * as l11c from './l11c-template-links'
import * as l7g from './l7g-exposure'
import * as a16ib from './a16-idea-inbox'
import * as l7d from './l7d-resurface'
import * as l13b from './l13b-reminders-catchup'
import * as l7f from './l7f-observed'

import * as a16eg from './a16-exam-grading'
import * as l5ao from './l5-access-overview'
import * as a16n from './a16-nav'
import * as l14b from './l14b-graph-history-empty'
import * as a7 from './a7-history-settings'
import * as l11bsr from './l11b-share-reach'
import * as l15sec from './l15-security-settings'
import * as l15badm from './l15b-admin-console'
import * as l11an from './l11-access-notice'
import * as rfgRetrieval from './rfg-retrieval-page'
import * as quotesLib from './quotes-library'
import * as remedial from './remedial-panel'
import * as c6 from './c6-platform-server'
import * as c1 from './c1-capture-intake'
import * as l6b from './l6b-reading-panels'
import * as t5 from './t5-platform-edges'
import * as transportPanel from './transport-panel'
import * as a16pvo from './a16-private-vault-offline'
import * as fpf from './fpf-forms-prefill'
import * as l15c8 from './l15c-c8-workspace-admin'
import * as a18fn from './a18-footnotes'
import * as a18fg from './a18-fragments'
import * as a18ol from './a18-outline'
import * as a18qt from './a18-quotes'
import * as a18rs from './a18-resume'
import * as c4b from './c4b-focus-long'
import * as c4Scene from './c4-focus-scene'
import * as a4KnowledgeLinks from './a4-knowledge-links'

export const LANE_FILES = {
  't7-ambient-resurface': t7,
  'l18-terms-glossary': l18,
  'l19-vault-shred': l19,
  'l20-billing': l20,
  'tutor-page': tutorPage,
  'l11b-share-reach': l11bsr,
  'l11b-consistency': l11bConsistency,
  'l15-security-settings': l15sec,
  'l15b-admin-console': l15badm,
  'a17-shell-mobile': a17,
  'a18-install-affordance': a18,
  'a18b-sw-update': a18b,
  'l1-editor-databases': l1,
  'l2-pages-graph': l2,
  'l2-pages-collab': l2c,
  'l3-designer-settings': l3,
  'l3-design-marketplace': l3m,
  'l3-page-designer-layout': l3l,
  'l3p-page-designer-blocks': l3p,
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
  'l6z-lookup': l6z,

  'l7b-sessions': l7b,

  'l7a-prompts': l7a,

  'l6y-shelf': l6y,
  'l6u-reading-lists': l6u,
  'l6c-capture-surfaces': l6c,
  'l6c-card-schedule': l6cs,
  'l6x-excerpts': l6x,
  'l6x-review-ahead': l6xAhead,
  'l7-forms-export': l7,
  'a28-notes-transfer': a28,
  'l14b-graph-history-empty': l14b,
  'l8-platform-a11y': l8,
  'l8e-perf': l8e,
  'l9-courses-social': l9,
  'l9b-tutor-attendance': l9b,
  'l9c-tutor-counter': l9c,
  'l9d-tutor-lifecycle': l9d,
  'l10a-arena-economy': l10A,
  'l10b-inbox-insights': l10B,
  'insights-method': insightsMethod,
  'l10c-studios': l10C,
  'l11-template-builder': l11,
  'l12-device-discovery': l12,
  'l13-a2-databases': l13,
  'l1c-editor-ui': l1c,
  'l14-first-run': l14,
  'a3-pages-workspace': a3,
  'a11-metacognition': a11,
  'l8d-platform': l8d,
  'a15-settings-a11y': a15,
  'a16-watched-folders': a16w,
  'a6-scene-tasks': a6st,
  'a15-route-titles': a15t,
  'a4-external-links': a4e,
  'a4-graph-edges': a4g,
  'a4-link-relations': a4r,
  'a15-announce': a15n,
  'a4-link-display': a4d,
  'a15-route-focus': a15f,
  'a4-heading-anchors': a4h,
  'a4-passage-links': a4p,
  'a6-ambient-blocklist': a6,
  'a6f-focus-goal': a6f,
  'l11b-card-note': l11bn,
  'l12-asset-credits': l12ac,
  'l11b-card-replace': l11br,
  'l11b-channel-close': l11bcc,

  'l11b-planner-day': l11bpd,

  'p2-page-building': p2pb,
  'axs-planner-keyboard': axsPk,
  'l11b-card-versions': l11bv,
  'l11b-deck-color': l11bdc,
  'l11b-deck-presets': l11bdp,
  'l11b-deck-reset': l11brs,
  'l11b-print': l11bpr,
  'l11b-publish': l11bpub,
  'l11b-card-draft': l11bcd,
  'l11b-card-reports': l11brp,
  'l11b-saved-selections': l11bs,
  'l11b-daily-goal': l11bg,
  'l11b-deck-history': l11bh,
  'l11b-unsubscribe': l11bu,

  'l11b-weekly-pattern': l11bwp,
  'a11-calibration-panel': a11m,

  'l11b-deck-pause': l11bp,
  'a16-destructive': a16d,
  'a16-time-limits': a16t,
  'a16-privacy-lock': a16p,
  'a16-cognitive': a16c,
  'l5e-principals': l5e,
  'l5d-invites': l5d,
  'a16-offline-stale': a16,
  'a16-shared-device': a16s,
  'l7-review-flow': l7rf,
  'l11b-calendar-feed': l11b,
  'pln-workload': plnw,
  'l26-timezone': l26,
  'l7h-idle': l7h,

  'a16-keyfirst': a16k,
  'a16-exam-a11y': a16ea,
  'a16-capture-settings': a16cs,
  'cap-capture-organize': cap,
  'l7c-site-nav': l7cn,
  'a11-weakness-history': a11w,
  'l11c-ambient-presets': l11cap,
  'l11-share-reader': l11sr,
  'p1-designer-panels': p1dp,
  'l4d-p10-collab': l4d,
  'a4-links-mentions': a4,
  'a16-capture-clipper': a16captureclipper,
  'a16-capture-ocr': a16captureocr,
  'a16-capture-quick': a16capturequick,
  'a16-capture-share': a16captureshare,
  'a16-capture-templates': a16capturetemplates,
  'a14-hand-marks': a14hm,
  'l11c-template-links': l11c,
  'l7g-exposure': l7g,
  'a16-idea-inbox': a16ib,
  'l7d-resurface': l7d,
  'l13b-reminders-catchup': l13b,
  'l7f-observed': l7f,
  'l5-access-overview': l5ao,
  'a16-maint': a16m,
  'a16-exam-grading': a16eg,
  'a16-arabic-input': a16ai,
  'a16-capture-accessibility': a16ca,
  'a16-capture-reliability': a16cr,
  'a16-capture-routing': a16cro,
  'a16-conversion-fidelity': a16cf,
  'a16-discover': a16dis,
  'a16-settings-state': a16ss,
  'a16-site-access': a16sa,
  'a16-nav': a16n,
  'a4-local-graph-filters': a4lgf,
  'a7-history-settings': a7,
  'a16-offline-use': a16o,
  'l34-card-browser-bulk': l34,
  'l11-access-notice': l11an,
  'rfg-retrieval-page': rfgRetrieval,
  'quotes-library': quotesLib,
  'c3-page-canvas': c3pc,
  'pro-guest-reader': proGuest,
  'remedial-panel': remedial,
  'c6-platform-server': c6,
  'c1-capture-intake': c1,
  'l6b-reading-panels': l6b,
  't4-reachability': t4Reachability,
  't5-platform-edges': t5,
  'transport-panel': transportPanel,
  'a16-private-vault-offline': a16pvo,
  'fpf-forms-prefill': fpf,
  'l15c-c8-workspace-admin': l15c8,
  'a18-footnotes': a18fn,
  'a18-fragments': a18fg,
  'a18-outline': a18ol,
  'a18-quotes': a18qt,
  'a18-resume': a18rs,
  'c4b-focus-long': c4b,
  'c4-focus-scene': c4Scene,
  'a4-knowledge-links': a4KnowledgeLinks,
  'a16b-cognitive-forms': a16b,
  'l7c-chunks-notices': l7cChunksNotices,
  'l5v-vault-erase': l5v,
  'l5v-billing-tax': l5vBillingTax,
  'l5s-billing-settle': l5sBillingSettle,
  't1-study-sync': t1StudySync,
} as const

export const LANE_EN: Record<string, string> = Object.assign(
  {},
  ...Object.values(LANE_FILES).map((l) => l.en),
)
export const LANE_AR: Record<string, string> = Object.assign(
  {},
  ...Object.values(LANE_FILES).map((l) => l.ar),
)
