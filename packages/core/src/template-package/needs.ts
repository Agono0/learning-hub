/**
 * What a template needs (spec 49, VTB-420). The needs are computed from the document, never typed
 * in: a creator cannot declare fewer than the document uses, and extra declared needs only
 * warn. A learner sees the needs before installing, maps each content reference to one of their
 * own decks or skips it, and a template can only read content the learner mapped. An app that
 * lacks a needed widget, data source or version shows the update-the-app state and does not
 * install a broken copy.
 *
 * Pure data and functions. Nothing here reads learner data; it only names what would be read.
 */
import type { TemplateDocument } from '../template-doc/schema'
import { WIDGETS } from '../template-runtime/widgets/catalog'
import { DATA_SOURCES } from '../template-runtime/data-sources'
import { isActionName } from '../template-runtime/actions'

/** Version of the app these registries ship in; tied to package.json by a test. */
export const TEMPLATE_APP_VERSION = '0.1.0'

/** Things a template can be allowed to do on the learner's device. */
export const TEMPLATE_CAPABILITIES = [
  'readLearnerData',
  'storeLearnerInput',
  'openExternalLink',
  'startStudy',
] as const
export type TemplateCapability = (typeof TEMPLATE_CAPABILITIES)[number]

/** Kinds of learner content a template can refer to without shipping it. */
export type ContentRefKind = 'deck' | 'blueprint'

export interface ContentRef {
  /** Name the template uses in its actions and bindings. */
  ref: string
  kind: ContentRefKind
}

export interface WidgetNeed {
  kind: string
  /** First app version that has the widget. */
  since: string
}

export interface ReleaseNeeds {
  appVersion: string
  widgets: WidgetNeed[]
  dataSources: string[]
  capabilities: TemplateCapability[]
  content: ContentRef[]
}

/** First app version of each widget kind. Every first-wave widget shipped with the registry. */
export const WIDGET_SINCE_DEFAULT = '0.1.0'
export const WIDGET_SINCE: Readonly<Record<string, string>> = Object.fromEntries(
  WIDGETS.map((w) => [w.kind, WIDGET_SINCE_DEFAULT]),
)

/** Compare dotted numeric versions. Returns -1, 0 or 1; a malformed part counts as 0. */
export function compareAppVersion(a: string, b: string): -1 | 0 | 1 {
  const pa = a.split('.').map((n) => Number.parseInt(n, 10) || 0)
  const pb = b.split('.').map((n) => Number.parseInt(n, 10) || 0)
  for (let i = 0; i < Math.max(pa.length, pb.length, 3); i++) {
    const x = pa[i] ?? 0
    const y = pb[i] ?? 0
    if (x !== y) return x < y ? -1 : 1
  }
  return 0
}

const maxVersion = (versions: string[], floor: string): string =>
  versions.reduce((m, v) => (compareAppVersion(v, m) > 0 ? v : m), floor)

const byText = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0)

function walkExpr(e: unknown, onSource: (id: string, args: Record<string, unknown>) => void): void {
  if (!e || typeof e !== 'object') return
  const o = e as Record<string, unknown>
  if (o.op === 'src' && typeof o.id === 'string') {
    const args = o.args && typeof o.args === 'object' ? (o.args as Record<string, unknown>) : {}
    onSource(o.id, args)
  }
  for (const v of Object.values(o)) if (v && typeof v === 'object') walkExpr(v, onSource)
}

export interface ComputedNeeds {
  needs: ReleaseNeeds
  /** Source calls whose deck reference is computed, so the learner cannot map it. */
  dynamicRefs: { bindingId: string; sourceId: string }[]
}

