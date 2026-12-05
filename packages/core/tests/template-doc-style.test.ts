import { describe, expect, it } from 'vitest'
import {
  ALLOWED_PROPERTY_NAMES,
  DEFAULT_BREAKPOINTS,
  breakpointMatches,
  cascadeOrder,
  deleteBreakpoint,
  deleteToken,
  matchingBreakpoints,
  nearestProperty,
  parseTemplateDocument,
  resolveFont,
  resolveNodeStyle,
  resolvedToCss,
  validateBreakpoints,
  validateDeclaration,
  valueToCss,
  type Declaration,
  type StyleLayer,
  type TemplateDocument,
} from '../src/template-doc'

const N1 = 'a'.repeat(21)
const N2 = 'b'.repeat(21)

const px = (n: number) => ({ type: 'length' as const, unit: 'px' as const, number: n })
const kw = (name: string) => ({ type: 'keyword' as const, name })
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
const layer = (id: string, declarations: Declaration[], extra: Partial<StyleLayer> = {}) =>
  ({ id, type: 'token', name: id, declarations, ...extra }) as StyleLayer

describe('allowed properties', () => {
  it('accepts listed properties and rejects physical ones with a suggestion', () => {
    expect(validateDeclaration(decl('padding-inline-start', px(8)))).toBeNull()
    expect(validateDeclaration(decl('left', px(8)))).toContain('margin-inline-start')
    expect(validateDeclaration(decl('width', px(8)))).toContain('inline-size')
  })
  it('rejects fixed and absolute position', () => {
    expect(validateDeclaration(decl('position', kw('fixed')))).toContain('does not allow')
    expect(validateDeclaration(decl('position', kw('absolute')))).toContain('does not allow')
    expect(validateDeclaration(decl('position', kw('sticky')))).toBeNull()
  })
  it('enforces ranges', () => {
    expect(validateDeclaration(decl('font-size', px(7)))).toContain('minimum')
    expect(validateDeclaration(decl('font-size', px(161)))).toContain('maximum')
    expect(
      validateDeclaration(decl('font-size', { type: 'length', unit: 'rem', number: 1 })),
    ).toBeNull()
    expect(validateDeclaration(decl('border-radius', px(1000)))).toContain('maximum')
    expect(validateDeclaration(decl('opacity', { type: 'number', number: 1.2 }))).toContain(
      'maximum',
    )
  })
  it('rejects the wrong value type and breakpoint on a fixed property', () => {
    expect(validateDeclaration(decl('color', px(3)))).toContain('does not accept')
    expect(
      validateDeclaration(
        decl('font-family', { type: 'font', id: 'sans' }, { breakpoint: 'tablet' }),
      ),
    ).toContain('per breakpoint')
  })
  it('allows up to 3 shadows and no array elsewhere', () => {
    const sh = {
      type: 'shadow' as const,
      x: 0,
      y: 1,
      blur: 4,
      spread: 0,
      color: { space: 'srgb' as const, channels: [0, 0, 0] },
    }
    expect(validateDeclaration(decl('box-shadow', [sh, sh, sh]))).toBeNull()
    expect(validateDeclaration(decl('box-shadow', [sh, sh, sh, sh]))).toContain('at most')
    expect(validateDeclaration(decl('gap', [px(1), px(2)]))).toContain('single value')
    expect(validateDeclaration(decl('box-shadow', { ...sh, blur: 101 }))).toContain('blur')
  })
  it('lists no physical property', () => {
    for (const bad of ['left', 'right', 'top', 'bottom', 'width', 'height', 'margin-left']) {
      expect(ALLOWED_PROPERTY_NAMES).not.toContain(bad)
    }
    expect(nearestProperty('font-sise')).toBe('font-size')
  })
  it('keeps the property list stable (snapshot for review)', () => {
    expect(ALLOWED_PROPERTY_NAMES).toMatchSnapshot()
  })
})

describe('breakpoints', () => {
  it('validates the default set and rejects mixed or duplicate sets', () => {
    expect(validateBreakpoints(DEFAULT_BREAKPOINTS)).toEqual([])
    expect(
      validateBreakpoints([
        { id: 'a', label: 'a', condition: { type: 'none' } },
        { id: 'b', label: 'b', condition: { type: 'minWidth', px: 600 } },
        { id: 'c', label: 'c', condition: { type: 'maxWidth', px: 300 } },
      ]).some((e) => e.includes('mixed')),
    ).toBe(true)
    expect(
      validateBreakpoints([{ id: 'a', label: 'a', condition: { type: 'minWidth', px: 1 } }])[0],
    ).toContain('base')
  })
  it('matches at the cascade widths', () => {
    const at = (w: number) => matchingBreakpoints(DEFAULT_BREAKPOINTS, w).map((b) => b.id)
    expect(at(320)).toEqual(['base'])
    expect(at(639)).toEqual(['base'])
    expect(at(640)).toEqual(['base', 'tablet'])
    expect(at(1023)).toEqual(['base', 'tablet'])
    expect(at(1024)).toEqual(['base', 'tablet', 'desktop'])
    expect(at(1920)).toEqual(['base', 'tablet', 'desktop'])
  })
  it('orders max-width sets with the narrowest last', () => {
    const bps = [
      { id: 'phone', label: 'p', condition: { type: 'maxWidth' as const, px: 480 } },
      { id: 'base', label: 'b', condition: { type: 'none' as const } },
      { id: 'tab', label: 't', condition: { type: 'maxWidth' as const, px: 900 } },
    ]
    expect(cascadeOrder(bps).map((b) => b.id)).toEqual(['base', 'tab', 'phone'])
    expect(breakpointMatches(bps[0], 500)).toBe(false)
  })
  it('deleting a breakpoint never silently drops declarations', () => {
    const doc = docWith(
      [
        layer('L', [
          decl('gap', px(4)),
          decl('gap', px(8), { breakpoint: 'tablet' }),
          decl('padding-inline-start', px(8), { breakpoint: 'tablet' }),
        ]),
      ],
      ['L'],
    )
    const merged = deleteBreakpoint(doc, 'tablet', 'merge-into-previous')
    expect(merged.moved).toBe(1)
    expect(merged.dropped).toBe(1)
    const decls = merged.doc.styleLayers.L.declarations
    expect(decls.find((d) => d.property === 'padding-inline-start')?.breakpoint).toBeUndefined()
    expect(decls.find((d) => d.property === 'gap')?.value).toEqual(px(4))
    const dropped = deleteBreakpoint(doc, 'tablet', 'delete-declarations')
    expect(dropped.doc.styleLayers.L.declarations).toHaveLength(1)
    expect(() => deleteBreakpoint(doc, 'base', 'merge-into-previous')).toThrow()
    expect(doc.styleLayers.L.declarations).toHaveLength(3)
  })
})

