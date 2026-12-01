import { describe, expect, it } from 'vitest'
import {
  DEFAULT_BREAKPOINTS,
  parseTemplateDocument,
  resolveNodeStyle,
  type Declaration,
  type StyleLayer,
  type TemplateDocument,
} from '../src/template-doc'
import {
  applyPatch,
  explainNodeStyle,
  styleSources,
  tokenizeLocalLayer,
} from '../src/template-editor'

const N1 = 'a'.repeat(21)
const N2 = 'b'.repeat(21)
const px = (n: number) => ({ type: 'length' as const, unit: 'px' as const, number: n })
const decl = (property: string, value: Declaration['value'], extra: Partial<Declaration> = {}) =>
  ({ property, value, state: 'default', ...extra }) as Declaration

function docWith(layers: StyleLayer[], refs: string[]): TemplateDocument {
  const r = parseTemplateDocument({
    schema: 1,
    templateId: 't',
    title: 'T',
    pages: [{ id: 'p', title: 'P', root: N1 }],
    nodes: {
      [N1]: { id: N1, kind: 'container', children: [N2] },
      [N2]: { id: N2, kind: 'text', styleRefs: refs },
    },
    styleLayers: Object.fromEntries(layers.map((l) => [l.id, l])),
    breakpoints: DEFAULT_BREAKPOINTS,
  })
  if (!r.ok) throw new Error(JSON.stringify(r.issues))
  return r.doc
}

const localLayer = (declarations: Declaration[]): StyleLayer =>
  ({ id: 'local-b', type: 'local', nodeId: N2, declarations }) as StyleLayer
const tokenLayer = (id: string, name: string, declarations: Declaration[]): StyleLayer =>
  ({ id, type: 'token', name, declarations }) as StyleLayer

describe('style sources (VTB-241 rule 1)', () => {
  it('lists the layers in merge order and marks the node own layer as the edit target', () => {
    const kind: StyleLayer = {
      id: 'kd-text',
      type: 'kindDefault',
      kind: 'text',
      declarations: [decl('font-size', px(16))],
    }
    const doc = docWith(
      [kind, tokenLayer('tok-1', 'Body', []), localLayer([])],
      ['tok-1', 'local-b'],
    )
    const sources = styleSources(doc, N2)
    expect(sources.map((s) => s.id)).toEqual(['kd-text', 'tok-1', 'local-b'])
    expect(sources.map((s) => s.isEditTarget)).toEqual([false, false, true])
    expect(sources[1].name).toBe('Body')
  })
  it('returns nothing for a node that does not exist', () => {
    const doc = docWith([localLayer([])], ['local-b'])
    expect(styleSources(doc, 'c'.repeat(21))).toEqual([])
  })
})

describe('effective style (VTB-241 rules 2 and 6)', () => {
  it('names the layer and breakpoint that won each property', () => {
    const base = tokenLayer('tok-base', 'Body', [decl('font-size', px(16))])
    const wide = localLayer([decl('font-size', px(24), { breakpoint: 'tablet' })])
    const doc = docWith([base, wide], ['tok-base', 'local-b'])

    const phone = explainNodeStyle(doc, N2, { width: 390 })
    const size = phone.find((r) => r.property === 'font-size')!
    expect(size.layerId).toBe('tok-base')
    expect(size.layerType).toBe('token')
    expect(size.layerName).toBe('Body')
    expect(size.breakpoint).toBe('base')

    const tablet = explainNodeStyle(doc, N2, { width: 820 }).find(
      (r) => r.property === 'font-size',
    )!
    expect(tablet.layerId).toBe('local-b')
    expect(tablet.breakpoint).toBe('tablet')
  })
  it('flags a value that points at a token the document does not define', () => {
    const doc = docWith([localLayer([decl('color', { type: 'token', ref: 'gone' })])], ['local-b'])
    const row = explainNodeStyle(doc, N2, { width: 390 }).find((r) => r.property === 'color')!
    expect(row.missingToken).toBe(true)
  })
  it('agrees with resolveNodeStyle on every property', () => {
    const doc = docWith(
      [
        tokenLayer('tok-base', 'Body', [decl('font-size', px(16)), decl('gap', px(4))]),
        localLayer([decl('font-size', px(20), { breakpoint: 'tablet' })]),
      ],
      ['tok-base', 'local-b'],
    )
    for (const width of [390, 820, 1280]) {
      const merged = resolveNodeStyle(doc, N2, { width })
      const rows = explainNodeStyle(doc, N2, { width })
      expect(Object.keys(merged).sort()).toEqual(rows.map((r) => r.property).sort())
      for (const row of rows) expect(merged[row.property]).toEqual(row.value)
    }
  })
})

describe('turning a local layer into a token (VTB-241 rule 3)', () => {
  const local = () =>
    localLayer([decl('font-size', px(20)), decl('gap', px(6), { breakpoint: 'tablet' })])

  it('moves the declarations to a named token layer and keeps rendering identical', () => {
    const doc = docWith([local()], ['local-b'])
    const before = [390, 820, 1280].map((width) => resolveNodeStyle(doc, N2, { width }))

    const cmd = tokenizeLocalLayer(doc, N2, '  Body text ')
    const after = applyPatch(doc, cmd.patch).doc
    const reparsed = parseTemplateDocument(after)
    expect(reparsed.ok).toBe(true)

    expect([390, 820, 1280].map((width) => resolveNodeStyle(after, N2, { width }))).toEqual(before)
    expect(after.nodes[N2].styleRefs).toHaveLength(1)
    const ref = after.nodes[N2].styleRefs[0]
    expect(after.styleLayers[ref].type).toBe('token')
    expect(after.styleLayers[ref].name).toBe('Body text')
    expect(after.tokens['Body text']).toBe(ref)
    expect(after.styleLayers['local-b']).toBeUndefined()
    expect(after.styleLayers[ref].declarations).toHaveLength(2)
  })
  it('refuses a name that is already used, an empty name and a node with no local layer', () => {
    const doc = docWith([local(), tokenLayer('tok-1', 'Body', [])], ['local-b'])
    expect(() => tokenizeLocalLayer(doc, N2, 'Body')).toThrow(/already used/)
    expect(() => tokenizeLocalLayer(doc, N2, '   ')).toThrow(/empty/)
    expect(() => tokenizeLocalLayer(doc, N2, 'x'.repeat(41))).toThrow(/40/)
    expect(() => tokenizeLocalLayer(doc, N1, 'Body 2')).toThrow(/no local style/)
    expect(() => tokenizeLocalLayer(doc, 'c'.repeat(21), 'Body 2')).toThrow(/not found/)
  })
  it('picks an id that is free when the token id is taken', () => {
    const doc = docWith([local()], ['local-b'])
    const withTaken = { ...doc, styleLayers: { ...doc.styleLayers } }
    const first = applyPatch(withTaken, tokenizeLocalLayer(withTaken, N2, 'One').patch).doc
    const again = docWith([local(), tokenLayer('token-b', 'Other', [])], ['local-b'])
    const cmd = tokenizeLocalLayer(again, N2, 'Two')
    expect(cmd.patch[0]).toMatchObject({ op: 'add', path: ['styleLayers', 'token-b-2'] })
    expect(Object.keys(first.styleLayers)).toContain('token-b')
  })
})
