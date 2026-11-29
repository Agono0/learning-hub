/** JSON Canvas reader and writer, the app model mapping, editor operations. */
import { describe, expect, it } from 'vitest'
import {
  addCard,
  anchorPoint,
  canvasBounds,
  connectCards,
  containedIn,
  edgePath,
  facingSides,
  fromJsonCanvas,
  gridOfPages,
  moveCard,
  newCanvasId,
  normalizeColor,
  parseJsonCanvas,
  removeCard,
  removeEdge,
  resizeCard,
  serializeJsonCanvas,
  setCardColor,
  setCardText,
  setEdgeLabel,
  toJsonCanvas,
  treeOfPages,
  validateCanvasDoc,
  type CanvasDoc,
} from '../src/vault/index'

const sample = JSON.stringify({
  nodes: [
    { id: 'n1', type: 'text', x: 0, y: 0, width: 250, height: 60, text: 'Hello', color: '1' },
    { id: 'n2', type: 'file', x: 300, y: 0, width: 400, height: 300, file: 'Projects/Alpha.md' },
    { id: 'n3', type: 'link', x: 0, y: 200, width: 250, height: 100, url: 'https://example.com' },
    {
      id: 'n4',
      type: 'group',
      x: -50,
      y: -50,
      width: 900,
      height: 500,
      label: 'G',
      backgroundStyle: 'cover',
    },
    { id: 'n5', type: 'file', x: 0, y: 400, width: 200, height: 200, file: 'attachments/a.png' },
  ],
  edges: [{ id: 'e1', fromNode: 'n1', toNode: 'n2', toEnd: 'arrow', label: 'see', color: '#ABC' }],
})

describe('parseJsonCanvas', () => {
  it('reads a valid canvas without issues', () => {
    const { canvas, issues } = parseJsonCanvas(sample)
    expect(issues).toEqual([])
    expect(canvas.nodes).toHaveLength(5)
    expect(canvas.edges[0]).toMatchObject({ color: '#aabbcc', label: 'see' })
  })
  it('keeps what it can and reports what it cannot', () => {
    const { canvas, issues } = parseJsonCanvas(
      JSON.stringify({
        nodes: [
          { id: 'a', type: 'text', x: 1.6, y: 2, width: 10, height: 999999999, text: 5 },
          { id: 'a', type: 'text', x: 0, y: 0, width: 50, height: 50 },
          { id: 'b', type: 'weird', x: 0, y: 0, width: 50, height: 50 },
          { type: 'text', x: 0, y: 0, width: 50, height: 50 },
          { id: 'c', type: 'file', x: 0, y: 0, width: 50, height: 50 },
          'nope',
        ],
        edges: [
          { id: 'e', fromNode: 'a', toNode: 'zzz' },
          { id: 'f', fromNode: 'a', toNode: 'a', fromSide: 'middle', toSide: 'left' },
        ],
      }),
    )
    expect(canvas.nodes).toHaveLength(1)
    expect(canvas.nodes[0]).toMatchObject({ x: 2, width: 20, height: 100000, text: '' })
    expect(canvas.edges).toEqual([{ id: 'f', fromNode: 'a', toNode: 'a', toSide: 'left' }])
    expect(issues.length).toBe(6)
  })
  it('returns an empty canvas for bad input, never throws', () => {
    for (const src of ['', '{', '[]', 'null', '"x"', '{"nodes":5,"edges":"x"}']) {
      const r = parseJsonCanvas(src)
      expect(r.canvas).toEqual({ nodes: [], edges: [] })
    }
    expect(parseJsonCanvas('{').issues[0]?.severity).toBe('error')
  })
  it('clamps coordinates', () => {
    const { canvas } = parseJsonCanvas(
      JSON.stringify({
        nodes: [{ id: 'a', type: 'text', x: 1e12, y: -1e12, width: 50, height: 50, text: '' }],
      }),
    )
    expect(canvas.nodes[0]).toMatchObject({ x: 1_000_000, y: -1_000_000 })
  })
  it('drops file subpaths that do not start with #', () => {
    const { canvas } = parseJsonCanvas(
      JSON.stringify({
        nodes: [
          {
            id: 'a',
            type: 'file',
            file: 'x.md',
            subpath: 'bad',
            x: 0,
            y: 0,
            width: 50,
            height: 50,
          },
        ],
      }),
    )
    expect(canvas.nodes[0]).not.toHaveProperty('subpath')
  })
  it('refuses oversized input', () => {
    expect(parseJsonCanvas(' '.repeat(9 * 1024 * 1024)).issues[0]?.message).toMatch(/too large/)
  })
})

describe('colors', () => {
  it('accepts presets and hex, rejects everything else', () => {
    expect(normalizeColor('3')).toBe('3')
    expect(normalizeColor(4)).toBe('4')
    expect(normalizeColor('#FFF')).toBe('#ffffff')
    expect(normalizeColor('red')).toBeUndefined()
    expect(normalizeColor('7')).toBeUndefined()
    expect(normalizeColor('javascript:alert(1)')).toBeUndefined()
  })
})