/** Compute the needs of a document: the least a creator may declare. */
export function computeNeeds(doc: TemplateDocument): ComputedNeeds {
  const kinds = new Set<string>()
  for (const n of Object.values(doc.nodes)) kinds.add(n.kind)

  const widgetByKind = new Map(WIDGETS.map((w) => [w.kind, w]))
  const caps = new Set<TemplateCapability>()
  const sources = new Set<string>()
  const content = new Map<string, ContentRef>()
  const dynamicRefs: ComputedNeeds['dynamicRefs'] = []

  for (const k of kinds) {
    const w = widgetByKind.get(k)
    if (w?.learnerData) caps.add('readLearnerData')
    if (w?.learnerInput) caps.add('storeLearnerInput')
  }

  for (const b of Object.values(doc.bindings)) {
    walkExpr(b.expr, (id, args) => {
      sources.add(id)
      const def = DATA_SOURCES[id]
      if (def) caps.add(def.capability)
      if (def && 'deckRef' in def.args) {
        const v = args.deckRef
        if (typeof v === 'string' && v !== '') content.set(`deck:${v}`, { ref: v, kind: 'deck' })
        else dynamicRefs.push({ bindingId: b.id, sourceId: id })
      }
    })
  }

  for (const n of Object.values(doc.nodes)) {
    for (const a of n.actions ?? []) {
      if (!isActionName(a.action)) continue
      if (a.action === 'openLink') caps.add('openExternalLink')
      if (a.action === 'startReview' || a.action === 'startFocus' || a.action === 'openBlueprint')
        caps.add('startStudy')
      const scope = a.args.scope
      if (a.action === 'startReview' && typeof scope === 'string' && scope !== '')
        content.set(`deck:${scope}`, { ref: scope, kind: 'deck' })
      const ref = a.args.ref
      if (a.action === 'openBlueprint' && typeof ref === 'string' && ref !== '')
        content.set(`blueprint:${ref}`, { ref, kind: 'blueprint' })
    }
  }

  const widgets = [...kinds]
    .filter((k) => widgetByKind.has(k))
    .sort(byText)
    .map((kind) => ({ kind, since: WIDGET_SINCE[kind] ?? WIDGET_SINCE_DEFAULT }))

  const appVersion = maxVersion(
    [...widgets.map((w) => w.since), ...(doc.meta.minAppVersion ? [doc.meta.minAppVersion] : [])],
    WIDGET_SINCE_DEFAULT,
  )

  return {
    needs: {
      appVersion,
      widgets,
      dataSources: [...sources].sort(byText),
      capabilities: TEMPLATE_CAPABILITIES.filter((c) => caps.has(c)),
      content: [...content.values()].sort((a, b) =>
        byText(`${a.kind}:${a.ref}`, `${b.kind}:${b.ref}`),
      ),
    },
    dynamicRefs,
  }
}

export interface NeedsIssue {
  severity: 'error' | 'warning'
  code:
    | 'missing-widget'
    | 'missing-source'
    | 'missing-capability'
    | 'missing-content'
    | 'app-version-low'
    | 'extra-need'
    | 'dynamic-ref'
  detail: string
}

/**
 * Compare what a creator declared with what the document uses (VTB-420 rule 5). Anything used and
 * not declared is an error that blocks publish. Anything declared and not used is a warning.
 */
export function checkDeclaredNeeds(doc: TemplateDocument, declared: ReleaseNeeds): NeedsIssue[] {
  const { needs: used, dynamicRefs } = computeNeeds(doc)
  const out: NeedsIssue[] = []
  const err = (code: NeedsIssue['code'], detail: string) =>
    out.push({ severity: 'error', code, detail })
  const warn = (detail: string) => out.push({ severity: 'warning', code: 'extra-need', detail })

  const dWidgets = new Set(declared.widgets.map((w) => w.kind))
  const dSources = new Set(declared.dataSources)
  const dCaps = new Set<string>(declared.capabilities)
  const dContent = new Set(declared.content.map((c) => `${c.kind}:${c.ref}`))
  const uWidgets = new Set(used.widgets.map((w) => w.kind))
  const uSources = new Set(used.dataSources)
  const uCaps = new Set<string>(used.capabilities)
  const uContent = new Set(used.content.map((c) => `${c.kind}:${c.ref}`))

  for (const w of uWidgets) if (!dWidgets.has(w)) err('missing-widget', w)
  for (const s of uSources) if (!dSources.has(s)) err('missing-source', s)
  for (const c of uCaps) if (!dCaps.has(c)) err('missing-capability', c)
  for (const c of uContent) if (!dContent.has(c)) err('missing-content', c)
  if (compareAppVersion(declared.appVersion, used.appVersion) < 0)
    err('app-version-low', used.appVersion)

  for (const w of dWidgets) if (!uWidgets.has(w)) warn(`widget:${w}`)
  for (const s of dSources) if (!uSources.has(s)) warn(`source:${s}`)
  for (const c of dCaps) if (!uCaps.has(c)) warn(`capability:${c}`)
  for (const c of dContent) if (!uContent.has(c)) warn(`content:${c}`)

  for (const d of dynamicRefs) err('dynamic-ref', `${d.sourceId}@${d.bindingId}`)
  return out
}