describe('style merge', () => {
  it('a later layer wins and reordering flips the winner', () => {
    const a = layer('A', [decl('gap', px(1))])
    const b = layer('B', [decl('gap', px(2))])
    expect(resolveNodeStyle(docWith([a, b], ['A', 'B']), N2, { width: 300 }).gap).toEqual(px(2))
    expect(resolveNodeStyle(docWith([a, b], ['B', 'A']), N2, { width: 300 }).gap).toEqual(px(1))
  })
  it('a breakpoint beats a later base layer', () => {
    const a = layer('A', [decl('gap', px(10), { breakpoint: 'tablet' })])
    const b = layer('B', [decl('gap', px(2))])
    const doc = docWith([a, b], ['A', 'B'])
    expect(resolveNodeStyle(doc, N2, { width: 700 }).gap).toEqual(px(10))
    expect(resolveNodeStyle(doc, N2, { width: 300 }).gap).toEqual(px(2))
  })
  it('state applies only when matching', () => {
    const a = layer('A', [
      decl('opacity', { type: 'number', number: 1 }),
      decl('opacity', { type: 'number', number: 0.5 }, { state: 'hover' }),
    ])
    const doc = docWith([a], ['A'])
    expect(resolveNodeStyle(doc, N2, { width: 300 }).opacity).toEqual({ type: 'number', number: 1 })
    expect(resolveNodeStyle(doc, N2, { width: 300, state: 'hover' }).opacity).toEqual({
      type: 'number',
      number: 0.5,
    })
  })
  it('kind defaults sit under node layers', () => {
    const k = layer('K', [decl('gap', px(1)), decl('row-gap', px(9))], {
      type: 'kindDefault',
      kind: 'text',
      name: undefined,
    })
    const a = layer('A', [decl('gap', px(2))])
    const out = resolveNodeStyle(docWith([k, a], ['A']), N2, { width: 300 })
    expect(out.gap).toEqual(px(2))
    expect(out['row-gap']).toEqual(px(9))
  })
  it('is deterministic', () => {
    const doc = docWith(
      [
        layer('A', [
          decl('gap', px(1)),
          decl('color', { type: 'color', space: 'srgb', channels: [1, 2, 3], alpha: 1 }),
        ]),
      ],
      ['A'],
    )
    expect(JSON.stringify(resolveNodeStyle(doc, N2, { width: 800 }))).toBe(
      JSON.stringify(resolveNodeStyle(doc, N2, { width: 800 })),
    )
  })
  it('refuses to delete a token in use and lists the nodes', () => {
    const doc = docWith([layer('A', [decl('gap', px(1))])], ['A'])
    const r = deleteToken(doc, 'A')
    expect(r).toEqual({ ok: false, inUseBy: [N2] })
    const free = docWith([layer('A', [decl('gap', px(1))])], [])
    const ok = deleteToken(free, 'A')
    expect(ok.ok && ok.doc.styleLayers.A).toBeUndefined()
  })
  it('prints typed values as CSS without raw text or remote urls', () => {
    expect(valueToCss(px(0))).toBe('0')
    expect(valueToCss({ type: 'length', unit: 'percent', number: 50 })).toBe('50%')
    expect(valueToCss({ type: 'color', space: 'srgb', channels: [300, -4, 9], alpha: 0.5 })).toBe(
      'rgb(255 0 9 / 0.5)',
    )
    expect(valueToCss({ type: 'token', ref: 'color primary!' })).toBe('var(--color-primary-)')
    expect(valueToCss({ type: 'asset', hash: 'f'.repeat(64) })).not.toContain('http')
    const css = resolvedToCss({ gap: px(4), display: kw('flex') })
    expect(css).toEqual({ gap: '4px', display: 'flex' })
  })
})

describe('fonts', () => {
  it('falls back for an unknown id and flags it', () => {
    expect(resolveFont('nope')).toMatchObject({ fellBack: true })
    expect(resolveFont('serif').fellBack).toBe(false)
  })
  it('uses the Arabic stack for Arabic runs', () => {
    expect(resolveFont('mono', 'ar-EG').stack).toContain('Naskh')
    expect(resolveFont('mono', 'en').stack).toContain('mono')
  })
})