describe('serializeJsonCanvas', () => {
  it('writes tab-indented JSON with spec key order that reads back equal', () => {
    const { canvas } = parseJsonCanvas(sample)
    const text = serializeJsonCanvas(canvas)
    expect(text.startsWith('{\n\t"nodes"')).toBe(true)
    expect(text.indexOf('"id"')).toBeLessThan(text.indexOf('"type"'))
    expect(parseJsonCanvas(text).canvas).toEqual(canvas)
  })
})

describe('model mapping', () => {
  const paths = new Map([
    ['Projects/Alpha.md', 'PAGE1'],
    ['attachments/a.png', 'FILE1'],
  ])
  const resolveIn = {
    pageIdForPath: (p: string) => (p.endsWith('.md') ? (paths.get(p) ?? null) : null),
    fileIdForPath: (p: string) => (p.endsWith('.md') ? null : (paths.get(p) ?? null)),
  }
  it('turns file nodes into page, file and unresolved cards', () => {
    const doc = fromJsonCanvas(parseJsonCanvas(sample).canvas, resolveIn)
    expect(doc.nodes.map((n) => n.type)).toEqual(['text', 'page', 'link', 'group', 'file'])
    const none = fromJsonCanvas(parseJsonCanvas(sample).canvas, {
      pageIdForPath: () => null,
      fileIdForPath: () => null,
    })
    expect(none.nodes[1]).toMatchObject({ type: 'unresolved', path: 'Projects/Alpha.md' })
  })
  it('round trips through paths', () => {
    const raw = parseJsonCanvas(sample).canvas
    const doc = fromJsonCanvas(raw, resolveIn)
    const back = toJsonCanvas(doc, {
      pagePath: (id) => (id === 'PAGE1' ? 'Projects/Alpha.md' : null),
      filePath: (id) => (id === 'FILE1' ? 'attachments/a.png' : null),
    })
    expect(back).toEqual(raw)
  })
  it('writes a text card for a page that is not in the export', () => {
    const doc: CanvasDoc = {
      nodes: [{ id: 'a', type: 'page', pageId: 'X', x: 0, y: 0, width: 100, height: 100 }],
      edges: [],
    }
    const raw = toJsonCanvas(doc, { pagePath: () => null, filePath: () => null })
    expect(raw.nodes[0]).toMatchObject({
      type: 'text',
      text: expect.stringContaining('not included'),
    })
  })
  it('drops edges whose card is gone', () => {
    const doc: CanvasDoc = {
      nodes: [{ id: 'a', type: 'text', text: '', x: 0, y: 0, width: 50, height: 50 }],
      edges: [{ id: 'e', fromNode: 'a', toNode: 'gone' }],
    }
    expect(toJsonCanvas(doc, { pagePath: () => null, filePath: () => null }).edges).toEqual([])
  })
})

describe('validateCanvasDoc', () => {
  const ok = (v: unknown) => validateCanvasDoc(v)
  const text = { id: 'a', type: 'text', text: 'x', x: 0, y: 0, width: 100, height: 100 }
  it('accepts a good document', () => {
    expect(ok({ nodes: [text], edges: [] }).ok).toBe(true)
  })
  it('refuses bad shapes with a reason', () => {
    expect(ok(null)).toEqual({ ok: false, error: 'Canvas must be an object' })
    expect(ok({ nodes: [text, text], edges: [] }).ok).toBe(false)
    expect(ok({ nodes: [{ ...text, x: 1.5 }], edges: [] }).ok).toBe(false)
    expect(ok({ nodes: [{ ...text, width: 5 }], edges: [] }).ok).toBe(false)
    expect(ok({ nodes: [{ ...text, color: 'red' }], edges: [] }).ok).toBe(false)
    expect(
      ok({ nodes: [{ ...text, type: 'link', url: 'javascript:alert(1)' }], edges: [] }).ok,
    ).toBe(false)
    expect(ok({ nodes: [{ ...text, type: 'page', pageId: 'short' }], edges: [] }).ok).toBe(false)
    expect(ok({ nodes: [text], edges: [{ id: 'e', fromNode: 'a', toNode: 'b' }] }).ok).toBe(false)
  })
})

