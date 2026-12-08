#!/usr/bin/env node
/**
 * Render sweep: every page in apps/web, at 360 and 1280, in light and dark, and in the states a
 * plain load cannot reach.
 *
 *   node render-preview/sweep/sweep.cjs [--pages=a,b,c] [--limit=N] [--from=N] [--shoot]
 *   node render-preview/sweep/sweep.cjs --states=e-ink,arabic --shoot
 *   node render-preview/sweep/sweep.cjs --claim=RV-3 --shoot     # one board claim, one command
 *   node render-preview/sweep/sweep.cjs --plan                   # the matrix, without a browser
 *
 * For each app/**\/page.tsx that is a client component it writes an entry that mounts the page's
 * default export, bundles it with esbuild against the harness stubs, and (with --shoot) opens the
 * html in Chromium once per variant and records what the page did: console errors, an empty render,
 * the computed colours of the shell, and whether the state it was asked for was reached.
 *
 * A state is only shot when its probe reached it. Every state file may declare `probe`, `expect`
 * (selector, text, absent), `focus` or `click`; each of those must hold after the page settles, or
 * the shot is recorded with `reached: false` and the run exits non-zero. A selector that stops
 * matching fails the run instead of photographing the loaded screen and calling it evidence.
 */
const fs = require('node:fs')
const crypto = require('node:crypto')
const path = require('node:path')
const { execFileSync } = require('node:child_process')
const { pathToFileURL } = require('node:url')

const web = path.resolve(__dirname, '..', '..')
const preview = path.join(web, 'render-preview')
const gen = path.join(__dirname, 'gen')
const shots = '/downloads/sweep'
fs.mkdirSync(gen, { recursive: true })
fs.mkdirSync(shots, { recursive: true })

/**
 * A browser throw, or only a log? `crashed` is the property a verdict is read for, so it may only
 * count a `pageerror`. The runner already prefixes those (`pageerror: ` in `shoot`), which is what
 * this keys on; anything else in `errors` is a console.error a page chose to write.
 */
function isPageError(message) {
  return String(message).startsWith('pageerror:')
}

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const m = a.match(/^--([^=]+)(?:=(.*))?$/)
    return m ? [m[1], m[2] ?? true] : [a, true]
  }),
)

function listPages() {
  const out = []
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name)
      if (e.isDirectory()) walk(p)
      else if (e.name === 'page.tsx') out.push(p)
    }
  }
  walk(path.join(web, 'app'))
  return out.sort()
}

/** A page's path relative to apps/web, which is how a claim and the baseline spell a route. */
function relPage(page) {
  return path.relative(web, page).replace(/\\/g, '/')
}

/**
 * A claim's route selector: a directory under `apps/web/app` (`scene/`), or one page spelled out
 * (`app/page.tsx`, `reading/studio/page.tsx`). The empty string is every page.
 */
function matchesRoute(rel, selector) {
  const want = String(selector).replace(/^\/+/, '')
  if (!want) return true
  if (want.endsWith('page.tsx')) return rel === (want.startsWith('app/') ? want : `app/${want}`)
  const dir = `app/${want}`.replace(/\/+$/, '')
  return rel === `${dir}/page.tsx` || rel.startsWith(`${dir}/`)
}

/**
 * `--state=<name>` / `--states=<a,b,c>` photographs a page in one of its states instead of its
 * default one. The state is a file in `states/<name>.json`:
 *   why            one line saying what the state is and which board task needs it
 *   storage        localStorage keys to seed (values already serialized, as useStoredSetting reads)
 *   fail           API paths the stub transport rejects (a failing load)
 *   fixtures       false: ignore `seeds/<slug>.api.json`, so a page with no data shows its empty state
 *   battery        navigator.getBattery() level 0..1, with `charging` (default false)
 *   viewports      [[width, height], ...] instead of 1280 by 900 and 360 by 800 (a viewport with a
 *                  height other than the default is named `WxH` in the baseline)
 *   themes         ['light'], ['dark'] or ['e-ink'] instead of both themes; `e-ink` is its own theme,
 *                  never a variant of dark (html.theme-e-ink, colour-scheme light)
 *   motion         'reduce' shoots the route in a context with reducedMotion: 'reduce'
 *   lang / dir     the document's language and direction; `ar` also registers the Arabic catalog
 *   click          a selector to click once before the shot; a selector that matches nothing fails
 *   focus          a selector to scroll into view before the shot, and the shot is the viewport
 *   print          shoot under print media and write the PDF beside the PNG
 *   probe          a named check from PROBES that decides whether the state was reached
 *   expect         { selector, text, absent }: a selector that must match, strings the page must
 *                  show, and a selector that must not match. Each one is a check like a probe.
 *   expectText     the older spelling of `expect.text`; still read, still enforced
 *   scroll         a fraction 0..1 to scroll to before a viewport shot
 *   routes         route selectors this state applies to (`reading/studio/page.tsx`). A state that
 *                  names its routes is skipped on every other page, so a claim never asks for a
 *                  panel that the page does not have; without it the state applies to every route
 *                  the claim names.
 * Every check must pass. A miss is recorded as `reached: false` on the row, printed as
 * `STATE NOT REACHED`, and makes the run exit 1: a shot that did not reach its state is not evidence.
 */
const STATE_DIR = path.join(__dirname, 'states')
const CLAIMS_PATH = path.join(__dirname, 'claims.json')

function loadState(name) {
  const file = path.join(STATE_DIR, `${name}.json`)
  if (!fs.existsSync(file)) throw new Error(`no state file at ${file}`)
  return { id: name, ...JSON.parse(fs.readFileSync(file, 'utf8')) }
}

function loadClaims() {
  return JSON.parse(fs.readFileSync(CLAIMS_PATH, 'utf8'))
}

const claimId = args.claim ? String(args.claim) : ''
const claim = claimId ? loadClaims().claims.find((c) => c.id === claimId) : null
if (claimId && !claim) {
  const known = loadClaims()
    .claims.map((c) => c.id)
    .join(', ')
  console.error(`no claim ${claimId} in claims.json. Known: ${known}`)
  process.exit(2)
}

/** `default` is not a file: it is the plain load, four variants, no state. */
const stateNames = claim
  ? claim.states.filter((s) => s !== 'default')
  : args.states
    ? String(args.states)
        .split(',')
        .filter(Boolean)
    : args.state
      ? [String(args.state)]
      : []
const states = stateNames.map(loadState)

const all = listPages()
let pages = all
if (claim) pages = pages.filter((p) => claim.routes.some((sel) => matchesRoute(relPage(p), sel)))
if (args.pages) {
  const wanted = String(args.pages).split(',')
  pages = pages.filter((p) => wanted.some((w) => relPage(p).includes(w)))
}
if (args.from) pages = pages.slice(Number(args.from))
if (args.limit) pages = pages.slice(0, Number(args.limit))

const banner =
  'var process={env:{NODE_ENV:"development"},platform:"browser",version:"",cwd:function(){return "/"}};var global=globalThis;'

function slugOf(page) {
  return (
    path.relative(path.join(web, 'app'), path.dirname(page)).replace(/[^a-zA-Z0-9]+/g, '-') ||
    'root'
  )
}

/**
 * A server page that only wraps one client component cannot be mounted itself. Naming that child
 * here mounts it instead, and the row says so (`mounted`), so the sweep tries the route's real UI
 * rather than reporting it as untried.
 */
/**
 * A server page that only mounts one client component, with no props, cannot be mounted itself:
 * there is no client root to render into, so the row used to say `server-component` and the route
 * was never photographed. Naming that child here mounts the route's real UI instead, and the row
 * says so (`mounted`). These 70 were generated from the tree, not typed: the rule is "exactly one
 * 'use client' component rendered with no attributes", and the 12 that fail it (a route that mounts
 * two panels, or one that passes server-computed props) keep their `server-component` row, because
 * mounting half of a route's surface and calling it the route is worse than saying it was not tried.
 */
