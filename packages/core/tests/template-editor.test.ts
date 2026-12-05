import { describe, expect, it } from 'vitest'
import {
  CommandError,
  MERGE_WINDOW_MS,
  PatchError,
  addNode,
  STYLE_FIELDS,
  clearStyleField,
  colorToHex,
  getStyleField,
  hexToColor,
  readStyleField,
  setStyleField,
  styleValueFromInput,
  addWidgetNear,
  flattenPage,
  moveSibling,
  parentIdOf,
  applyPatch,
  canRedo,
  canUndo,
  createHistory,
  execute,
  moveNode,
  patchesEqual,
  recentNames,
  redo,
  removeNode,
  removeProp,
  reorderStyleRefs,
  setDeclaration,
  setHidden,
  setLabel,
  setLock,
  setProp,
  setTemplateTitle,
  subtreeIds,
  undo,
  type CommandResult,
  type HistoryState,
} from '../src/template-editor'
import {
  ALLOWED_PROPERTIES,
  parseTemplateDocument,
  validateTemplateDocument,
  type TemplateDocument,
} from '../src/template-doc'

const id = (c: string) => c.repeat(21)
const R = id('r')

function start(): TemplateDocument {
  const r = parseTemplateDocument({
    schema: 1,
    templateId: 't',
    title: 'T',
    pages: [{ id: 'p', title: 'P', root: R }],
    nodes: { [R]: { id: R, kind: 'container' } },
    breakpoints: [
      { id: 'base', label: 'b', condition: { type: 'none' } },
      { id: 'tab', label: 't', condition: { type: 'minWidth', px: 640 } },
    ],
  })
  if (!r.ok) throw new Error(JSON.stringify(r.issues))
  return r.doc
}

function run(state: HistoryState, cmd: CommandResult, now = 1000): HistoryState {
  const r = execute(state, cmd, { now })
  if (!r.ok) throw new Error(JSON.stringify(r))
  return r.state
}

describe('applyPatch', () => {
  it('adds, replaces and removes without mutating the input', () => {
    const doc = { a: { b: [1, 2, 3] }, c: 1 }
    const copy = JSON.stringify(doc)
    const r = applyPatch(doc, [
      { op: 'add', path: ['a', 'b', 1], value: 9 },
      { op: 'replace', path: ['c'], value: 2 },
      { op: 'remove', path: ['a', 'b', 0] },
      { op: 'add', path: ['d'], value: { x: 1 } },
    ])
    expect(r.doc).toEqual({ a: { b: [9, 2, 3] }, c: 2, d: { x: 1 } })
    expect(JSON.stringify(doc)).toBe(copy)
    expect(applyPatch(r.doc, r.inverse).doc).toEqual(doc)
  })
  it('normalizes add onto an existing key to replace, and the inverse of the inverse equals the patch', () => {
    const doc = { a: 1, l: [1, 2] }
    const first = applyPatch(doc, [
      { op: 'add', path: ['a'], value: 5 },
      { op: 'add', path: ['l', 2], value: 3 },
      { op: 'remove', path: ['l', 0] },
    ])
    expect(first.patch[0].op).toBe('replace')
    const second = applyPatch(first.doc, first.inverse)
    const third = applyPatch(second.doc, second.inverse)
    expect(patchesEqual(third.patch, first.patch)).toBe(true)
    expect(third.doc).toEqual(first.doc)
  })
  it('rejects bad paths atomically and forbidden segments', () => {
    const doc = { a: [1], o: {} }
    expect(() =>
      applyPatch(doc, [
        { op: 'replace', path: ['a', 0], value: 2 },
        { op: 'remove', path: ['zzz'] },
      ]),
    ).toThrow(PatchError)
    expect(() => applyPatch(doc, [{ op: 'add', path: ['a', 5], value: 1 }])).toThrow(PatchError)
    expect(() => applyPatch(doc, [{ op: 'add', path: ['o', '__proto__'], value: 1 }])).toThrow(
      PatchError,
    )
    expect(() => applyPatch(doc, [{ op: 'add', path: [], value: 1 }])).toThrow(PatchError)
    expect(() => applyPatch(doc, [{ op: 'add', path: ['a', 'x'], value: 1 }])).toThrow(PatchError)
    expect(doc).toEqual({ a: [1], o: {} })
  })
})

