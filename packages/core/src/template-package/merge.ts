/**
 * Update merge (VTB-510): applies a release to an installed copy without losing the learner's work.
 * Pure. It returns a new installed copy or a refusal, and never edits its input, so the host can
 * swap the result in one step (atomic) and applying the same release twice changes nothing.
 */
import {
  TEMPLATE_APP_VERSION,
  checkInstallable,
  computeNeeds,
  currentAppOffer,
  pruneMapping,
} from './needs'
import { validateTemplateDocument, type TemplateDocument, type TemplateNode } from '../template-doc'
import { canonical, diffReleases } from './diff'
import { computeLevel, type ReleaseLevel } from './version'
import type { RecipientChoice } from './install-plan'

export interface InstalledTemplate {
  templateId: string
  version: string
  /** The release document at the installed version: the common ancestor for the next merge. */
  base: TemplateDocument
  /** What the learner sees: the base plus their own edits and additions. */
  doc: TemplateDocument
  /** Learner values of input widgets, by node id. */
  nodeState: Record<string, unknown>
  /** Learner values of variables, by variable id. */
  varValues: Record<string, unknown>
  /** Values of removed or retyped input widgets. Kept, never deleted (VTB-510 rules 5, 6). */
  fromRemoved: Record<string, unknown>
  /** Learner copies of locked nodes that differed from the release, for rollback (VTB-530). */
  backups: { nodeId: string; node: TemplateNode }[]
  /** Learner additions the update had to move to the page root. */
  movedByUpdate: string[]
  /** The level and licence line the recipient saw when the copy was installed (VTB-435, VTB-440). */
  recipient?: RecipientChoice
  /**
   * The learner's choice for each content reference the release names: a deck of their own or
   * null for skipped (VTB-420 rule 3). Learner owned, so an update never overwrites it.
   */
  contentMapping?: Record<string, string | null>
}

export interface MergeConflict {
  nodeId: string
  field: string
  /** The learner's value won; the creator's value is listed for review (VTB-511). */
  learner: unknown
  creator: unknown
}

export type MergeResult =
  | {
      ok: true
      applied: boolean
      install: InstalledTemplate
      conflicts: MergeConflict[]
      level: ReleaseLevel
    }
  | {
      ok: false
      code: 'wrong-template' | 'invalid' | 'update-the-app'
      message: string
      install: InstalledTemplate
    }

export function installFromRelease(
  doc: TemplateDocument,
  version: string,
  contentMapping?: Record<string, string | null>,
): InstalledTemplate {
  return {
    templateId: doc.templateId,
    version,
    base: doc,
    doc,
    nodeState: {},
    varValues: {},
    fromRemoved: {},
    backups: [],
    movedByUpdate: [],
    ...(contentMapping ? { contentMapping } : {}),
  }
}

const eq = (a: unknown, b: unknown) => canonical(a) === canonical(b)

function localStyle(doc: TemplateDocument, n: TemplateNode) {
  return n.styleRefs
    .map((r) => doc.styleLayers[r])
    .filter((l) => l?.type === 'local')
    .flatMap((l) => l?.declarations ?? [])
}

/** Per field values of an open node, for the three way merge. */
function fields(doc: TemplateDocument, n: TemplateNode): Record<string, unknown> {
  const out: Record<string, unknown> = {
    label: n.label ?? null,
    hidden: n.hidden,
    style: localStyle(doc, n),
  }
  for (const [k, v] of Object.entries(n.props)) out[`prop:${k}`] = v
  return out
}