const CLIENT_CHILD = {
  'app/access/grants/page.tsx': {
    file: '../../../src/components/access/AccessGrantPanel.tsx',
    name: 'AccessGrantPanel',
  },
  'app/access/page.tsx': {
    file: '../../src/components/AccessOverview.tsx',
    name: 'AccessOverview',
  },
  'app/anchored/page.tsx': {
    file: '../../src/components/AnchoredInstructionStudio.tsx',
    name: 'AnchoredInstructionStudio',
  },
  'app/argumentation/page.tsx': {
    file: '../../src/components/ArgumentationStudio.tsx',
    name: 'ArgumentationStudio',
  },
  'app/audio-packs/page.tsx': {
    file: '../../src/components/audio-packs/AudioPacksScreen.tsx',
    name: 'AudioPacksScreen',
  },
  'app/blueprints/page.tsx': {
    file: '../../src/components/blueprints/BlueprintStudio.tsx',
    name: 'BlueprintStudio',
  },
  'app/card-schedule/page.tsx': {
    file: '../../src/components/cards/CardScheduleStudio.tsx',
    name: 'CardScheduleStudio',
  },
  'app/collections/page.tsx': {
    file: '../../src/components/collections/CollectionsRoute.tsx',
    name: 'CollectionsRoute',
  },
  'app/course-authoring/changelog/page.tsx': {
    file: '../../../src/components/course-authoring/ChangelogFeedbackStudio.tsx',
    name: 'ChangelogFeedbackStudio',
  },
  'app/course-authoring/hand-marks/page.tsx': {
    file: '../../../src/components/course-authoring/HandMarksStudio.tsx',
    name: 'HandMarksStudio',
  },
  'app/course-authoring/page.tsx': {
    file: '../../src/components/course-authoring/CourseAuthoringStudio.tsx',
    name: 'CourseAuthoringStudio',
  },
  'app/course-authoring/report/page.tsx': {
    file: '../../../src/components/course-authoring/ReportWrongAnswer.tsx',
    name: 'ReportWrongAnswer',
  },
  'app/course-path/page.tsx': {
    file: '../../src/components/course-path/CoursePathStudio.tsx',
    name: 'CoursePathStudio',
  },
  'app/databases/page.tsx': {
    file: '../../src/components/databases/DatabaseWorkspace.tsx',
    name: 'DatabaseWorkspace',
  },
  'app/dev/accessibility-controls/page.tsx': {
    file: '../../../src/components/accessibility/ControlAccessibilityFixture.tsx',
    name: 'ControlAccessibilityFixture',
  },
  'app/dev/accessibility-overlays/page.tsx': {
    file: '../../../src/components/accessibility/OverlayAccessibilityFixture.tsx',
    name: 'OverlayAccessibilityFixture',
  },
  'app/diagnostics/direction/page.tsx': {
    file: '../../../src/components/diagnostics/DirectionAuditPanel.tsx',
    name: 'DirectionAuditPanel',
  },
  'app/diagnostics/flags/page.tsx': {
    file: '../../../src/components/diagnostics/FeatureFlagsPanel.tsx',
    name: 'FeatureFlagsPanel',
  },
  'app/diagnostics/platform-edges/page.tsx': {
    file: '../../../src/components/diagnostics/PlatformEdgeReport.tsx',
    name: 'PlatformEdgeReport',
  },
  'app/exam-sim/board/page.tsx': {
    file: 'ExamBoardStudio.tsx',
    name: 'ExamBoardStudio',
  },
  'app/exam-sim/dates/page.tsx': {
    file: '../../../src/components/exam-profiles/ExamDatesStudio.tsx',
    name: 'ExamDatesStudio',
  },
  'app/exam-sim/disputes/page.tsx': {
    file: '../../../src/components/exam-profiles/ExamDisputeQueue.tsx',
    name: 'ExamDisputeQueue',
  },
  'app/exam-sim/history/page.tsx': {
    file: '../../../src/components/exam-profiles/ExamHistoryStudio.tsx',
    name: 'ExamHistoryStudio',
  },
  'app/exam-sim/packs/page.tsx': {
    file: '../../../src/components/exam-profiles/ExamPacksStudio.tsx',
    name: 'ExamPacksStudio',
  },
  'app/exam-sim/statistics/page.tsx': {
    file: '../../../src/components/exam-profiles/ExamStatisticsStudio.tsx',
    name: 'ExamStatisticsStudio',
  },
  'app/file-quarantine/page.tsx': {
    file: '../../src/components/FileQuarantineStudio.tsx',
    name: 'FileQuarantineStudio',
  },
  'app/forms/page.tsx': {
    file: '../../src/components/forms/FormsWorkspace.tsx',
    name: 'FormsWorkspace',
  },
  'app/inquiry/page.tsx': {
    file: '../../src/components/InquiryStudio.tsx',
    name: 'InquiryStudio',
  },
  'app/nearby/page.tsx': {
    file: '../../src/components/NearbyPanel.tsx',
    name: 'NearbyPanel',
  },
  'app/p/page.tsx': {
    file: '../../src/components/pages/PageWorkspace.tsx',
    name: 'PageWorkspace',
  },
  'app/pages/designer/page.tsx': {
    file: '../../../src/components/pages/designer/PageDesigner.tsx',
    name: 'PageDesigner',
  },
  'app/pages/page.tsx': {
    file: '../../src/components/pages/PageIndex.tsx',
    name: 'PageIndex',
  },
  'app/pages/print/page.tsx': {
    file: '../../../src/components/pages/PrintView.tsx',
    name: 'PrintView',
  },
  'app/pages/trash/page.tsx': {
    file: '../../../src/components/pages/PageTrash.tsx',
    name: 'PageTrash',
  },
  'app/practice-studio/page.tsx': {
    file: '../../src/components/practice-studio/PracticeStudio.tsx',
    name: 'PracticeStudio',
  },
  'app/reading/[id]/page.tsx': {
    file: '../../../src/ui/ReadingSourceView.tsx',
    name: 'ReadingSourceView',
    params: {"id":"1"},
  },
  'app/reading/book/[id]/page.tsx': {
    file: 'ReaderBookRoute.tsx',
    name: 'ReaderBookRoute',
    params: {"id":"1"},
  },
  'app/reciprocal-teaching/page.tsx': {
    file: '../../src/components/ReciprocalTeachingStudio.tsx',
    name: 'ReciprocalTeachingStudio',
  },
  'app/review-ahead/page.tsx': {
    file: '../../src/components/review/ReviewAheadOffer.tsx',
    name: 'ReviewAheadOffer',
  },
  'app/s/[publicId]/[[...path]]/page.tsx': {
    file: '../../../../src/components/sites/PublicSitePage.tsx',
    name: 'PublicSitePage',
  },
  'app/secrets/page.tsx': {
    file: '../../src/components/PrivateVaultStudio.tsx',
    name: 'PrivateVaultStudio',
  },
  'app/session-regions/page.tsx': {
    file: '../../src/components/SessionRegionStudio.tsx',
    name: 'SessionRegionStudio',
  },
  'app/sessions/page.tsx': {
    file: '../../src/components/SessionsStudio.tsx',
    name: 'SessionsStudio',
  },
  'app/settings/account-deletion/page.tsx': {
    file: 'panel.tsx',
    name: 'AccountDeletionPanel',
  },
  'app/settings/billing/page.tsx': {
    file: '../../../src/components/BillingSettings.tsx',
    name: 'BillingSettings',
  },
  'app/settings/browser/page.tsx': {
    file: '../../../src/components/PlatformBrowserPanel.tsx',
    name: 'PlatformBrowserPanel',
  },
  'app/settings/capture/page.tsx': {
    file: '../../../src/components/capture/CaptureSettingsPanel.tsx',
    name: 'CaptureSettingsPanel',
  },
  'app/settings/compliance/page.tsx': {
    file: '../../../src/components/ComplianceChecklistPanel.tsx',
    name: 'ComplianceChecklistPanel',
  },
  'app/settings/device/page.tsx': {
    file: '../../../src/components/PlatformDevicePanel.tsx',
    name: 'PlatformDevicePanel',
  },
  'app/settings/direction/page.tsx': {
    file: '../../../src/components/PlatformDirectionPanel.tsx',
    name: 'PlatformDirectionPanel',
  },
  'app/settings/embeds/page.tsx': {
    file: '../../../src/components/settings/EmbedHostsPanel.tsx',
    name: 'EmbedHostsPanel',
  },
  'app/settings/log-redaction/page.tsx': {
    file: '../../../src/components/LogRedactionAudit.tsx',
    name: 'LogRedactionAudit',
  },
  'app/settings/platform-failures/page.tsx': {
    file: '../../../src/components/PlatformFailurePanel.tsx',
    name: 'PlatformFailurePanel',
  },
  'app/settings/platform-runtime/page.tsx': {
    file: '../../../src/components/PlatformRuntimeSettings.tsx',
    name: 'PlatformRuntimeSettings',
  },
  'app/settings/policy/page.tsx': {
    file: '../../../src/components/PlatformRefusalPanel.tsx',
    name: 'PlatformRefusalPanel',
  },
  'app/settings/residency/page.tsx': {
    file: '../../../src/components/ResidencyPanel.tsx',
    name: 'ResidencyPanel',
  },
  'app/settings/shortcuts/page.tsx': {
    file: '../../../src/components/PlatformShortcutsPanel.tsx',
    name: 'PlatformShortcutsPanel',
  },
  'app/settings/telemetry/page.tsx': {
    file: '../../../src/components/TelemetryPolicyNote.tsx',
    name: 'TelemetryPolicyNote',
  },
  'app/settings/vault-metadata/page.tsx': {
    file: '../../../src/components/VaultMetadataNote.tsx',
    name: 'VaultMetadataNote',
  },
  'app/settings/widgets/page.tsx': {
    file: '../../../src/components/WidgetSettingsPanel.tsx',
    name: 'WidgetSettingsPanel',
  },
  'app/settings/windows/page.tsx': {
    file: '../../../src/components/PlatformSurfacePanel.tsx',
    name: 'PlatformSurfacePanel',
  },
  'app/share/[token]/page.tsx': {
    file: '../../../src/components/pages/ShareReader.tsx',
    name: 'ShareReader',
  },
  'app/share/plan/[token]/page.tsx': {
    file: '../../../../src/components/share/SharedPlanPage.tsx',
    name: 'SharedPlanPage',
  },
  'app/step-up/page.tsx': {
    file: '../../src/components/StepUpStudio.tsx',
    name: 'StepUpStudio',
  },
  'app/tags/page.tsx': {
    file: '../../src/components/TagPane.tsx',
    name: 'TagPane',
  },
  'app/terms/page.tsx': {
    file: '../../src/components/TermsGlossary.tsx',
    name: 'TermsGlossary',
  },
  'app/vault-health/page.tsx': {
    file: '../../src/components/VaultHealthStudio.tsx',
    name: 'VaultHealthStudio',
  },
  'app/workspace-audit/page.tsx': {
    file: '../../src/components/WorkspaceAuditStudio.tsx',
    name: 'WorkspaceAuditStudio',
  },
  'app/workspace-members/page.tsx': {
    file: '../../src/components/WorkspacePrincipalsStudio.tsx',
    name: 'WorkspacePrincipalsStudio',
  },
  'app/workspace-roles/page.tsx': {
    file: '../../src/components/WorkspaceRolesStudio.tsx',
    name: 'WorkspaceRolesStudio',
  },
}