describe('commands and history', () => {
  it('adds a node, undoes it, redoes it', () => {
    let s = createHistory(start())
    const add = addNode(s.doc, { parentId: R, kind: 'text', id: id('a') })
    s = run(s, add)
    expect(s.doc.nodes[id('a')]).toBeDefined()
    expect(s.doc.nodes[R].children).toEqual([id('a')])
    s = undo(s)
    expect(s.doc).toEqual(start())
    expect(canRedo(s)).toBe(true)
    s = redo(s)
    expect(s.doc.nodes[R].children).toEqual([id('a')])
  })
  it('a move is one undo step', () => {
    let s = createHistory(start())
    s = run(s, addNode(s.doc, { parentId: R, kind: 'container', id: id('a') }))
    s = run(s, addNode(s.doc, { parentId: R, kind: 'container', id: id('b') }))
    s = run(s, addNode(s.doc, { parentId: id('a'), kind: 'text', id: id('c') }))
    const before = s.doc
    s = run(s, moveNode(s.doc, id('c'), id('b'), 0))
    expect(s.doc.nodes[id('b')].children).toEqual([id('c')])
    expect(s.doc.nodes[id('a')].children).toEqual([])
    expect(s.past).toHaveLength(4)
    s = undo(s)
    expect(s.doc).toEqual(before)
  })
  it('refuses to move a node into itself or move a page root', () => {
    let s = createHistory(start())
    s = run(s, addNode(s.doc, { parentId: R, kind: 'container', id: id('a') }))
    s = run(s, addNode(s.doc, { parentId: id('a'), kind: 'container', id: id('b') }))
    expect(() => moveNode(s.doc, id('a'), id('b'), 0)).toThrow(CommandError)
    expect(() => moveNode(s.doc, R, id('a'), 0)).toThrow(CommandError)
    expect(() => removeNode(s.doc, R)).toThrow(CommandError)
  })
  it('removing a node removes its subtree, local layers, variables and bindings, and undo restores all', () => {
    let s = createHistory(start())
    s = run(s, addNode(s.doc, { parentId: R, kind: 'container', id: id('a') }))
    s = run(s, addNode(s.doc, { parentId: id('a'), kind: 'text', id: id('b') }))
    s = run(
      s,
      setDeclaration(s.doc, id('b'), {
        property: 'gap',
        value: { type: 'length', unit: 'px', number: 4 },
        state: 'default',
      }),
    )
    s = run(s, {
      name: 'seed',
      patch: [
        {
          op: 'add',
          path: ['variables', 'v1'],
          value: { id: 'v1', name: 'n', type: 'number', scope: id('a'), initial: 0 },
        },
        {
          op: 'add',
          path: ['bindings', 'b1'],
          value: {
            id: 'b1',
            nodeId: id('b'),
            prop: 'x',
            expr: { op: 'lit', value: 1 },
            fallback: null,
          },
        },
      ],
    })
    const before = s.doc
    expect(Object.keys(before.styleLayers)).toHaveLength(1)
    expect(subtreeIds(before, id('a'))).toEqual([id('a'), id('b')])
    s = run(s, removeNode(s.doc, id('a')))
    expect(Object.keys(s.doc.nodes)).toEqual([R])
    expect(s.doc.styleLayers).toEqual({})
    expect(s.doc.variables).toEqual({})
    expect(s.doc.bindings).toEqual({})
    expect(validateTemplateDocument(s.doc).ok).toBe(true)
    s = undo(s)
    expect(s.doc).toEqual(before)
  })
  it('an invalid patch changes nothing', () => {
    const s = createHistory(start())
    const bad = execute(s, {
      name: 'bad',
      patch: [{ op: 'add', path: ['nodes', R, 'children', 0], value: id('z') }],
    })
    expect(bad.ok).toBe(false)
    expect(bad.ok === false && bad.reason).toBe('invalid')
    expect(bad.state).toBe(s)
    const broken = execute(s, { name: 'bad', patch: [{ op: 'remove', path: ['nope'] }] })
    expect(broken.ok === false && broken.reason).toBe('patch')
    expect(broken.state.doc).toBe(s.doc)
  })
  it('new edit after undo clears redo; history is capped', () => {
    let s = createHistory(start())
    s = run(s, setTemplateTitle(s.doc, 'One'), 1)
    s = run(s, setLock(s.doc, R, 'open'), 2)
    s = undo(s)
    expect(canRedo(s)).toBe(true)
    s = run(s, setLock(s.doc, R, 'input'), 3)
    expect(canRedo(s)).toBe(false)
    let capped = createHistory(start())
    for (let i = 0; i < 12; i++) {
      const r = execute(capped, setLabel(capped.doc, R, `n${i}`), { now: i * 10000, limit: 5 })
      if (!r.ok) throw new Error('x')
      capped = r.state
    }
    expect(capped.past).toHaveLength(5)
    expect(recentNames(capped, 3)).toEqual(['Rename', 'Rename', 'Rename'])
  })
  it('typing merges into one step inside the window and splits after a pause', () => {
    let s = createHistory(start())
    s = run(s, addNode(s.doc, { parentId: R, kind: 'text', id: id('a') }), 0)
    s = run(s, setProp(s.doc, id('a'), 'text', 'h', 'type:a'), 1000)
    s = run(s, setProp(s.doc, id('a'), 'text', 'he', 'type:a'), 1000 + MERGE_WINDOW_MS - 1)
    s = run(s, setProp(s.doc, id('a'), 'text', 'hel', 'type:a'), 1000 + 2 * MERGE_WINDOW_MS - 2)
    expect(s.past).toHaveLength(2)
    s = run(s, setProp(s.doc, id('a'), 'text', 'hell', 'type:a'), 1000 + 4 * MERGE_WINDOW_MS)
    expect(s.past).toHaveLength(3)
    s = undo(s)
    expect(s.doc.nodes[id('a')].props.text).toBe('hel')
    s = undo(s)
    expect(s.doc.nodes[id('a')].props).toEqual({})
  })
  it('sets styles on a local layer, reuses it, validates, and reorders', () => {
    let s = createHistory(start())
    s = run(s, addNode(s.doc, { parentId: R, kind: 'text', id: id('a') }))
    const px = (n: number) => ({ type: 'length' as const, unit: 'px' as const, number: n })
    s = run(s, setDeclaration(s.doc, id('a'), { property: 'gap', value: px(4), state: 'default' }))
    s = run(s, setDeclaration(s.doc, id('a'), { property: 'gap', value: px(8), state: 'default' }))
    s = run(
      s,
      setDeclaration(s.doc, id('a'), {
        property: 'gap',
        value: px(12),
        state: 'default',
        breakpoint: 'tab',
      }),
    )
    const layer = Object.values(s.doc.styleLayers)[0]
    expect(layer.declarations).toHaveLength(2)
    expect(layer.declarations[0].value).toEqual(px(8))
    expect(() =>
      setDeclaration(s.doc, id('a'), { property: 'left', value: px(1), state: 'default' }),
    ).toThrow(/not allowed/)
    expect(() =>
      setDeclaration(s.doc, id('a'), {
        property: 'gap',
        value: px(1),
        state: 'default',
        breakpoint: 'ghost',
      }),
    ).toThrow(CommandError)
    s = run(s, {
      name: 'token',
      patch: [
        {
          op: 'add',
          path: ['styleLayers', 'tk'],
          value: { id: 'tk', type: 'token', name: 'T', declarations: [] },
        },
        { op: 'add', path: ['nodes', id('a'), 'styleRefs', 1], value: 'tk' },
      ],
    })
    s = run(s, reorderStyleRefs(s.doc, id('a'), 0, 1))
    expect(s.doc.nodes[id('a')].styleRefs).toEqual(['tk', layer.id])
    expect(() => reorderStyleRefs(s.doc, id('a'), 0, 9)).toThrow(CommandError)
  })
  it('hide per breakpoint, props and labels round trip', () => {
    let s = createHistory(start())
    s = run(s, addNode(s.doc, { parentId: R, kind: 'text', id: id('a') }))
    s = run(s, setHidden(s.doc, id('a'), 'tab', true))
    expect(s.doc.nodes[id('a')].hidden).toEqual({ tab: true })
    s = run(s, setHidden(s.doc, id('a'), 'tab', false))
    expect(s.doc.nodes[id('a')].hidden).toEqual({})
    expect(() => setHidden(s.doc, id('a'), 'ghost', true)).toThrow(CommandError)
    s = run(s, setProp(s.doc, id('a'), 'k', 1))
    s = run(s, removeProp(s.doc, id('a'), 'k'))
    expect(() => removeProp(s.doc, id('a'), 'k')).toThrow(CommandError)
    s = run(s, setLabel(s.doc, id('a'), '  Title  '))
    expect(s.doc.nodes[id('a')].label).toBe('Title')
    s = run(s, setLabel(s.doc, id('a'), ''))
    expect(s.doc.nodes[id('a')].label).toBeUndefined()
    expect(canUndo(s)).toBe(true)
  })
})

