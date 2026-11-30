/**
 * Release diff (VTB-501). Compares two documents by id and lists what changed, in a stable order.
 * A moved node stays one node. Each change says whether it touches learner state, which is what
 * the level check (./version) and the merge (VTB-510) read.
 */
import type { TemplateDocument, TemplateNode } from '../template-doc'

export type ChangeKind =
  | 'node-added'
  | 'node-removed'
  | 'node-moved'
  | 'node-kind'
  | 'node-order'
  | 'prop'
  | 'style'
  | 'binding'
  | 'hidden'
  | 'lock'
  | 'page-added'
  | 'page-removed'
  | 'page-changed'
  | 'variable-added'
  | 'variable-removed'
  | 'variable-changed'
  | 'token'
  | 'string'
  | 'asset'
  | 'breakpoint'
  | 'meta'

export interface Change {
  kind: ChangeKind
  /** Node, page, variable or record id the change is about. */
  id: string
  detail?: string
  touchesLearnerState: boolean
  /** Style changes only: the property is new or removed, not just a new value. */
  structural?: boolean
}

export const MAX_DIFF_CHANGES = 2000

export interface ReleaseDiff {
  changes: Change[]
  total: number
  /** True when `changes` was cut at MAX_DIFF_CHANGES (VTB-501 rule 7). */
  truncated: boolean
}

const same = (a: unknown, b: unknown): boolean => canonical(a) === canonical(b)

/** JSON with sorted keys, so equal content always prints equal. */
export function canonical(v: unknown): string {
  if (v === undefined) return 'null'
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) return `[${v.map(canonical).join(',')}]`
  const o = v as Record<string, unknown>
  return `{${Object.keys(o)
    .filter((k) => o[k] !== undefined)
    .sort()
    .map((k) => `${JSON.stringify(k)}:${canonical(o[k])}`)
    .join(',')}}`
}

function parentMap(doc: TemplateDocument): Map<string, string> {
  const m = new Map<string, string>()
  for (const n of Object.values(doc.nodes)) for (const c of n.children) m.set(c, n.id)
  return m
}

const holdsState = (n: TemplateNode | undefined) => n !== undefined && n.lock !== 'locked'

function styleOf(doc: TemplateDocument, n: TemplateNode) {
  return n.styleRefs
    .map((r) => doc.styleLayers[r])
    .filter((l) => l?.type === 'local')
    .flatMap((l) => l?.declarations ?? [])
}

function declKey(d: { property: string; breakpoint?: string; state?: string }) {
  return `${d.property}|${d.breakpoint ?? ''}|${d.state ?? 'default'}`
}