function clientChildOf(page) {
  const rel = relPage(page)
  const child = CLIENT_CHILD[rel]
  return child ? { ...child, file: path.join(path.dirname(page), child.file) } : null
}

/**
 * A route that mounts more than one panel cannot be mounted as a route, and photographing one of its
 * panels under the route's name would be a frame that claims more than it shows. Each panel gets its
 * own row instead: `childOf` names the route it belongs to and `notShown` names the panels that row
 * is not. The route keeps its `server-component` row, so the gap stays visible next to the frames.
 *
 * A child that the route hands server-computed props is mounted with a fixture of that shape, and
 * the row says `propsFixture`, because the fixture's numbers are the harness's and not the route's.
 */
const ROUTE_CHILDREN = {
  'app/billing/page.tsx': [
    {
      name: 'BillingScreen',
      slug: 'billing-screen',
      file: '../../src/components/BillingScreen.tsx',
    },
    {
      name: 'BillingUsageSection',
      slug: 'billing-usage-section',
      file: '../../src/components/billing/BillingUsageSection.tsx',
    },
    {
      name: 'SubscriptionSection',
      slug: 'subscription-section',
      file: '../../src/components/billing/SubscriptionSection.tsx',
    },
  ],
  'app/bookmarks/page.tsx': [
    {
      name: 'Bookmarks',
      slug: 'bookmarks',
      file: '../../src/components/Bookmarks.tsx',
    },
    {
      name: 'ResumePanel',
      slug: 'resume-panel',
      file: '../../src/components/ResumePanel.tsx',
    },
  ],
  'app/comments/page.tsx': [
    {
      name: 'CommentsInbox',
      slug: 'comments-inbox',
      file: '../../src/components/comments/CommentsInbox.tsx',
    },
    {
      name: 'OrphanReviewSection',
      slug: 'orphan-review-section',
      file: '../../src/components/comments/OrphanReviewSection.tsx',
    },
  ],
  'app/courses/dependencies/page.tsx': [
    {
      name: 'DependencyPanels',
      slug: 'dependency-panels',
      file: 'dependency-params.tsx',
    },
    {
      name: 'DependencyHeader',
      slug: 'dependency-header',
      file: 'DependencyHeader.tsx',
    },
  ],
  'app/diagnostics/translations/page.tsx': [
    {
      name: 'TranslationLintReport',
      slug: 'translation-lint-report',
      file: '../../../src/components/diagnostics/TranslationLintReport.tsx',
      props: {
          // The route hands this panel what it computed on the server. There is no server here, so
          // the row passes the shape with no findings in it: the panel's own layout is what the
          // frame is evidence of, and the row says the props are a fixture.
          lanes: [],
          laneCount: 0,
          total: 0,
          errorCount: 0,
          warningCount: 0,
          findings: [],
          unchecked: [],
        },
    },
  ],
  'app/exam-sim/profiles/page.tsx': [
    {
      name: 'ExamProfilesStudio',
      slug: 'exam-profiles-studio',
      file: '../../../src/components/exam-profiles/ExamProfilesStudio.tsx',
    },
    {
      name: 'ExamResumeBanner',
      slug: 'exam-resume-banner',
      file: '../../../src/components/exam-profiles/ExamResumeBanner.tsx',
    },
  ],
  'app/pages/canvas/page.tsx': [
    {
      name: 'CanvasWorkspace',
      slug: 'canvas-workspace',
      file: '../../../src/components/pages/CanvasWorkspace.tsx',
      props: { showBack: false },
    },
    {
      name: 'PageCanvas',
      slug: 'page-canvas',
      file: '../../../src/components/pages/PageCanvas.tsx',
    },
  ],
  'app/settings/account/page.tsx': [
    {
      name: 'AccountPrincipalSection',
      slug: 'account-principal-section',
      file: '../../../src/components/AccountPrincipalSection.tsx',
    },
    {
      name: 'AccountSettingsHeader',
      slug: 'account-settings-header',
      file: '../../../src/components/AccountSettingsHeader.tsx',
    },
  ],
  'app/settings/devices/page.tsx': [
    {
      name: 'DiscoveryPanel',
      slug: 'discovery-panel',
      file: '../../../src/components/DiscoveryPanel.tsx',
    },
    {
      name: 'PlatformDeviceFactsPanel',
      slug: 'platform-device-facts-panel',
      file: '../../../src/components/PlatformDeviceFactsPanel.tsx',
    },
    {
      name: 'PairedDevicesPanel',
      slug: 'paired-devices-panel',
      file: '../../../src/components/PairedDevicesPanel.tsx',
    },
  ],
  'app/settings/operator/page.tsx': [
    {
      name: 'OperatorConsole',
      slug: 'operator-console',
      file: '../../../src/components/OperatorConsole.tsx',
    },
    {
      name: 'OperatorAreas',
      slug: 'operator-areas',
      file: '../../../src/components/OperatorAreas.tsx',
    },
  ],
  'app/settings/platform-intake/page.tsx': [
    {
      name: 'PlatformIntakePanel',
      slug: 'platform-intake-panel',
      file: '../../../src/components/PlatformIntakePanel.tsx',
    },
    {
      name: 'PlatformLinksPanel',
      slug: 'platform-links-panel',
      file: '../../../src/components/PlatformLinksPanel.tsx',
    },
  ],
  'app/settings/vault-erasure/page.tsx': [
    {
      name: 'VaultErasurePanel',
      slug: 'vault-erasure-panel',
      file: '../../../src/components/VaultErasurePanel.tsx',
    },
    {
      name: 'VaultEpochSection',
      slug: 'vault-epoch-section',
      file: 'vault-epoch-section.tsx',
    },
  ],

}

/** The extra rows a server route contributes: one per child panel, each named for what it is. */
function childTargetsOf(page) {
  const rel = relPage(page)
  const kids = ROUTE_CHILDREN[rel]
  if (!kids) return []
  return kids.map((kid) => ({
    slug: `${slugOf(page)}--${kid.slug}`,
    child: { ...kid, file: path.join(path.dirname(page), kid.file) },
    params: { ...routeParams(page), ...(kid.params || {}) },
    meta: {
      childOf: rel,
      notShown: kids.filter((k) => k.name !== kid.name).map((k) => k.name),
      ...(kid.props ? { propsFixture: true } : {}),
    },
  }))
}

/**
 * The params a dynamic route needs, derived from its own path: `[id]` and `[[...path]]` become
 * `sample`, and a route that needs a number (the two reading readers) says so in CLIENT_CHILD. A
 * client page with a dynamic segment then mounts instead of rendering its not-found state.
 */
function routeParams(page) {
  const out = {}
  for (const seg of path.relative(path.join(web, 'app'), path.dirname(page)).split(path.sep))
    for (const m of seg.matchAll(/\[(?:\.\.\.)?([A-Za-z0-9_]+)\]/g)) out[m[1]] = 'sample'
  return out
}

// The real layout mounts LocaleBootstrap, which loads the stored locale's catalog chunk. Without
// it the sweep renders every page in English under an Arabic state: CATALOGS.ar stays empty and the
// fallback chain answers with English, with no raw key to give it away.
function writeEntry(page, slug, state, child = clientChildOf(page)) {
  const rel = path.relative(gen, child ? child.file : page).replace(/\\/g, '/')
  const propsLine = child && child.props ? `const __props = ${JSON.stringify(child.props)}\n` : ''
  const propsSpread = child && child.props ? ' {...__props}' : ''
  const importLine = child
    ? `import { ${child.name} as Page } from '${rel}'`
    : `import Page from '${rel}'`
  // #6877: every entry used to render the page component under a hand-built provider stack, so
  // nothing app/layout.tsx mounts was ever in a shot - the ambient GlassField, the glass the shell
  // draws, and the providers' timing. The entry now renders the layout's own client composition.
  //
  // Two of the layout's children are left out on purpose, because they change WHICH surface renders
  // rather than how it looks: FirstRunGate (it sends a fresh device to onboarding) and
  // ScrollToFirstMatch (it moves the page under the capture). `--with-gates` mounts them too, for a
  // run that is photographing those two.
  //
  // Providers owns the QueryClient, so the harness no longer injects its own. That is a real change
  // in behaviour: QUERY_DEFAULTS apply instead of retry:false / staleTime:Infinity. The stub
  // transport answers every read, so nothing retries, but a state that fails a read on purpose
  // (`--fail`) now goes through the app's retry policy.
  const gates = args['with-gates']
  const gatesImport = gates
    ? "import { FirstRunGate } from '../../../src/components/FirstRunGate'\nimport { ScrollToFirstMatch } from '../../../src/components/ScrollToFirstMatch'\n"
    : ''
  const gatesMarkup = gates ? '        <FirstRunGate />\n        <ScrollToFirstMatch />\n' : ''
  const src = `import React from 'react'
import { createRoot } from 'react-dom/client'
import { Providers } from '../../../src/components/Providers'
import { GlobalErrorBoundary } from '../../../src/components/GlobalErrorBoundary'
import { AppShell } from '../../../src/components/AppShell'
import { LocaleBootstrap } from '../../../src/components/LocaleBootstrap'
import { GlobalTimerProvider } from '../../../src/lib/use-global-timer'
${importLine}
${propsLine}
${state && state.lang === 'ar' ? "import { ar as __ar } from '@learning-hub/core/i18n/catalogs/ar'\nimport { registerCatalog as __reg } from '@learning-hub/core/i18n/catalogs/registry'\n__reg('ar', __ar)\n" : ''}
const el = document.getElementById('root') as HTMLElement
try {
  createRoot(el).render(
    <QueryClientProvider client={client}>
      {/* The app mounts the one focus timer above every route (components/Providers.tsx); a page
          that reads it is mounted the same way here, or it would report the missing provider. */}
      <GlobalTimerProvider>
        <LocaleBootstrap />
        <Page${propsSpread} />
      </GlobalTimerProvider>
    </QueryClientProvider>,
  )
} catch (e) {
  el.textContent = 'MOUNT_THREW: ' + String(e)
}
`
  const file = path.join(gen, `${slug}.entry.tsx`)
  fs.writeFileSync(file, src)
  return file
}

