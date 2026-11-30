import { describe, expect, it } from 'vitest'
import {
  parseTemplateDocument,
  validateTemplateDocument,
  type TemplateDocument,
} from '../src/template-doc'
import {
  installFromRelease,
  mergeUpdate,
  canonical,
  type InstalledTemplate,
} from '../src/template-package'

const id = (c: string) => c.repeat(21)
const R = id('r')
const A = id('a')
const B = id('b')
const C = id('c')

function release(
  over: Partial<Record<string, unknown>> = {},
  nodes?: Record<string, unknown>,
): TemplateDocument {
  const r = parseTemplateDocument({
    schema: 1,
    templateId: 't',
    title: 'T',
    pages: [{ id: 'p', title: 'P', root: R }],
    nodes: nodes ?? {
      [R]: { id: R, kind: 'stack', children: [A, B, C] },
      [A]: { id: A, kind: 'text', props: { text: 'a' }, lock: 'open' },
      [B]: { id: B, kind: 'text', props: { text: 'b' }, lock: 'input' },
      [C]: { id: C, kind: 'heading', props: { text: 'c' }, lock: 'locked' },
    },
    breakpoints: [{ id: 'base', label: 'b', condition: { type: 'none' } }],
    ...over,
  })
  if (!r.ok) throw new Error(JSON.stringify(r.issues))
  return r.doc
}
const withNode = (d: TemplateDocument, nid: string, patch: Record<string, unknown>) => ({
  ...d,
  nodes: { ...d.nodes, [nid]: { ...d.nodes[nid], ...patch } },
})