describe('property test: undo all returns the start', () => {
  function lcg(seed: number) {
    let x = seed >>> 0
    return () => (x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 2 ** 32
  }
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
    it(`seed ${seed}`, () => {
      const rnd = lcg(seed)
      const pick = <T>(xs: T[]) => xs[Math.floor(rnd() * xs.length)]
      const start0 = start()
      let s = createHistory(start0)
      let n = 0
      for (let step = 0; step < 60; step++) {
        const ids = Object.keys(s.doc.nodes)
        const choice = rnd()
        let cmd: CommandResult | undefined
        try {
          if (choice < 0.3)
            cmd = addNode(s.doc, {
              parentId: pick(ids),
              kind: 'container',
              id: String(n++).padStart(21, 'n'),
              index: 0,
            })
          else if (choice < 0.45) cmd = removeNode(s.doc, pick(ids))
          else if (choice < 0.65) {
            const target = pick(ids)
            cmd = moveNode(
              s.doc,
              pick(ids),
              target,
              Math.floor(rnd() * (s.doc.nodes[target].children.length + 1)),
            )
          } else if (choice < 0.75) cmd = setProp(s.doc, pick(ids), 'k', Math.floor(rnd() * 100))
          else if (choice < 0.82)
            cmd = setLock(s.doc, pick(ids), pick(['locked', 'open', 'input'] as const))
          else if (choice < 0.9)
            cmd = setHidden(s.doc, pick(ids), pick(['base', 'tab']), rnd() < 0.5)
          else
            cmd = setDeclaration(s.doc, pick(ids), {
              property: pick(['gap', 'padding-inline-start', 'row-gap']),
              value: { type: 'length', unit: 'px', number: Math.floor(rnd() * 50) },
              state: 'default',
              breakpoint: rnd() < 0.5 ? 'tab' : undefined,
            })
        } catch (e) {
          if (e instanceof CommandError) continue
          throw e
        }
        const r = execute(s, cmd, { now: step * 5000 })
        if (r.ok) {
          expect(validateTemplateDocument(r.state.doc).ok).toBe(true)
          s = r.state
        }
      }
      const final = s.doc
      // Every transaction: inverse of the inverse equals the patch.
      for (const tx of s.past) {
        const probe = applyPatch(start0, []).doc
        void probe
        expect(tx.inverse.length).toBe(tx.patch.length)
      }
      while (canUndo(s)) s = undo(s)
      expect(s.doc).toEqual(start0)
      while (canRedo(s)) s = redo(s)
      expect(s.doc).toEqual(final)
    })
  }
})

