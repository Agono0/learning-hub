import { describe, expect, it } from 'vitest'
import {
  TEMPLATE_LIMITS,
  newNodeId,
  parseTemplateDocument,
  serializeTemplateDocument,
  validateTemplateDocument,
  type TemplateDocument,
} from '../src/template-doc'

const id = (n: number) => 'n'.repeat(1) + String(n).padStart(20, '0')

function node(n: number, children: number[] = [], extra: Record<string, unknown> = {}) {
  return {
    id: id(n),
    kind: 'container',
    props: {},
    children: children.map(id),
    styleRefs: [],
    lock: 'locked',
    hidden: {},
    ...extra,
  }
}

function base(): Record<string, unknown> {
  return {
    schema: 1,
    templateId: 'tpl-1',
    title: 'Test template',
    pages: [{ id: 'p1', title: 'Home', root: id(1) }],
    nodes: { [id(1)]: node(1, [2, 3]), [id(2)]: node(2), [id(3)]: node(3) },
    breakpoints: [
      { id: 'base', label: 'Phone', condition: { type: 'none' } },
      { id: 'tab', label: 'Tablet', condition: { type: 'minWidth', px: 640 } },
    ],
  }
}

function parsed(over: Record<string, unknown> = {}): TemplateDocument {
  const r = parseTemplateDocument({ ...base(), ...over })
  if (!r.ok) throw new Error(JSON.stringify(r.issues))
  return r.doc
}

describe('parseTemplateDocument', () => {
  it('round-trips unchanged through serialize and parse', () => {
    const doc = parsed()
    const text = serializeTemplateDocument(doc)
    const again = parseTemplateDocument(text)
    expect(again.ok).toBe(true)
    if (again.ok) expect(serializeTemplateDocument(again.doc)).toBe(text)
  })

  it('rejects an unknown top-level key', () => {
    const r = parseTemplateDocument({ ...base(), surprise: 1 })
    expect(r.ok).toBe(false)
  })

  it('rejects bad JSON text and an oversize document', () => {
    expect(parseTemplateDocument('{nope').ok).toBe(false)
    const big = parseTemplateDocument('x'.repeat(TEMPLATE_LIMITS.maxJsonBytes + 1))
    expect(big.ok).toBe(false)
    if (!big.ok) expect(big.issues[0].message).toContain('maxJsonBytes')
  })

  it('rejects a node id of the wrong shape and extra node keys', () => {
    const doc = base()
    ;(doc.nodes as Record<string, unknown>)['short'] = { ...node(9), id: 'short' }
    expect(parseTemplateDocument(doc).ok).toBe(false)
    const doc2 = base()
    ;(doc2.nodes as Record<string, Record<string, unknown>>)[id(2)].script = 'alert(1)'
    expect(parseTemplateDocument(doc2).ok).toBe(false)
  })

  it('rejects a raw CSS string where a typed value is required', () => {
    const doc = base()
    doc.styleLayers = {
      l1: {
        id: 'l1',
        type: 'token',
        name: 'a',
        declarations: [{ property: 'color', value: 'red' }],
      },
    }
    expect(parseTemplateDocument(doc).ok).toBe(false)
  })

  it('creates 21 character ids that match the pattern', () => {
    const a = newNodeId()
    expect(a).toMatch(/^[A-Za-z0-9_-]{21}$/)
    expect(newNodeId()).not.toBe(a)
  })
})