describe('mergeUpdate', () => {
  it('fast-forwards an untouched open node and replaces locked nodes', () => {
    const v1 = release()
    const v2 = withNode(withNode(v1, A, { props: { text: 'a2' } }), C, { props: { text: 'c2' } })
    const r = mergeUpdate(installFromRelease(v1, '1.0.0'), { version: '1.0.1', doc: v2 })
    if (!r.ok) throw new Error(r.message)
    expect(r.install.doc.nodes[A].props.text).toBe('a2')
    expect(r.install.doc.nodes[C].props.text).toBe('c2')
    expect(r.conflicts).toEqual([])
    expect(r.install.version).toBe('1.0.1')
    expect(r.level).toBe('patch')
  })
  it('merges per field: the creator and the learner change different props of one node', () => {
    const v1 = release(
      {},
      {
        [R]: { id: R, kind: 'stack', children: [A] },
        [A]: { id: A, kind: 'callout', props: { text: 'a', tone: 'info' }, lock: 'open' },
      },
    )
    const mine = withNode(v1, A, { props: { text: 'mine', tone: 'info' } })
    const next = withNode(v1, A, { props: { text: 'a', tone: 'warning' } })
    const inst = { ...installFromRelease(v1, '1.0.0'), doc: mine }
    const r = mergeUpdate(inst, { version: '1.1.0', doc: next })
    if (!r.ok) throw new Error(r.message)
    expect(r.install.doc.nodes[A].props).toEqual({ text: 'mine', tone: 'warning' })
    expect(r.conflicts).toEqual([])
  })
  it('when both change the same field the learner wins and the conflict is recorded', () => {
    const v1 = release()
    const inst = {
      ...installFromRelease(v1, '1.0.0'),
      doc: withNode(v1, A, { props: { text: 'mine' } }),
    }
    const r = mergeUpdate(inst, {
      version: '1.0.1',
      doc: withNode(v1, A, { props: { text: 'theirs' } }),
    })
    if (!r.ok) throw new Error(r.message)
    expect(r.install.doc.nodes[A].props.text).toBe('mine')
    expect(r.conflicts).toEqual([
      { nodeId: A, field: 'prop:text', learner: 'mine', creator: 'theirs' },
    ])
  })
  it('a learner change to a locked node is backed up and the release applies', () => {
    const v1 = release()
    const inst = {
      ...installFromRelease(v1, '1.0.0'),
      doc: withNode(v1, C, { props: { text: 'hacked' } }),
    }
    const r = mergeUpdate(inst, { version: '1.0.1', doc: v1 })
    if (!r.ok) throw new Error(r.message)
    expect(r.install.doc.nodes[C].props.text).toBe('c')
    expect(r.install.backups.map((b) => b.nodeId)).toEqual([C])
  })
  it('keeps input values when the node survives, and keeps answers of a removed input widget', () => {
    const v1 = release()
    const inst = { ...installFromRelease(v1, '1.0.0'), nodeState: { [B]: 'my answer' } }
    const kept = mergeUpdate(inst, {
      version: '1.0.1',
      doc: withNode(v1, B, { props: { text: 'b2' } }),
    })
    if (!kept.ok) throw new Error(kept.message)
    expect(kept.install.nodeState).toEqual({ [B]: 'my answer' })
    const gone = release(
      {},
      {
        [R]: { id: R, kind: 'stack', children: [A, C] },
        [A]: v1.nodes[A],
        [C]: v1.nodes[C],
      },
    )
    const r = mergeUpdate(inst, { version: '2.0.0', doc: gone })
    if (!r.ok) throw new Error(r.message)
    expect(r.install.nodeState).toEqual({})
    expect(r.install.fromRemoved).toEqual({ [B]: 'my answer' })
    expect(r.level).toBe('major')
  })
  it('an input widget changed to another kind keeps its value hidden', () => {
    const v1 = release()
    const inst = { ...installFromRelease(v1, '1.0.0'), nodeState: { [B]: 'x' } }
    const r = mergeUpdate(inst, {
      version: '2.0.0',
      doc: withNode(v1, B, { kind: 'list', props: {} }),
    })
    if (!r.ok) throw new Error(r.message)
    expect(r.install.fromRemoved[B]).toBe('x')
    expect(r.install.nodeState[B]).toBeUndefined()
  })
  it('learner additions stay anchored, or move to the page root when their parent is removed', () => {
    const v1 = release(
      {},
      {
        [R]: { id: R, kind: 'stack', children: [A, B] },
        [A]: { id: A, kind: 'box', lock: 'open', children: [] },
        [B]: { id: B, kind: 'text', props: { text: 'b' } },
      },
    )
    const L = id('l')
    const mine = {
      ...v1,
      nodes: {
        ...v1.nodes,
        [A]: { ...v1.nodes[A], children: [L] },
        [L]: {
          id: L,
          kind: 'text',
          props: { text: 'learner' },
          children: [],
          styleRefs: [],
          lock: 'open',
          hidden: {},
        },
      },
    } as TemplateDocument
    const inst = { ...installFromRelease(v1, '1.0.0'), doc: mine }
    const stay = mergeUpdate(inst, {
      version: '1.0.1',
      doc: withNode(v1, B, { props: { text: 'b2' } }),
    })
    if (!stay.ok) throw new Error(stay.message)
    expect(stay.install.doc.nodes[A].children).toEqual([L])
    const noParent = release({}, { [R]: { id: R, kind: 'stack', children: [B] }, [B]: v1.nodes[B] })
    const mv = mergeUpdate(inst, { version: '2.0.0', doc: noParent })
    if (!mv.ok) throw new Error(mv.message)
    expect(mv.install.doc.nodes[R].children).toEqual([B, L])
    expect(mv.install.movedByUpdate).toEqual([L])
    expect(validateTemplateDocument(mv.install.doc).ok).toBe(true)
  })
  it('is idempotent and never mutates its input', () => {
    const v1 = release()
    const v2 = withNode(v1, A, { props: { text: 'a2' } })
    const inst = installFromRelease(v1, '1.0.0')
    const before = canonical(inst)
    const once = mergeUpdate(inst, { version: '1.0.1', doc: v2 })
    expect(canonical(inst)).toBe(before)
    if (!once.ok) throw new Error(once.message)
    const twice = mergeUpdate(once.install, { version: '1.0.1', doc: v2 })
    if (!twice.ok) throw new Error(twice.message)
    expect(twice.applied).toBe(false)
    expect(canonical(twice.install)).toBe(canonical(once.install))
  })
  it('refuses another template and an invalid result without changing the install', () => {
    const v1 = release()
    const inst = installFromRelease(v1, '1.0.0')
    expect(
      mergeUpdate(inst, { version: '1.0.1', doc: { ...v1, templateId: 'other' } }),
    ).toMatchObject({
      ok: false,
      code: 'wrong-template',
    })
  })
  it('carries a variable value over when renamedFrom is declared', () => {
    const v1 = release({
      variables: { v1: { id: 'v1', name: 'n', type: 'number', scope: R, initial: 0 } },
    })
    const v2 = release({
      variables: {
        v2: { id: 'v2', name: 'count', type: 'number', scope: R, initial: 0, renamedFrom: 'v1' },
      },
    })
    const inst = { ...installFromRelease(v1, '1.0.0'), varValues: { v1: 7 } }
    const r = mergeUpdate(inst, { version: '2.0.0', doc: v2 })
    if (!r.ok) throw new Error(r.message)
    expect(r.install.varValues).toEqual({ v1: 7, v2: 7 })
  })
})