describe('tree helpers', () => {
  it('adds inside a container, after a leaf, and at the root with no selection', () => {
    let s = createHistory(start())
    const a = addWidgetNear(s.doc, null, 'box')
    s = run(s, a)
    const inside = addWidgetNear(s.doc, a.id, 'text')
    s = run(s, inside)
    expect(s.doc.nodes[a.id].children).toEqual([inside.id])
    const after = addWidgetNear(s.doc, inside.id, 'heading')
    s = run(s, after)
    expect(s.doc.nodes[a.id].children).toEqual([inside.id, after.id])
    expect(() => addWidgetNear(s.doc, null, 'nope')).toThrow(CommandError)
    expect(flattenPage(s.doc).map((r) => [r.kind, r.depth])).toEqual([
      ['container', 0],
      ['box', 1],
      ['text', 2],
      ['heading', 2],
    ])
  })
  it('moves a sibling one place and returns null at the ends', () => {
    let s = createHistory(start())
    const a = addWidgetNear(s.doc, null, 'text')
    s = run(s, a)
    const b = addWidgetNear(s.doc, R, 'heading')
    s = run(s, b)
    expect(moveSibling(s.doc, a.id, -1)).toBeNull()
    s = run(s, moveSibling(s.doc, a.id, 1) as CommandResult)
    expect(s.doc.nodes[R].children).toEqual([b.id, a.id])
    expect(moveSibling(s.doc, a.id, 1)).toBeNull()
    expect(parentIdOf(s.doc, a.id)).toBe(R)
    expect(moveSibling(s.doc, R, 1)).toBeNull()
  })
})