export function mergeUpdate(
  install: InstalledTemplate,
  next: { version: string; doc: TemplateDocument },
): MergeResult {
  if (next.doc.templateId !== install.templateId)
    return {
      ok: false,
      code: 'wrong-template',
      message: 'release belongs to another template',
      install,
    }
  // VTB-420 rule 6: an app that lacks a widget, source or version the release needs keeps the
  // installed copy as it is and says so, instead of swapping in a copy it cannot draw.
  const fit = checkInstallable(computeNeeds(next.doc).needs, currentAppOffer(TEMPLATE_APP_VERSION))
  if (!fit.ok)
    return {
      ok: false,
      code: 'update-the-app',
      message: 'this release needs a newer version of the app',
      install,
    }
  const level = computeLevel(diffReleases(install.base, next.doc)).level
  if (install.version === next.version && eq(install.base, next.doc))
    return { ok: true, applied: false, install, conflicts: [], level }

  const doc: TemplateDocument = JSON.parse(JSON.stringify(next.doc))
  const conflicts: MergeConflict[] = []
  const backups = [...install.backups]
  const fromRemoved = { ...install.fromRemoved }
  const nodeState = { ...install.nodeState }
  const moved = [...install.movedByUpdate]

  for (const id of Object.keys(doc.nodes)) {
    const mine = install.doc.nodes[id]
    const base = install.base.nodes[id]
    const theirs = doc.nodes[id]
    if (!mine || !base) continue
    if (theirs.lock === 'locked') {
      if (!eq(fields(install.doc, mine), fields(install.base, base)) || mine.kind !== base.kind)
        backups.push({ nodeId: id, node: mine })
      continue
    }
    if (theirs.lock === 'input' && base.kind !== theirs.kind && id in nodeState) {
      fromRemoved[id] = nodeState[id]
      delete nodeState[id]
      continue
    }
    if (theirs.lock !== 'open' || base.kind !== theirs.kind) continue
    const f0 = fields(install.base, base)
    const fm = fields(install.doc, mine)
    const fn = fields(next.doc, theirs)
    for (const k of new Set([...Object.keys(f0), ...Object.keys(fm), ...Object.keys(fn)])) {
      const learnerChanged = !eq(fm[k], f0[k])
      if (!learnerChanged) continue
      if (!eq(fn[k], f0[k]) && !eq(fn[k], fm[k]))
        conflicts.push({ nodeId: id, field: k, learner: fm[k], creator: fn[k] })
      if (k === 'label') {
        if (mine.label === undefined) delete theirs.label
        else theirs.label = mine.label
      } else if (k === 'hidden') theirs.hidden = mine.hidden
      else if (k.startsWith('prop:')) {
        const p = k.slice(5)
        if (p in mine.props) theirs.props[p] = mine.props[p]
        else delete theirs.props[p]
      } else if (k === 'style') {
        // The learner's own layer replaces the creator's local layer for this node.
        for (const r of theirs.styleRefs)
          if (doc.styleLayers[r]?.type === 'local') delete doc.styleLayers[r]
        theirs.styleRefs = theirs.styleRefs.filter((r) => doc.styleLayers[r])
        for (const r of mine.styleRefs) {
          const layer = install.doc.styleLayers[r]
          if (layer?.type === 'local') {
            doc.styleLayers[r] = JSON.parse(JSON.stringify(layer))
            theirs.styleRefs.push(r)
          }
        }
      }
    }
  }

  // Removals: the node goes, what may hold learner work is kept.
  for (const id of Object.keys(install.base.nodes))
    if (!doc.nodes[id] && id in nodeState) {
      fromRemoved[id] = nodeState[id]
      delete nodeState[id]
    }

  // Learner additions keep their place under the nearest surviving parent.
  const parentOf = new Map<string, string>()
  for (const n of Object.values(install.doc.nodes))
    for (const c of n.children) parentOf.set(c, n.id)
  const added = Object.keys(install.doc.nodes).filter((id) => !install.base.nodes[id])
  const order = (id: string): number => {
    let d = 0
    for (let p = parentOf.get(id); p; p = parentOf.get(p)) d++
    return d
  }
  added.sort((a, b) => order(a) - order(b) || (a < b ? -1 : 1))
  for (const id of added) {
    if (doc.nodes[id]) continue
    const node = JSON.parse(JSON.stringify(install.doc.nodes[id])) as TemplateNode
    node.children = node.children.filter((c) => !install.base.nodes[c] && !doc.nodes[c])
    let parent = parentOf.get(id)
    let wasMoved = false
    if (!parent || !doc.nodes[parent]) {
      wasMoved = true
      parent = doc.pages[0].root
    }
    const siblings = doc.nodes[parent].children
    const prevSibling = install.doc.nodes[parentOf.get(id) ?? '']?.children
    const before = prevSibling ? prevSibling[prevSibling.indexOf(id) - 1] : undefined
    const at = !wasMoved && before ? siblings.indexOf(before) + 1 : siblings.length
    siblings.splice(at > 0 || !before ? at : siblings.length, 0, id)
    doc.nodes[id] = node
    for (const r of node.styleRefs) {
      const layer = install.doc.styleLayers[r]
      if (layer && !doc.styleLayers[r]) doc.styleLayers[r] = JSON.parse(JSON.stringify(layer))
    }
    if (wasMoved && !moved.includes(id)) moved.push(id)
  }

  const varValues = { ...install.varValues }
  for (const v of Object.values(doc.variables))
    if (v.renamedFrom && Object.hasOwn(varValues, v.renamedFrom) && !Object.hasOwn(varValues, v.id))
      varValues[v.id] = varValues[v.renamedFrom]

  const check = validateTemplateDocument(doc)
  if (!check.ok)
    return {
      ok: false,
      code: 'invalid',
      message: check.errors[0]?.message ?? 'invalid result',
      install,
    }

  return {
    ok: true,
    applied: true,
    level,
    conflicts,
    install: {
      templateId: install.templateId,
      version: next.version,
      base: next.doc,
      doc,
      nodeState,
      varValues,
      fromRemoved,
      backups,
      movedByUpdate: moved,
      // Who installed it and what they mapped stay theirs through an update. A mapping for a
      // reference the new release no longer names is dropped; the rest is kept (VTB-420, VTB-510).
      ...(install.recipient ? { recipient: install.recipient } : {}),
      ...(install.contentMapping
        ? { contentMapping: pruneMapping(computeNeeds(next.doc).needs, install.contentMapping) }
        : {}),
    },
  }
}