describe('editing operations', () => {
  const empty: CanvasDoc = { nodes: [], edges: [] }
  it('adds a centered card and puts groups behind', () => {
    let d = addCard(empty, { type: 'text', text: 'hi' }, 500, 300, 'a')
    expect(d.nodes[0]).toMatchObject({ x: 375, y: 270, width: 250, height: 60 })
    d = addCard(d, { type: 'group', label: 'G' }, 0, 0, 'g')
    expect(d.nodes.map((n) => n.id)).toEqual(['g', 'a'])
  })
  it('moves a group together with the cards inside it', () => {
    let d = addCard(empty, { type: 'group' }, 300, 200, 'g')
    d = addCard(d, { type: 'text' }, 300, 200, 'in')
    d = addCard(d, { type: 'text' }, 5000, 5000, 'out')
    d = moveCard(d, 'g', 10, 20)
    const pos = (id: string) => {
      const n = d.nodes.find((x) => x.id === id)!
      return [n.x, n.y]
    }
    expect(pos('in')).toEqual([175 + 10, 170 + 20])
    expect(pos('out')).toEqual([5000 - 125, 5000 - 30])
  })
  it('resizes within limits and edits text and color', () => {
    let d = addCard(empty, { type: 'text' }, 0, 0, 'a')
    d = resizeCard(d, 'a', 1, 1e9)
    expect(d.nodes[0]).toMatchObject({ width: 20, height: 100000 })
    d = setCardText(d, 'a', 'new')
    d = setCardColor(d, 'a', '2')
    expect(d.nodes[0]).toMatchObject({ text: 'new', color: '2' })
    d = setCardColor(d, 'a', undefined)
    expect(d.nodes[0]).not.toHaveProperty('color')
  })
  it('connects once, never to itself, and removes edges with their card', () => {
    let d = addCard(addCard(empty, { type: 'text' }, 0, 0, 'a'), { type: 'text' }, 1000, 0, 'b')
    d = connectCards(d, 'a', 'b', 'e')
    expect(d.edges[0]).toMatchObject({ fromSide: 'right', toSide: 'left' })
    expect(connectCards(d, 'a', 'b', 'e2')).toBe(d)
    expect(connectCards(d, 'a', 'a')).toBe(d)
    expect(connectCards(d, 'a', 'zzz')).toBe(d)
    d = setEdgeLabel(d, 'e', 'because')
    expect(d.edges[0]?.label).toBe('because')
    d = setEdgeLabel(d, 'e', '  ')
    expect(d.edges[0]).not.toHaveProperty('label')
    expect(removeEdge(d, 'e').edges).toEqual([])
    expect(removeCard(d, 'a').edges).toEqual([])
    expect(removeCard(d, 'nope')).toBe(d)
  })
  it('generates 16 hex character ids', () => {
    expect(newCanvasId()).toMatch(/^[0-9a-f]{16}$/)
  })
})

describe('geometry', () => {
  const r = { x: 0, y: 0, width: 100, height: 50 }
  it('finds anchors and facing sides', () => {
    expect(anchorPoint(r, 'right')).toEqual({ x: 100, y: 25 })
    expect(anchorPoint(r, 'top')).toEqual({ x: 50, y: 0 })
    expect(facingSides(r, { ...r, x: 500 })).toEqual(['right', 'left'])
    expect(facingSides(r, { ...r, y: -500 })).toEqual(['top', 'bottom'])
  })
  it('tests containment and bounds', () => {
    expect(containedIn({ x: 10, y: 10, width: 10, height: 10 }, r)).toBe(true)
    expect(containedIn({ x: 95, y: 10, width: 10, height: 10 }, r)).toBe(false)
    expect(canvasBounds({ nodes: [], edges: [] })).toEqual({ x: 0, y: 0, width: 800, height: 600 })
    const d = addCard(
      addCard({ nodes: [], edges: [] }, { type: 'text' }, 0, 0, 'a'),
      { type: 'text' },
      1000,
      500,
      'b',
    )
    expect(canvasBounds(d)).toEqual({ x: -125, y: -30, width: 1250, height: 560 })
  })
  it('draws a cubic path', () => {
    expect(edgePath({ x: 0, y: 0 }, 'right', { x: 400, y: 0 }, 'left')).toMatch(
      /^M 0 0 C 200 0, 200 0, 400 0$/,
    )
  })
})

describe('layouts', () => {
  it('lays pages on a grid', () => {
    const d = gridOfPages(['a', 'b', 'c', 'd', 'e'])
    expect(d.nodes).toHaveLength(5)
    expect(d.nodes[3]).toMatchObject({ x: 0, y: 340 })
    expect(new Set(d.nodes.map((n) => n.id)).size).toBe(5)
  })
  it('lays a tree with parents over their children and one edge per child', () => {
    const d = treeOfPages([
      { id: 'r', parentId: null },
      { id: 'a', parentId: 'r' },
      { id: 'b', parentId: 'r' },
    ])
    const at = (id: string) => d.nodes.find((n) => n.id === `page-${id}`)!
    expect(at('r').y).toBe(0)
    expect(at('a').y).toBe(at('b').y)
    expect(at('r').x).toBe((at('a').x + at('b').x) / 2)
    expect(d.edges).toHaveLength(2)
  })
  it('does not loop on a cycle', () => {
    const d = treeOfPages([
      { id: 'a', parentId: 'b' },
      { id: 'b', parentId: 'a' },
    ])
    expect(d.nodes).toHaveLength(0)
  })
})