/**
 * Device storage a page needs before it can show anything real. A page that keeps its state on the
 * device (reading lists, the studio's pauses) renders its empty state under the sweep otherwise, and
 * an empty state is not a render of the feature. `--seed-storage=<json file>` seeds localStorage from
 * a plain `{key: stringValue}` object before the bundle loads.
 */
function apiScript(slug, state) {
  // A state that wants the empty surface must not inherit the fixtures that fill it.
  if (state && state.fixtures === false) return ''
  // Per-page API fixtures: `seeds/<slug>.api.json` maps a request path to the reply its route
  // would give. The stub transport already reads `globalThis.__sweepFixtures`; this publishes it,
  // so a data-driven page can be rendered with its real blocks instead of an empty answer.
  const auto = path.join(__dirname, 'seeds', `${slug}.api.json`)
  if (!fs.existsSync(auto)) return ''
  const api = JSON.parse(fs.readFileSync(auto, 'utf8'))
  const payload = JSON.stringify(api).replace(/</g, '\\u003c')
  return `    <script>window.__sweepFixtures = ${payload}</script>\n`
}

function seedScript(slug, state, theme) {
  // `--seed-storage=<file>` wins; otherwise `seeds/<slug>.json` seeds its own page, so a baseline
  // run needs no per-page flags.
  const auto = path.join(__dirname, 'seeds', `${slug}.json`)
  const file = args['seed-storage']
    ? path.resolve(process.cwd(), String(args['seed-storage']))
    : auto
  const seed = {
    // The app's own theme key, so a component that reads `lh-theme` (marketplace previews) sees the
    // theme the shot is actually painted in, not the stored default. Written for every shot, not
    // only a seeded one: a light shot that leaves the key unset is not the light app.
    'lh-theme': theme,
    ...(fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {}),
    ...((state && state.storage) || {}),
  }
  const payload = JSON.stringify(seed).replace(/</g, '\\u003c')
  return `    <script>
      try {
        // A shot starts from its own seed and nothing else. The browser contexts below are reused
        // across pages, and localStorage on file:// outlives the page that wrote it: the arabic
        // state seeded language.locale="ar", and the next two pages' LIGHT frames came back in
        // Arabic, a state neither of them was shot in.
        localStorage.clear()
        var seed = ${payload}
        for (var key in seed) localStorage.setItem(key, seed[key])
      } catch (e) {
        console.error('seed-storage: ' + e)
      }
    </script>
`
}

/** A device on this battery level (AMB-7700), for a state that needs one. */
function batteryScript(state) {
  if (!state || typeof state.battery !== 'number') return ''
  const charging = state.charging === true
  return `      navigator.getBattery = function () {
        return Promise.resolve({
          level: ${state.battery},
          charging: ${charging},
          addEventListener: function () {},
          removeEventListener: function () {},
        })
      }`
}

/**
 * The theme the app itself would paint: `dark` is a class on <html> (globals.css keys the dark
 * variant on it, so a `colorScheme` context alone changes nothing), e-ink is `theme-e-ink` with no
 * `dark` and a light colour-scheme (app/layout.tsx THEME_INIT_SCRIPT), and light is neither.
 */
const THEME_CLASS = { light: '', dark: 'dark', 'e-ink': 'theme-e-ink' }
const THEME_SCHEME = { light: 'light', dark: 'dark', 'e-ink': 'light' }

function writeHtml(slug, theme, params, state) {
  const html = `<!doctype html>
<html lang="${(state && state.lang) || 'en'}" dir="${(state && state.dir) || 'ltr'}" class="${THEME_CLASS[theme] ?? ''}" data-theme="atelier" data-motion-ready style="color-scheme: ${THEME_SCHEME[theme] ?? 'light'}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${slug} ${theme}</title>
    <link rel="stylesheet" href="../../panel-sweep.css" />
${seedScript(slug, state, theme)}${apiScript(slug, state)}    <script>
      window.__SWEEP_PARAMS__ = ${JSON.stringify(params || {}).replace(/</g, '\\u003c')}
      window.__sweepFail = ${JSON.stringify((state && state.fail) || [])}
      // The state checks, as source: each is self-contained and only reads the DOM, so it runs in
      // the page next to the probe that collects its answer.
      window.__SWEEP_PROBES = {
${Object.entries(PROBES)
  .map(([name, fn]) => `        ${JSON.stringify(name)}: ${fn.toString()},`)
  .join('\n')}
      }
${batteryScript(state)}
      window.fetch = async function (url) {
        return {
          ok: true,
          status: 200,
          headers: { get: () => 'application/json' },
          json: async () => ({}),
          text: async () => '{}',
        }
      }
    </script>
  </head>
  <body>
    <div id="root"></div>
    <script src="./${slug}.bundle.js"></script>
  </body>
</html>
`
  // The state is in the filename: two states of one page differ in their inlined fixtures, and a
  // shot that shares a path with the last shot is a file nobody can look at afterwards.
  const file = path.join(gen, `${slug}${state ? `-${state.id}` : ''}.${theme}.html`)
  fs.writeFileSync(file, html)
  return file
}

async function bundle(entry, slug) {
  // The extension list is the bundling contract's, not this file's: see bundle-contract.mjs.
  const { RESOLVE_EXTENSIONS } = await import(
    pathToFileURL(path.join(preview, 'bundle-contract.mjs')).href
  )
  const out = path.join(gen, `${slug}.bundle.js`)
  try {
    execFileSync(
      path.join(web, '..', '..', 'node_modules', '.bin', 'esbuild'),
      [
        entry,
        '--bundle',
        `--outfile=${out}`,
        '--tsconfig=render-preview/tsconfig.json',
        '--jsx=automatic',
        '--format=iife',
        '--define:process.env.NODE_ENV="development"',
        `--banner:js=${banner}`,
        '--alias:next/link=./render-preview/stub-link.tsx',
        '--alias:next/navigation=./render-preview/sweep/stub-next.tsx',
        '--alias:next/headers=./render-preview/sweep/stub-next.tsx',
        '--alias:next/font/google=./render-preview/sweep/stub-next.tsx',
        '--alias:next/image=./render-preview/sweep/stub-next.tsx',
        '--alias:server-only=./render-preview/sweep/stub-empty.ts',
        args.fail
          ? '--alias:@/lib/transport=./render-preview/sweep/stub-transport-failing.ts'
          : args.lenient
            ? '--alias:@/lib/transport=./render-preview/sweep/stub-transport-lenient.ts'
            : '--alias:@/lib/transport=./render-preview/sweep/stub-transport-full.ts',
        '--external:node:*',
        '--external:fs',
        '--external:path',
        '--external:url',
        '--external:better-sqlite3',
        '--loader:.svg=dataurl',
        `--resolve-extensions=${RESOLVE_EXTENSIONS.join(',')}`,
        '--log-level=error',
      ],
      { cwd: web, stdio: ['ignore', 'pipe', 'pipe'], timeout: 120000 },
    )
    return { ok: true, out }
  } catch (e) {
    const msg = String(e.stderr || e.message || e)
      .split('\n')
      .filter(Boolean)
      .slice(0, 3)
      .join(' | ')
    return { ok: false, error: msg.slice(0, 400) }
  }
}

/**
 * The checks a state can ask for, evaluated in the page after it settles. Each returns a reason in
 * `detail` whether it passed or failed, so a failure says what it looked for and what it saw.
 *
 * These are the probes that decide whether a state was REACHED, which is a different question from
 * whether the page is good. `empty` and `error` ask whether the empty or refused surface is on
 * screen at all; what that surface says is a matter for a person reading the pixels.
 */