export function diffReleases(from: TemplateDocument, to: TemplateDocument): ReleaseDiff {
  const out: Change[] = []
  const push = (c: Change) => out.push(c)
  const pFrom = parentMap(from)
  const pTo = parentMap(to)
  const ids = [...new Set([...Object.keys(from.nodes), ...Object.keys(to.nodes)])].sort()

  for (const id of ids) {
    const a = from.nodes[id]
    const b = to.nodes[id]
    if (!a && b) {
      push({ kind: 'node-added', id, detail: b.kind, touchesLearnerState: holdsState(b) })
      continue
    }
    if (a && !b) {
      push({ kind: 'node-removed', id, detail: a.kind, touchesLearnerState: holdsState(a) })
      continue
    }
    if (!a || !b) continue
    if (a.kind !== b.kind)
      push({
        kind: 'node-kind',
        id,
        detail: `${a.kind} to ${b.kind}`,
        touchesLearnerState: holdsState(a) || holdsState(b),
      })
    if (pFrom.get(id) !== pTo.get(id))
      push({ kind: 'node-moved', id, touchesLearnerState: holdsState(a) || holdsState(b) })
    else if (pFrom.get(id) !== undefined) {
      const par = pFrom.get(id) as string
      const stays = (c: string) => pFrom.get(c) === par && pTo.get(c) === par
      const sa = from.nodes[par].children.filter(stays)
      const sb = to.nodes[par].children.filter(stays)
      if (sa.indexOf(id) !== sb.indexOf(id))
        push({ kind: 'node-order', id, touchesLearnerState: false })
    }
    for (const k of new Set([...Object.keys(a.props), ...Object.keys(b.props)]))
      if (!same(a.props[k], b.props[k]))
        push({ kind: 'prop', id, detail: k, touchesLearnerState: holdsState(a) || holdsState(b) })
    const da = new Map(styleOf(from, a).map((d) => [declKey(d), d]))
    const db = new Map(styleOf(to, b).map((d) => [declKey(d), d]))
    for (const k of [...new Set([...da.keys(), ...db.keys()])].sort()) {
      if (da.has(k) && db.has(k) && same(da.get(k)?.value, db.get(k)?.value)) continue
      push({
        kind: 'style',
        id,
        detail: k.split('|')[0],
        structural: !(da.has(k) && db.has(k)),
        touchesLearnerState: false,
      })
    }
    if (
      !same(
        a.styleRefs.filter((r) => from.styleLayers[r]?.type !== 'local'),
        b.styleRefs.filter((r) => to.styleLayers[r]?.type !== 'local'),
      )
    )
      push({ kind: 'style', id, detail: 'tokens', structural: true, touchesLearnerState: false })
    if (!same(a.hidden, b.hidden)) push({ kind: 'hidden', id, touchesLearnerState: false })
    if (a.lock !== b.lock)
      push({
        kind: 'lock',
        id,
        detail: `${a.lock} to ${b.lock}`,
        touchesLearnerState: holdsState(a) || holdsState(b),
      })
  }

  const pages = new Map(from.pages.map((p) => [p.id, p]))
  const pagesTo = new Map(to.pages.map((p) => [p.id, p]))
  for (const id of [...new Set([...pages.keys(), ...pagesTo.keys()])].sort()) {
    const a = pages.get(id)
    const b = pagesTo.get(id)
    if (!a) push({ kind: 'page-added', id, touchesLearnerState: false })
    else if (!b) push({ kind: 'page-removed', id, touchesLearnerState: true })
    else if (!same(a, b)) push({ kind: 'page-changed', id, touchesLearnerState: false })
  }

  for (const id of [
    ...new Set([...Object.keys(from.variables), ...Object.keys(to.variables)]),
  ].sort()) {
    const a = from.variables[id]
    const b = to.variables[id]
    if (!a) push({ kind: 'variable-added', id, touchesLearnerState: false })
    else if (!b) push({ kind: 'variable-removed', id, touchesLearnerState: true })
    else if (!same(a, b)) push({ kind: 'variable-changed', id, touchesLearnerState: true })
  }
  for (const id of [
    ...new Set([...Object.keys(from.bindings), ...Object.keys(to.bindings)]),
  ].sort())
    if (!same(from.bindings[id], to.bindings[id]))
      push({ kind: 'binding', id, touchesLearnerState: false })
  for (const id of [
    ...new Set([...Object.keys(from.styleLayers), ...Object.keys(to.styleLayers)]),
  ].sort()) {
    const a = from.styleLayers[id]
    const b = to.styleLayers[id]
    if ((a ?? b)?.type === 'local') continue
    if (!same(a, b)) push({ kind: 'token', id, structural: !a || !b, touchesLearnerState: false })
  }
  if (!same(from.strings, to.strings))
    push({ kind: 'string', id: 'strings', touchesLearnerState: false })
  if (!same(from.assets, to.assets))
    push({ kind: 'asset', id: 'assets', touchesLearnerState: false })
  if (!same(from.breakpoints, to.breakpoints))
    push({ kind: 'breakpoint', id: 'breakpoints', touchesLearnerState: false })
  if (!same(from.meta, to.meta)) push({ kind: 'meta', id: 'meta', touchesLearnerState: false })

  const total = out.length
  return { changes: out.slice(0, MAX_DIFF_CHANGES), total, truncated: total > MAX_DIFF_CHANGES }
}