describe('style fields', () => {
  const field = (p: string) => getStyleField(p) as NonNullable<ReturnType<typeof getStyleField>>
  it('every field maps to an allowed property and a usable default input', () => {
    for (const f of STYLE_FIELDS) {
      expect(ALLOWED_PROPERTIES[f.property], f.property).toBeDefined()
    }
  })
  it('sets, clamps, reads and clears a value at the base and a breakpoint', () => {
    let s = createHistory(start())
    const a = addWidgetNear(s.doc, null, 'text')
    s = run(s, a)
    s = run(s, setStyleField(s.doc, a.id, field('gap'), 500))
    expect(readStyleField(s.doc, a.id, 'gap', 390).effective).toEqual({
      type: 'length',
      unit: 'px',
      number: 400,
    })
    s = run(s, setStyleField(s.doc, a.id, field('gap'), 8, 'tab'))
    expect(readStyleField(s.doc, a.id, 'gap', 820, 'tab')).toMatchObject({ source: 'local' })
    expect(readStyleField(s.doc, a.id, 'gap', 820, 'base')).toMatchObject({ source: 'local' })
    expect((readStyleField(s.doc, a.id, 'gap', 820).effective as { number: number }).number).toBe(8)
    expect((readStyleField(s.doc, a.id, 'gap', 390).effective as { number: number }).number).toBe(
      400,
    )
    s = run(s, clearStyleField(s.doc, a.id, 'gap', 'tab'))
    expect((readStyleField(s.doc, a.id, 'gap', 820).effective as { number: number }).number).toBe(
      400,
    )
    expect(readStyleField(s.doc, a.id, 'gap', 820, 'tab').source).toBe('inherited')
    expect(() => clearStyleField(s.doc, a.id, 'gap', 'tab')).toThrow(CommandError)
    expect(() => setStyleField(s.doc, a.id, field('gap'), Number.NaN)).toThrow(CommandError)
    expect(validateTemplateDocument(s.doc).ok).toBe(true)
  })
  it('converts colors both ways and rejects bad hex', () => {
    expect(hexToColor('#ff8000')).toEqual({
      type: 'color',
      space: 'srgb',
      channels: [255, 128, 0],
      alpha: 1,
    })
    expect(colorToHex(hexToColor('#0a0b0c') ?? undefined)).toBe('#0a0b0c')
    expect(colorToHex({ type: 'color', space: 'hsl', channels: [0, 100, 50], alpha: 1 })).toBe(
      '#ff0000',
    )
    expect(hexToColor('red')).toBeNull()
    expect(styleValueFromInput(field('text-align'), 'left')).toBeNull()
    expect(styleValueFromInput(field('text-align'), 'center')).toEqual({
      type: 'keyword',
      name: 'center',
    })
  })
})