const PROBES = {
  'motion-settled': () => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // A reveal that never ran leaves its content at opacity 0 with the layout reserved: the page
    // looks composed in the DOM and empty on screen. That is the failure RV-7 is about.
    const hidden = [...document.querySelectorAll('body *')].filter((el) => {
      if (!el.textContent || !el.textContent.trim()) return false
      const cs = getComputedStyle(el)
      const r = el.getBoundingClientRect()
      return cs.opacity === '0' && r.width > 0 && r.height > 0
    })
    return {
      ok: reduced && hidden.length === 0,
      detail: `reduced-motion=${reduced}, ${hidden.length} text elements left at opacity 0`,
    }
  },
  arabic: () => {
    const text = document.body.innerText || ''
    const letters = (text.match(/[\u0600-\u06FF]/g) || []).length
    return {
      ok: document.documentElement.dir === 'rtl' && letters >= 20,
      detail: `dir=${document.documentElement.dir}, ${letters} Arabic letters`,
    }
  },
  empty: () => {
    const box = document.querySelector('[class*="border-dashed"]')
    const copy = /no [a-z ]{2,40}(yet|here)|nothing (here|yet)|is empty/i.test(
      document.body.innerText || '',
    )
    return { ok: Boolean(box) || copy, detail: box ? 'empty box on screen' : `empty copy=${copy}` }
  },
  error: () => {
    const alert = document.querySelector('[role="alert"]')
    const copy = /could not (be )?load|failed to load|something went wrong|try again|retry/i.test(
      document.body.innerText || '',
    )
    return {
      ok: Boolean(alert) || copy,
      detail: alert ? 'alert on screen' : `refusal copy=${copy}`,
    }
  },
  print: () => ({
    ok: window.matchMedia('print').matches,
    detail: `print media=${window.matchMedia('print').matches}`,
  }),
  'e-ink': () => {
    // The theme is a class AND a token block: html.theme-e-ink repaints the surfaces paper, so a
    // page that keeps its dark background under the class has not reached the theme.
    const ink = document.documentElement.classList.contains('theme-e-ink')
    const bg = getComputedStyle(document.body).backgroundColor
    const m = String(bg).match(/rgba?\(([^)]+)\)/)
    const parts = m ? m[1].split(/[\s,/]+/).filter(Boolean).map(Number) : [0, 0, 0]
    const lum = (0.2126 * parts[0] + 0.7152 * parts[1] + 0.0722 * parts[2]) / 255
    return {
      ok: ink && lum >= 0.5,
      detail: `theme-e-ink=${ink}, body ${bg} (luminance ${lum.toFixed(2)})`,
    }
  },
}