/** What this build of the app offers a template (VTB-420 rule 6). */
export interface AppOffer {
  appVersion: string
  widgetKinds: readonly string[]
  dataSourceIds: readonly string[]
  capabilities: readonly TemplateCapability[]
}

export type InstallableCheck =
  | { ok: true }
  | {
      ok: false
      /** The app must be updated before this copy can install. */
      state: 'update-the-app'
      missing: {
        appVersion?: string
        widgets: string[]
        dataSources: string[]
        capabilities: string[]
      }
    }

/** The app this code runs in, from the registries it ships. */
export function currentAppOffer(appVersion: string): AppOffer {
  return {
    appVersion,
    widgetKinds: WIDGETS.map((w) => w.kind),
    dataSourceIds: Object.keys(DATA_SOURCES),
    capabilities: TEMPLATE_CAPABILITIES,
  }
}

/** Refuse a release the app cannot render faithfully; do not install a broken copy. */
export function checkInstallable(needs: ReleaseNeeds, app: AppOffer): InstallableCheck {
  const widgets = needs.widgets
    .filter(
      (w) => !app.widgetKinds.includes(w.kind) || compareAppVersion(app.appVersion, w.since) < 0,
    )
    .map((w) => w.kind)
  const dataSources = needs.dataSources.filter((s) => !app.dataSourceIds.includes(s))
  const capabilities = needs.capabilities.filter((c) => !app.capabilities.includes(c))
  const tooOld = compareAppVersion(app.appVersion, needs.appVersion) < 0
  if (!tooOld && widgets.length === 0 && dataSources.length === 0 && capabilities.length === 0)
    return { ok: true }
  return {
    ok: false,
    state: 'update-the-app',
    missing: {
      ...(tooOld ? { appVersion: needs.appVersion } : {}),
      widgets,
      dataSources,
      capabilities,
    },
  }
}

/** A learner's choice for one content reference: a deck of their own, or skipped (rule 3). */
export type ContentMapping = Record<string, string | null>

export const contentMapKey = (c: ContentRef): string => `${c.kind}:${c.ref}`

/**
 * What the template may read for a reference. `empty` means unmapped or skipped: the widget shows
 * its empty state. A reference the template never declared is refused, so a template cannot reach
 * a deck the learner did not map (VTB-420 rule 4).
 */
export function resolveContentRef(
  needs: ReleaseNeeds,
  mapping: ContentMapping,
  kind: ContentRefKind,
  ref: string,
): { access: 'mapped'; target: string } | { access: 'empty' } | { access: 'refused' } {
  if (!needs.content.some((c) => c.kind === kind && c.ref === ref)) return { access: 'refused' }
  const target = mapping[`${kind}:${ref}`]
  return typeof target === 'string' && target !== ''
    ? { access: 'mapped', target }
    : { access: 'empty' }
}

/** Keep only mappings for references the release still declares, e.g. after an update. */
export function pruneMapping(needs: ReleaseNeeds, mapping: ContentMapping): ContentMapping {
  const keep = new Set(needs.content.map(contentMapKey))
  return Object.fromEntries(Object.entries(mapping).filter(([k]) => keep.has(k)))
}

/** Content references a learner has not yet mapped or skipped, so the sheet can ask. */
export function unmappedRefs(needs: ReleaseNeeds, mapping: ContentMapping): ContentRef[] {
  return needs.content.filter((c) => !(contentMapKey(c) in mapping))
}