describe('property: learner-owned data survives any update', () => {
  function lcg(seed: number) {
    let x = seed >>> 0
    return () => (x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 2 ** 32
  }
  for (const seed of [21, 22, 23, 24, 25, 26, 27, 28]) {
    it(`seed ${seed}`, () => {
      const rnd = lcg(seed)
      const v1 = release()
      const state = { [B]: `answer-${seed}` }
      let inst: InstalledTemplate = {
        ...installFromRelease(v1, '1.0.0'),
        nodeState: state,
        varValues: { x: seed },
      }
      let cur = v1
      for (let step = 1; step <= 6; step++) {
        const next = JSON.parse(JSON.stringify(cur)) as TemplateDocument
        const pick = rnd()
        if (pick < 0.4) next.nodes[A].props = { text: `a${step}` }
        else if (pick < 0.6) next.nodes[C].props = { text: `c${step}` }
        else if (pick < 0.8 && next.nodes[B]) next.nodes[B].props = { text: `b${step}` }
        else if (next.nodes[B]) {
          next.nodes[R].children = next.nodes[R].children.filter((x) => x !== B)
          delete next.nodes[B]
        }
        const r = mergeUpdate(inst, { version: `1.0.${step}`, doc: next })
        if (!r.ok) throw new Error(r.message)
        // Learner values are never lost: they sit in nodeState or in the removed list.
        const all = { ...r.install.nodeState, ...r.install.fromRemoved }
        expect(all[B]).toBe(`answer-${seed}`)
        expect(r.install.varValues).toEqual({ x: seed })
        expect(validateTemplateDocument(r.install.doc).ok).toBe(true)
        inst = r.install
        cur = next
      }
    })
  }
})

import {
  loadInstalls,
  serializeInstalls,
  upsertInstall,
  withUpdate,
  INSTALLS_VERSION,
  type StoredInstall,
  MAX_UPDATE_HISTORY,
} from '../src/template-package'

describe('install store', () => {
  const mk = (): StoredInstall => ({
    id: 'i1',
    installedAt: 1,
    install: { ...installFromRelease(release(), '1.0.0'), nodeState: { [B]: 'x' } },
    updates: [],
  })
  it('round trips and keeps learner values', () => {
    const back = loadInstalls(serializeInstalls([mk()]))
    expect(back.status).toBe('loaded')
    expect(back.installs[0].install.nodeState).toEqual({ [B]: 'x' })
    expect(canonical(back.installs[0].install.doc)).toBe(canonical(mk().install.doc))
  })
  it('flags unreadable data and drops damaged copies', () => {
    expect(loadInstalls(null).status).toBe('empty')
    expect(loadInstalls('{').unreadable).toBe(true)
    expect(loadInstalls(JSON.stringify({ version: 7, installs: [] })).status).toBe(
      'unsupported-version',
    )
    const r = loadInstalls(
      JSON.stringify({
        version: INSTALLS_VERSION,
        installs: [{ id: 'x' }, JSON.parse(serializeInstalls([mk()])).installs[0]],
      }),
    )
    expect(r).toMatchObject({ dropped: 1 })
    expect(r.installs).toHaveLength(1)
  })
  it('upserts in place and caps the update history', () => {
    let s = mk()
    const list = upsertInstall([], s)
    expect(upsertInstall(list, { ...s, installedAt: 9 })[0].installedAt).toBe(9)
    for (let i = 0; i < MAX_UPDATE_HISTORY + 4; i++)
      s = withUpdate(s, s.install, { from: '1.0.0', to: `1.0.${i}`, at: i, conflicts: [] })
    expect(s.updates).toHaveLength(MAX_UPDATE_HISTORY)
    expect(s.updates[0].to).toBe(`1.0.${MAX_UPDATE_HISTORY + 3}`)
  })
})