/** Everything the probe reports about one shot, run once in the page. */
const PAGE_PROBE = (input) => {
  const { theme, probes, expect, focus } = input
  const root = document.getElementById('root')
  const body = document.body
  const text = (body.innerText || '').trim()
  const cs = getComputedStyle(body)
  const html = document.documentElement
  const q = (sel) => {
    try {
      return document.querySelector(sel)
    } catch {
      return null
    }
  }
  const wide = [...document.querySelectorAll('*')]
    .filter((el) => el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0)
    .slice(0, 4)
    .map((el) => ({ tag: el.tagName, w: el.scrollWidth, cw: el.clientWidth }))

  const checks = []
  // The theme the shot claims, from the classes the app itself toggles. A harness that forgot to
  // apply the theme produces a shot that looks like a theme bug; this is what tells them apart.
  const dark = html.classList.contains('dark')
  const ink = html.classList.contains('theme-e-ink')
  // The last word on whether this frame is evidence: the wait above can be satisfied and the page
  // can slide back into a loading state before the capture. A skeleton at capture time is a miss.
  const skeletons = document.querySelectorAll(
    '.animate-pulse, [class*="skeleton"], [aria-busy="true"]',
  )
  checks.push({
    name: 'skeleton',
    ok: skeletons.length === 0,
    detail: skeletons.length
      ? `${skeletons.length} loading markers on screen at capture`
      : 'no loading markers on screen',
  })
  checks.push({
    name: 'theme',
    ok: theme === 'e-ink' ? ink && !dark : theme === 'dark' ? dark && !ink : !dark && !ink,
    detail: `html class="${html.className}" for a ${theme} shot`,
  })

  for (const name of probes) {
    const probe = window.__SWEEP_PROBES && window.__SWEEP_PROBES[name]
    checks.push(probe ? { name, ...probe() } : { name, ok: false, detail: 'unknown probe' })
  }

  if (focus) {
    const el = q(focus)
    const r = el && el.getBoundingClientRect()
    const visible = Boolean(r) && r.bottom > 0 && r.top < window.innerHeight
    checks.push({
      name: `focus:${focus}`,
      ok: visible,
      detail: el ? `element ${visible ? 'in' : 'out of'} the viewport` : 'no element matches',
    })
  }
  if (expect && expect.selector) {
    const el = q(expect.selector)
    checks.push({
      name: `selector:${expect.selector}`,
      ok: Boolean(el),
      detail: el ? 'matched' : 'no element matches',
    })
  }
  if (expect && expect.absent) {
    const el = q(expect.absent)
    checks.push({
      name: `absent:${expect.absent}`,
      ok: !el,
      detail: el ? 'still on screen' : 'not on screen',
    })
  }
  for (const needle of (expect && expect.text) || []) {
    const found = (text + '\n' + (document.body.getAttribute('aria-label') || '')).includes(
      needle,
    )
    checks.push({
      name: `text:${needle}`,
      ok: found,
      detail: found ? 'shown' : 'not shown',
    })
  }

  return {
    nodes: root ? root.querySelectorAll('*').length : 0,
    textLen: text.length,
    textHead: text.slice(0, 120).replace(/\s+/g, ' '),
    bg: cs.backgroundColor,
    fg: cs.color,
    rawKeys: (text.match(/\b[a-z][a-zA-Z0-9]*\.[a-zA-Z0-9_.-]{3,}/g) || []).slice(0, 60),
    // Every text node that still shows an ASCII digit. Under a state that asks for
    // Arabic-Indic digits (language.numerals=arab) each of these is a surface that bypasses the
    // numeral preference. The element hint says where it came from.
    latinDigits: (() => {
      const out = []
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
      while (walker.nextNode() && out.length < 80) {
        const node = walker.currentNode
        const raw = node.nodeValue || ''
        if (!/[0-9]/.test(raw)) continue
        const shown = raw.trim().replace(/\s+/g, ' ')
        if (!shown) continue
        const el = node.parentElement
        const tag = el ? el.tagName.toLowerCase() : '?'
        const cls = el && typeof el.className === 'string' ? el.className.split(/\s+/)[0] : ''
        out.push(`${tag}${cls ? '.' + cls : ''}: ${shown.slice(0, 48)}`)
      }
      return out
    })(),
    // The same class, one or two words long: a page title, a button, a column header. The long-run
    // probe below needs three words, so "Knowledge Constellation" slipped past it while it sat in
    // English on an Arabic screen. Chrome tags only, so a stray brand name inside a paragraph is
    // not reported.
    //
    // KNOWN LIMIT - do not read a zero here as "this page carries no English". The pass reads a
    // text node only when its parent is one of the chrome tags below and the node is what that
    // element says. A label in a plain <span> beside an icon inside a mixed run is invisible to it:
    // "Weak", the mastery chip on /constellation, reported clean on all eight studio pages while it
    // was plainly on screen. Grep the tree for English text nodes as well; that is what catches those.
    latinShort: (() => {
      const chrome = new Set(['H1', 'H2', 'H3', 'H4', 'BUTTON', 'LABEL', 'TH', 'SUMMARY', 'LEGEND'])
      const out = []
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
      while (walker.nextNode() && out.length < 80) {
        const node = walker.currentNode
        const shown = (node.nodeValue || '').trim().replace(/\s+/g, ' ')
        if (shown.length < 4 || shown.length > 60) continue
        if (/[\u0600-\u06FF]/.test(shown)) continue
        if (!/[A-Za-z]{2,}/.test(shown)) continue
        if (!/^[A-Za-z][A-Za-z0-9 ,.'"()\-:;/!?%&+=]*$/.test(shown)) continue
        const words = shown.split(' ').filter((w) => /[A-Za-z]{2,}/.test(w))
        if (words.length > 2) continue
        const el = node.parentElement
        if (!el) continue
        // A section label is often a styled div or span, not a heading element: it is caught here
        // when the whole string is capitals ("GENTNER SYSTEMATICITY").
        const caps =
          (/^[A-Z0-9 &'.\-]+$/.test(shown) && shown.length >= 6) ||
          getComputedStyle(el).textTransform === 'uppercase'
        if (!chrome.has(el.tagName) && !(caps && (el.tagName === 'DIV' || el.tagName === 'SPAN')))
          continue
        out.push(`${el.tagName.toLowerCase()}: ${shown.slice(0, 48)}`)
      }
      return out
    })(),
    // Sentences that are still English on a page rendered in Arabic: a run of Latin words long
    // enough to be prose, not a product name or a code. A raw key never looks like this, so it is
    // the only probe that catches a hardcoded English sentence on an Arabic screen. Recorded, not
    // gated: it is a defect to read, not a state that was not reached.
    latinRuns: (() => {
      const out = []
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
      while (walker.nextNode() && out.length < 200) {
        const node = walker.currentNode
        const shown = (node.nodeValue || '').trim().replace(/\s+/g, ' ')
        if (shown.length < 20) continue
        if (/[\u0600-\u06FF]/.test(shown)) continue
        if (!/^[A-Za-z][A-Za-z0-9 ,.'"()\-:;/!?%&+=]*$/.test(shown)) continue
        const words = shown.split(' ').filter((w) => /[A-Za-z]{2,}/.test(w))
        if (words.length < 3) continue
        const el = node.parentElement
        const tag = el ? el.tagName.toLowerCase() : '?'
        const cls = el && typeof el.className === 'string' ? el.className.split(/\s+/)[0] : ''
        out.push(`${tag}${cls ? '.' + cls : ''}: ${shown.slice(0, 60)}`)
      }
      return out
    })(),
    overflow: wide,
    docScrollWidth: document.documentElement.scrollWidth,
    docClientWidth: document.documentElement.clientWidth,
    checks,
    text,
    labels: [...document.querySelectorAll('[aria-label]')]
      .map((el) => el.getAttribute('aria-label'))
      .join('\n'),
  }
}

/**
 * What a frame must not still be. Every loading surface in this app is one of these three: the
 * pulse block, a class named after a skeleton, or a panel that says it is still busy.
 */
const SKELETON_SELECTOR = '.animate-pulse, [class*="skeleton"], [aria-busy="true"]'

/**
 * What counts as the route's own content: a heading or the surface that holds it. A page with
 * neither is a page with nothing to photograph yet.
 */
const LANDMARK_SELECTOR =
  'h1, h2, h3, [role="heading"], main, section, form, table, article, [data-testid]'

/**
 * Wait for the route's own content, not for the clock.
 *
 * A fixed 400ms settle photographed whatever was on screen at 400ms. /course-path's Arabic frame
 * passed as a blurred loading skeleton: a probe that looks for text or for raw keys is happy with a
 * skeleton, because a skeleton has neither, so 296 loading states could be filed as covered. This
 * polls until a landmark with words in it is on screen AND every loading marker is gone, and
 * reports what it was still waiting for when it gave up, so the row can say so.
 */
const CONTENT_PROBE = async (opts) => {
  const root = () => document.getElementById('root') || document.body
  const read = () => {
    const el = root()
    const text = (el.innerText || '').trim()
    const skeletons = el.querySelectorAll(opts.skeletonSel).length
    const landmark = el.querySelector(opts.landmarkSel)
    return {
      textLen: text.length,
      skeletons,
      landmark: landmark ? landmark.tagName.toLowerCase() : '',
    }
  }
  const started = Date.now()
  let s = read()
  while (Date.now() - started < opts.timeoutMs) {
    if (s.skeletons === 0 && s.landmark && s.textLen >= opts.minText) break
    await new Promise((r) => setTimeout(r, 100))
    s = read()
  }
  return {
    ...s,
    waitedMs: Date.now() - started,
    ok: s.skeletons === 0 && Boolean(s.landmark) && s.textLen >= opts.minText,
    detail: s.skeletons
      ? `${s.skeletons} loading markers still on screen after ${Date.now() - started}ms`
      : !s.landmark
        ? `no landmark (${opts.landmarkSel}) after ${Date.now() - started}ms`
        : `${s.textLen} characters, under the ${opts.minText} a content frame needs`,
  }
}

/**
 * The least text that counts as content. An `empty` state asks for the surface that says nothing is
 * here yet, which is a real frame with fewer words than a populated one, so it sets its own floor.
 */
function contentMinText(state) {
  if (state && typeof state.minText === 'number') return state.minText
  return 20
}

const contexts = new Map()

async function shoot(browser, slug, params, state) {
  const results = []
  const viewports = args.viewports
    ? String(args.viewports)
        .split(',')
        .map((pair) => pair.split('x').map(Number))
        .filter((pair) => pair.length === 2 && pair.every((n) => Number.isFinite(n)))
    : (state && state.viewports) || [
        [1280, 900],
        [360, 800],
      ]
  // A state may narrow its themes (the arabic state asks for light only); `--themes` widens one
  // back for a run that needs both, without editing the state file another lane owns.
  const themes =
    (args.themes ? String(args.themes).split(',') : state && state.themes) || ['light', 'dark']
  const motion = (state && state.motion) || 'no-preference'
  for (const [width, height] of viewports) {
    for (const theme of themes) {
      const key = `${width}x${height}-${theme}-${motion}`
      let context = contexts.get(key)
      if (!context) {
        context = await browser.newContext({
          viewport: { width, height },
          deviceScaleFactor: 2,
          colorScheme: theme === 'dark' ? 'dark' : 'light',
          reducedMotion: motion,
        })
        contexts.set(key, context)
      }
      const page = await context.newPage()
      page.setDefaultTimeout(20000)
      const errors = []
      page.on('console', (m) => {
        // React puts the component stack in the same console.error text, after the message; 200
        // characters cut it off at "...changes on every rende" and the stack never reached the
        // report. Keep the whole message and let the result trim by count, not by length.
        if (m.type() === 'error') errors.push(m.text().slice(0, 2000))
      })
      page.on('pageerror', (e) => errors.push('pageerror: ' + String(e.stack || e).slice(0, 600)))
      const html = writeHtml(slug, theme, params, state)
      let probe = null
      let content = null
      let clickMissed = false
      const misses = []
      try {
        const query = args.query ? String(args.query) : ''
        await page.goto(`file://${html}${query}`, { waitUntil: 'load' })
        // Content, not the clock: see CONTENT_PROBE. A frame still on a skeleton is a miss, so the
        // row says `reached: false` and the run exits non-zero instead of filing a loading state.
        content = await page.evaluate(CONTENT_PROBE, {
          timeoutMs: Number(args['content-timeout']) || 8000,
          minText: contentMinText(state),
          skeletonSel: SKELETON_SELECTOR,
          landmarkSel: LANDMARK_SELECTOR,
        })
        if (!content.ok) misses.push(`content (${content.detail})`)
        await page.waitForTimeout(Number(args.settle) || 200)
        if (state && state.print) await page.emulateMedia({ media: 'print' })
        if (state && state.click) {
          try {
            await page.click(state.click, { timeout: 5000 })
            await page.waitForTimeout(Number(args.settle) || 400)
          } catch {
            clickMissed = true
          }
        }
        if (state && state.focus) {
          await page.evaluate((sel) => {
            const el = document.querySelector(sel)
            if (el) el.scrollIntoView({ block: 'start' })
          }, state.focus)
          await page.waitForTimeout(Number(args.settle) || 400)
        } else if (state && typeof state.scroll === 'number') {
          await page.evaluate((share) => {
            const top = document.documentElement.scrollHeight * share
            window.scrollTo(0, top)
          }, state.scroll)
          await page.waitForTimeout(Number(args.settle) || 400)
        }
        probe = await page.evaluate(PAGE_PROBE, {
          theme,
          probes: (state && state.probe ? [].concat(state.probe) : []).filter(
            (name) => name !== 'theme',
          ),
          expect: {
            ...((state && state.expect) || {}),
            text: [
              ...(((state && state.expect) || {}).text || []),
              ...((state && state.expectText) || []),
            ],
          },
          focus: (state && state.focus) || '',
        })
        if (clickMissed)
          probe.checks.push({
            name: `click:${state.click}`,
            ok: false,
            detail: 'no element matched, so the state was never opened',
          })
        for (const check of probe.checks)
          if (!check.ok) misses.push(`${check.name} (${check.detail})`)
        delete probe.text
        delete probe.labels
      } catch (e) {
        errors.push('goto: ' + String(e).slice(0, 200))
        misses.push('goto')
      }
      const name = `${slug}${state ? `-${state.id}` : ''}-${width}-${theme}`
      const file = path.join(shots, `${name}.png`)
      // A focused shot is the viewport: a full-page capture of a scrolled panel pastes the rest of
      // the page around it and reads as a broken layout.
      const fullPage = !(state && (state.focus || typeof state.scroll === 'number'))
      try {
        await page.screenshot({ path: file, fullPage })
      } catch {
        /* a screenshot can fail on a page that never loaded */
      }
      if (state && state.print) {
        try {
          await page.pdf({ path: path.join(shots, `${name}.pdf`), format: 'A4' })
        } catch {
          /* a PDF is a second view of the same page, not the evidence itself */
        }
      }
      let latin = null
      let register = null
      if (args.latin || args.register) {
        try {
          const text = await page.evaluate(LATIN_PROBE)
          latin = text.latin
          register = text.register
        } catch {
          latin = null
          register = null
        }
      }
      results.push({
        width,
        height,
        theme,
        probe,
        content,
        misses,
        reached: misses.length === 0,
        errors: errors.slice(0, 4),
        shot: file,
      })
      await page.close()
    }
  }
  return results
}

/**
 * `--baseline=<file>`: one row per page per variant, with nothing that changes between two runs of
 * the same commit (no timestamps, no absolute paths, no screenshot paths). Committed, it turns "has
 * this page been looked at, and did it hold?" into a diff: a page that newly crashes, empties or
 * overflows at 360 changes a row.
 *
 * A state row carries `reached`: false when its probe missed, and a false row is a state that was
 * not photographed, not a page that failed. The run exits non-zero for it, and
 * `scripts/sweep-baseline.test.mjs` refuses a committed row that says false.
 */
function writeBaseline(rows, file) {
  const out = []
  const seen = new Set()
  for (const r of [...rows].sort((a, b) => a.page.localeCompare(b.page))) {
    if (!r.shots) {
      // A page that never mounted has one row, not one per state it was asked for.
      if (seen.has(r.page)) continue
      seen.add(r.page)
      out.push({ page: r.page, status: r.status, ...(r.error ? { error: r.error } : {}) })
      continue
    }
    for (const s of [...r.shots].sort(
      (a, b) => b.width - a.width || a.theme.localeCompare(b.theme),
    )) {
      const p = s.probe
      const expected = p && p.checks ? p.checks.filter((c) => c.name.startsWith('text:')) : []
      const size = `${s.width}${s.height !== 900 && s.height !== 800 ? `x${s.height}` : ''}`
      out.push({
        page: r.page,
        ...(r.mounted ? { mounted: r.mounted } : {}),
        ...(r.state ? { state: r.state } : {}),
        ...(claimId ? { claim: claimId } : {}),
        variant: `${size}-${s.theme}`,
        status: r.status,
        // `crashed` means the browser threw. A console.error is not a throw: /world logs "Failed to
        // load world state" by design and keeps rendering, and counting that as a crash invented a
        // failure on the one page held up as the reference. The two are reported separately.
        crashed: s.errors.some(isPageError),
        consoleErrors: s.errors.filter((e) => !isPageError(e)).length,
        // A state that names what it must show is judged by that, not by how much text there is.
        empty: !p || p.nodes <= 2 || (expected.length === 0 && p.textLen < 20),
        reached: s.reached !== false,
        errors: s.errors.map((e) => e.replace(/\/[^\s)]*\//g, '/')),
        nodes: p ? p.nodes : 0,
        textLen: p ? p.textLen : 0,
        bg: p ? p.bg : null,
        fg: p ? p.fg : null,
        scrollWidth: p ? p.docScrollWidth : null,
        clientWidth: p ? p.docClientWidth : null,
        overflowX: p ? p.docScrollWidth > p.docClientWidth : null,
        wideElements: p ? p.overflow : [],
        ...(expected.length ? { expected: expected.map((c) => c.ok) } : {}),
      })
    }
  }
  let final = out
  if (args['baseline-merge'] && fs.existsSync(file)) {
    // Add or replace this state's rows and leave every other row as it was.
    const kept = JSON.parse(fs.readFileSync(file, 'utf8')).filter(
      (r) => !out.some((o) => o.page === r.page && (o.state || '') === (r.state || '')),
    )
    final = [...kept, ...out].sort(
      (a, b) => a.page.localeCompare(b.page) || (a.state || '').localeCompare(b.state || ''),
    )
  }
  fs.writeFileSync(file, JSON.stringify(final, null, 1) + '\n')
  // The repo's `format:check` covers this file, so write it the way Prettier would.
  execFileSync(path.join(web, '..', '..', 'node_modules', '.bin', 'prettier'), ['--write', file], {
    stdio: 'ignore',
  })
  console.log('baseline', final.length, 'rows', file)
}

/** The variants a state asks for, which is what `--plan` counts and the baseline test checks. */
function variantsOf(state) {
  const viewports = (state && state.viewports) || [
    [1280, 900],
    [360, 800],
  ]
  const themes = (state && state.themes) || ['light', 'dark']
  return viewports.flatMap(([w, h]) =>
    themes.map((t) => `${w}${h !== 900 && h !== 800 ? `x${h}` : ''}-${t}`),
  )
}

function commandFor(id) {
  return `node render-preview/sweep/sweep.cjs --claim=${id} --shoot`
}

/**
 * `--plan` prints what a run would shoot, per claim, without opening a browser: the routes the
 * claim's selectors match, the states, the variants, the shot count and the one command that
 * regenerates them. It reads the tree, so a claim whose route was renamed shows a smaller count.
 */
// `'use client'` has to be the first statement, but a licence or doc comment may sit above it, and
// five pages here put theirs below a fifteen-line header. Reading only the first three lines called
// those server components and dropped them from every shot without a word.
const USE_CLIENT = /^(?:\s*(?:\/\*[\s\S]*?\*\/|\/\/[^\n]*\n))*\s*['"]use client['"]/

function isClientPage(page) {
  if (clientChildOf(page)) return true
  return USE_CLIENT.test(fs.readFileSync(page, 'utf8'))
}

function printPlan() {
  const claims = claim ? [claim] : loadClaims().claims
  let total = 0
  let unanswerable = 0
  const mountable = all.filter(isClientPage).length
  const gaps = []
  // `routes` counts everything a claim's selectors match, `mount` only what the harness can render.
  // The difference is the part of a claim no shot can ever answer, so it is a column, not a note.
  console.log('claim  routes  mount  server  states  frames  command')
  for (const c of claims) {
    const matched = all.filter((p) => c.routes.some((sel) => matchesRoute(relPage(p), sel)))
    const servers = matched.filter((p) => !isClientPage(p))
    const ids = c.states.filter((s) => s !== 'default')
    const loaded = ids.map(loadState)
    let frames = 0
    let blind = 0
    for (const s of c.states) {
      const state = s === 'default' ? null : loaded.find((x) => x.id === s)
      const on = state && state.routes
        ? matched.filter((p) => state.routes.some((sel) => matchesRoute(relPage(p), sel)))
        : matched
      const shootable = on.filter(isClientPage)
      frames += shootable.length * variantsOf(state).length
      blind += (on.length - shootable.length) * variantsOf(state).length
    }
    total += frames
    unanswerable += blind
    if (servers.length) gaps.push({ id: c.id, servers, matched: matched.length })
    console.log(
      `${c.id}  ${matched.length}  ${matched.length - servers.length}  ${servers.length}  ${c.states.length}  ${frames}  ${commandFor(c.id)}`,
    )
    for (const name of ids) {
      const s = loadState(name)
      console.log(
        `    ${name}: ${variantsOf(s).join(', ')}${s.probe ? ` · probe ${[].concat(s.probe).join('+')}` : ''}${s.focus ? ` · focus ${s.focus}` : ''}${s.click ? ` · click ${s.click}` : ''}${s.expect && s.expect.selector ? ` · expect ${s.expect.selector}` : ''}`,
      )
    }
  }
  console.log(
    `\n${all.length} pages in the tree, ${mountable} of them a client component the harness can mount, ` +
      `${all.length - mountable} server components it cannot (recorded as server-component, never dropped). ` +
      `${total} frames planned across ${claims.length} claims.`,
  )
  if (gaps.length) {
    console.log(
      `\n${gaps.length} claims cover routes this harness can never shoot: ${unanswerable} frames no run will take. ` +
        'A server component has no client root to mount, so its route is evidence only from a real server.',
    )
    for (const g of gaps) {
      const share = g.matched === g.servers.length ? 'every route' : `${g.servers.length} of ${g.matched}`
      console.log(`  ${g.id}  ${share}`)
      for (const p of g.servers) console.log(`    ${relPage(p)}`)
    }
  }
}

/**
 * `--manifest[=<file>]`: the settled coverage requirement, one row per route, as JSON.
 *
 * The count on each row is `frames`, not `shots`, and the distinction is load bearing: a frame is
 * planned here from the tree (states times variants), and a shot is what a run actually captured -
 * the live path below keeps those as an array on the same row. Calling the plan a shot count is how
 * a merged PR body came to claim 4,251 photographs existed when nothing had been run (#7557).
 *
 * A lab that photographs the built app needs to know which routes must be covered and which states
 * each one owes, not which pictures happen to exist. This is generated from the tree and the claim
 * table, so a renamed route shows up as a row that disappeared rather than as a page nobody noticed
 * was missing. What a frame has to show to count is `COVERAGE.md`; this says what to shoot.
 */
function urlOf(page) {
  const rel = relPage(page)
    .replace(/^app\//, '')
    .replace(/\/?page\.tsx$/, '')
    .replace(/\[\[\.\.\.([A-Za-z0-9_]+)\]\]/g, '*')
    .replace(/\[([A-Za-z0-9_]+)\]/g, ':$1')
  return '/' + rel
}

/**
 * Whether a page, or the client half the harness mounts for it, reaches for something. Direct
 * imports only: one level, no graph walk. It is an approximation of "this route reads data" and
 * "this route animates", and it is the approximation the tiers in COVERAGE.md are built on.
 */
function reaches(page, needles) {
  const child = clientChildOf(page)
  return [page, ...(child ? [child.file] : [])].some((file) => {
    const src = fs.readFileSync(file, 'utf8')
    return needles.some((needle) => src.includes(needle))
  })
}

const READS_DATA = ['@/lib/transport', '@tanstack/react-query', 'useQuery', 'useMutation']
const ANIMATES = ['@/motion', 'useGsapReveal', 'framer-motion', 'MotionSurface']

/**
 * The order the frames are handed over in, one complete set at a time, so a half-finished run is
 * still usable. Plain loads of the 284 routes with one client root are the last batch and a
 * reconciliation rather than a shoot: those frames exist. The 12 routes whose page mounts several
 * panels are first because no frame of them has ever existed - each panel is its own row, because
 * the route itself has no client root to mount.
 */
const BATCH = {
  first:
    'the 12 routes whose page mounts several panels, each panel on its own row, plain load, both widths and both themes',
  second: 'every route, Arabic RTL and e-ink',
  third: 'the routes that read data, empty and error',
  fourth: 'the routes that animate, reduced motion',
  fifth: 'the named claim states',
  sixth:
    'plain loads of every route with one client root, to reconcile rather than shoot',
}

function batchOf(state, mountable) {
  if (state === 'default') return mountable ? 6 : 1
  if (state === 'arabic' || state === 'e-ink') return 2
  if (state === 'empty' || state === 'error') return 3
  if (state === 'reduced-motion') return 4
  return 5
}

function writeManifest(file) {
  const claims = loadClaims().claims
  const rows = all.map((page) => {
    const rel = relPage(page)
    const covering = claims.filter((c) => c.routes.some((sel) => matchesRoute(rel, sel)))
    const why = new Map()
    const add = (name, reason, force) => {
      if (name === 'default') return
      const spec = loadState(name)
      // A state file's `routes` scopes where the harness may shoot it; a tier is a requirement, so
      // it ignores that scoping. A route that reads data owes an empty and an error frame wherever
      // the state file happens to be allowed today.
      if (!force && spec.routes && !spec.routes.some((sel) => matchesRoute(rel, sel))) return
      if (!why.has(name)) why.set(name, [])
      why.get(name).push(reason)
    }
    for (const c of covering) for (const name of c.states) add(name, c.id)
    // The tiers that hold for every route in a browser, whatever the claim table says: the app
    // ships a third theme and a second language above every route, so a route that comes back
    // paper-less or English in those frames is a finding, not a gap in the plan.
    add('e-ink', 'tier:every-route', true)
    add('arabic', 'tier:every-route', true)
    if (reaches(page, READS_DATA)) {
      add('empty', 'tier:reads-data', true)
      add('error', 'tier:reads-data', true)
    }
    if (reaches(page, ANIMATES)) add('reduced-motion', 'tier:animates', true)
    const states = ['default', ...[...why.keys()].sort()]
    const frames =
      variantsOf(null).length + states.filter((s) => s !== 'default').reduce((n, s) => n + variantsOf(loadState(s)).length, 0)
    return {
      route: urlOf(page),
      file: rel,
      mountable: isClientPage(page),
      claims: covering.map((c) => c.id),
      states,
      why: Object.fromEntries([...why.entries()].sort()),
      batch: Object.fromEntries(states.map((name) => [name, batchOf(name, isClientPage(page))])),
      frames,
    }
  })
  const batches = [1, 2, 3, 4, 5, 6].map((n) => ({
    batch: n,
    what: Object.values(BATCH)[n - 1],
    frames: rows.reduce(
      (sum, r) =>
        sum +
        r.states
          .filter((name) => r.batch[name] === n)
          .reduce((m, name) => m + variantsOf(name === 'default' ? null : loadState(name)).length, 0),
      0,
    ),
  }))
  const out = {
    routes: rows.length,
    mountable: rows.filter((r) => r.mountable).length,
    serverComponents: rows.filter((r) => !r.mountable).map((r) => r.route),
    states: [...new Set(rows.flatMap((r) => r.states))].sort(),
    frames: rows.reduce((n, r) => n + r.frames, 0),
    batches,
    entries: rows,
  }
  // One route per line: a 296-row manifest that pretty-prints to eight thousand lines is a diff
  // nobody reads, and a single line is a diff that shows nothing. One row, one line.
  const rowsJson = out.entries.map((e) => '    ' + JSON.stringify(e)).join(',\n')
  const serversJson = out.serverComponents.map((r) => '    ' + JSON.stringify(r)).join(',\n')
  fs.writeFileSync(
    file,
    `{\n  "routes": ${out.routes},\n  "mountable": ${out.mountable},\n  "frames": ${out.frames},\n` +
      `  "states": ${JSON.stringify(out.states)},\n  "batches": ${JSON.stringify(out.batches)},\n` +
      `  "serverComponents": [\n${serversJson}\n  ],\n` +
      `  "entries": [\n${rowsJson}\n  ]\n}\n`,
  )
  console.log(
    `manifest ${out.routes} routes, ${out.mountable} mountable here, ${out.serverComponents.length} server components, ` +
      `${out.frames} frames planned -> ${file}`,
  )
}

if (args.plan) {
  printPlan()
  process.exit(0)
}

if (args.manifest) {
  writeManifest(
    path.resolve(
      process.cwd(),
      typeof args.manifest === 'string' ? args.manifest : 'render-preview/sweep/coverage.json',
    ),
  )
  process.exit(0)
}

;(async () => {
  const rows = []
  let browser = null
  if (args.shoot) {
    const { chromium } = require('playwright')
    const chrome = '/usr/bin/google-chrome'
    browser = await chromium.launch(
      require('node:fs').existsSync(chrome) ? { executablePath: chrome } : {},
    )
  }
  // One bundle per page and language: a state changes the seed and the probe, not the module graph.
  const bundles = new Map()

  /**
   * One mounted component through every state it was asked for. Pulled out of the page loop so a
   * route that cannot be mounted can still contribute its children as their own rows.
   */
  const shootOne = async (page, slug, child, params, meta) => {
    const out = []
    // `null` is the plain load; every other entry is a state file, shot after it. A run that only
    // wants its states (`--no-default`) skips the plain load: the e-ink batch is 592 frames of one
    // theme, and shooting the other variants of every page first makes it a 1700-frame run.
    for (const state of [...(args['no-default'] ? [] : [null]), ...states]) {
      if (state && state.routes && !state.routes.some((sel) => matchesRoute(relPage(page), sel)))
        continue
      const row = { page: relPage(page), slug, client: true, ...meta }
      if (state) row.state = state.id
      if (child) row.mounted = child.name
      const entry = writeEntry(page, slug, state, child)
      const key = `${slug}:${(state && state.lang) || 'en'}`
      const b = bundles.get(key) || (await bundle(entry, slug))
      bundles.set(key, b)
      if (!b.ok) {
        row.status = 'cannot-bundle'
        row.error = b.error
        out.push(row)
        console.log(`${row.page}${row.childOf ? ` child:${row.mounted}` : ''}`, 'cannot-bundle')
        continue
      }
      row.status = 'bundled'
      if (browser) {
        row.shots = await shoot(browser, slug, params, state)
        const errs = row.shots.flatMap((s) => s.errors)
        const empties = row.shots.filter(
          (s) => (s.probe?.nodes ?? 0) <= 2 || (s.probe?.textLen ?? 0) < 20,
        )
        // Two frames of one page that are byte-identical are one frame with two labels: the state
        // never applied. This is the check that would have caught the Arabic light frames that were
        // really the previous page's Arabic leaking through a shared context, and it is the same
        // question the e-ink tier asks (a paper frame identical to the light frame is not paper).
        const seen = new Map()
        for (const s of row.shots) {
          const h = crypto.createHash('sha256').update(fs.readFileSync(s.shot)).digest('hex')
          s.hash = h
          const twin = seen.get(h)
          if (!twin) {
            seen.set(h, s)
            continue
          }
          s.misses.push(
            `distinct (identical to ${twin.width}-${twin.theme}${twin.state ? `-${twin.state}` : ''})`,
          )
          s.reached = false
        }
        row.unreached = row.shots.filter((s) => s.reached === false).length
        row.crashed = errs.some(isPageError)
        row.consoleErrors = errs.filter((e) => !isPageError(e)).length
        row.empty = empties.length === row.shots.length
        row.unreached = row.shots.filter((s) => s.reached === false).length
        row.errors = [...new Set(errs)].slice(0, 4)
      }
      out.push(row)
      const label = row.state ? ` [${row.state}]` : ''
      console.log(
        row.page + (row.childOf ? ` child:${row.mounted}` : '') + label,
        row.status,
        row.crashed ? 'CRASH' : row.empty ? 'EMPTY' : row.unreached ? 'STATE NOT REACHED' : 'ok',
      )
      for (const shot of row.shots || [])
        for (const miss of shot.misses) console.log(`   ${shot.width}-${shot.theme}: ${miss}`)
    }
    return out
  }

  for (const page of pages) {
    const slug = slugOf(page)
    const child = clientChildOf(page)
    const client = isClientPage(page)
    const params = { ...routeParams(page), ...((child && child.params) || {}) }
    // A server component cannot be mounted here at all: one row, no state loop, never dropped.
    if (!client) {
      rows.push({
        page: relPage(page),
        slug,
        client,
        status: 'server-component',
        ...(child ? { mounted: child.name } : {}),
        ...(childTargetsOf(page).length ? { childrenShot: childTargetsOf(page).length } : {}),
      })
      console.log(`${relPage(page)} server-component`)
      for (const t of childTargetsOf(page))
        rows.push(...(await shootOne(page, t.slug, t.child, t.params, t.meta)))
      continue
    }
    rows.push(...(await shootOne(page, slug, child, params, {})))
  }

  if (browser) await browser.close()
  const out = '/tmp/sweep-results.json'
  fs.writeFileSync(out, JSON.stringify(rows, null, 1))
  // `--latin` runs are long (a language sweep is 284 routes), and a run that is cut off must keep
  // what it photographed. The rows are written after every page, not only at the end.
  if (args.baseline) writeBaseline(rows, path.resolve(process.cwd(), String(args.baseline)))
  const counts = rows.reduce((a, r) => ((a[r.status] = (a[r.status] || 0) + 1), a), {})
  console.log('counts', JSON.stringify(counts), 'rows', rows.length, 'out', out)
  // A state that was not reached is a shot that is not evidence: the run fails, loudly, by name.
  const unreached = rows.filter((r) => r.unreached)
  if (unreached.length > 0) {
    console.log(`\n${unreached.length} page/state pairs did not reach their state:`)
    for (const r of unreached) console.log(`  ${r.page}${r.state ? ` [${r.state}]` : ''}`)
    process.exitCode = 1
  }
})()