describe('validateTemplateDocument', () => {
  it('accepts a valid document', () => {
    const r = validateTemplateDocument(parsed())
    expect(r.ok).toBe(true)
    expect(r.errors).toEqual([])
  })

  it('refuses a document with a newer schema', () => {
    const r = validateTemplateDocument(parsed({ schema: 2 }))
    expect(r.errors[0].code).toBe('schema-newer')
  })

  it('names a dangling child with the node id', () => {
    const doc = parsed()
    doc.nodes[id(2)].children = [id(99)]
    const r = validateTemplateDocument(doc)
    expect(r.errors.find((e) => e.code === 'dangling-child')?.nodeId).toBe(id(2))
  })

  it('names a cycle', () => {
    const doc = parsed()
    doc.nodes[id(3)].children = [id(1)]
    const r = validateTemplateDocument(doc)
    expect(r.errors.some((e) => e.code === 'cycle' || e.code === 'page-root-has-parent')).toBe(true)
  })

  it('names a second parent', () => {
    const doc = parsed()
    doc.nodes[id(3)].children = [id(2)]
    const r = validateTemplateDocument(doc)
    expect(r.errors.find((e) => e.code === 'second-parent')?.nodeId).toBe(id(2))
  })

  it('rejects a missing page root and a shared root', () => {
    const doc = parsed()
    doc.pages = [{ id: 'p1', title: 'Home', root: id(50) }]
    expect(validateTemplateDocument(doc).errors[0].code).toBe('page-root-missing')
    const doc2 = parsed()
    doc2.pages = [
      { id: 'p1', title: 'A', root: id(1) },
      { id: 'p2', title: 'B', root: id(1) },
    ]
    expect(validateTemplateDocument(doc2).errors.some((e) => e.code === 'shared-page-root')).toBe(
      true,
    )
  })

  it('enforces the node limit and names it', () => {
    const doc = parsed()
    const kids: number[] = []
    for (let i = 10; i < 10 + TEMPLATE_LIMITS.maxNodesPerPage + 1; i++) {
      doc.nodes[id(i)] = node(i) as TemplateDocument['nodes'][string]
      kids.push(i)
    }
    doc.nodes[id(1)].children = kids.map(id)
    const r = validateTemplateDocument(doc)
    expect(r.errors.some((e) => e.limit === 'maxNodesPerPage')).toBe(true)
  })

  it('enforces the depth limit', () => {
    const doc = parsed()
    const depth = TEMPLATE_LIMITS.maxDepth + 2
    for (let i = 0; i < depth; i++) {
      doc.nodes[id(100 + i)] = node(
        100 + i,
        i + 1 < depth ? [101 + i] : [],
      ) as TemplateDocument['nodes'][string]
    }
    doc.nodes[id(1)].children = [id(100)]
    const r = validateTemplateDocument(doc)
    expect(r.errors.some((e) => e.limit === 'maxDepth')).toBe(true)
  })

  it('checks kinds: leaf with children, unknown kind by mode, bad props', () => {
    const doc = parsed()
    doc.nodes[id(2)].kind = 'text'
    doc.nodes[id(2)].children = []
    doc.nodes[id(3)].kind = 'mystery'
    doc.nodes[id(1)].kind = 'text'
    const kinds = (k: string) =>
      k === 'text'
        ? {
            acceptsChildren: false,
            checkProps: (p: Record<string, unknown>) => (p.bad ? 'prop bad' : null),
          }
        : k === 'container'
          ? { acceptsChildren: true }
          : undefined
    const draft = validateTemplateDocument(doc, { kinds, mode: 'draft' })
    expect(draft.errors.some((e) => e.code === 'leaf-with-children' && e.nodeId === id(1))).toBe(
      true,
    )
    expect(draft.warnings.some((w) => w.code === 'unknown-kind')).toBe(true)
    const pub = validateTemplateDocument(doc, { kinds, mode: 'publish' })
    expect(pub.errors.some((e) => e.code === 'unknown-kind')).toBe(true)
    doc.nodes[id(2)].props = { bad: true }
    expect(
      validateTemplateDocument(doc, { kinds }).errors.some((e) => e.code === 'bad-props'),
    ).toBe(true)
  })

  it('checks style refs, hidden breakpoints and duplicate token names', () => {
    const doc = parsed()
    doc.nodes[id(2)].styleRefs = ['nope']
    doc.nodes[id(3)].hidden = { ghost: true }
    doc.styleLayers = {
      a: { id: 'a', type: 'token', name: 'Brand', declarations: [] },
      b: { id: 'b', type: 'token', name: 'Brand', declarations: [] },
    }
    doc.tokens = { Brand: 'zzz' }
    const codes = validateTemplateDocument(doc).errors.map((e) => e.code)
    expect(codes).toEqual(
      expect.arrayContaining([
        'unknown-style-ref',
        'unknown-breakpoint',
        'duplicate-token-name',
        'token-target-missing',
      ]),
    )
  })

  it('warns about a node that is on no page', () => {
    const doc = parsed()
    doc.nodes[id(77)] = node(77) as TemplateDocument['nodes'][string]
    const r = validateTemplateDocument(doc)
    expect(r.ok).toBe(true)
    expect(r.warnings.some((w) => w.code === 'unreachable-node' && w.nodeId === id(77))).toBe(true)
  })

  it('validates a 20,000 node document quickly', () => {
    const doc = parsed()
    const pages: TemplateDocument['pages'] = []
    for (let p = 0; p < 5; p++) {
      const root = 1000 + p * 4000
      const kids: number[] = []
      for (let i = 1; i < 3999; i++) {
        doc.nodes[id(root + i)] = node(root + i) as TemplateDocument['nodes'][string]
        kids.push(root + i)
      }
      doc.nodes[id(root)] = node(root, kids) as TemplateDocument['nodes'][string]
      pages.push({ id: `p${p}`, title: `P${p}`, root: id(root) })
    }
    doc.pages = pages
    const t0 = performance.now()
    const r = validateTemplateDocument(doc)
    expect(r.errors.filter((e) => e.limit !== 'maxJsonBytes')).toEqual([])
    expect(performance.now() - t0).toBeLessThan(2000)
  })
})
