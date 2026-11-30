/**
 * VTB-410: a template channel holds the document shell plus one item per page, with stable
 * item ids, a per-item byte cap that names the page, and a document round trip. The channel
 * content type enum accepts 'template' and validates item payloads.
 */
import { describe, expect, it } from 'vitest'
import { parseTemplateDocument, type TemplateDocument } from '../src/template-doc'
import {
  ChannelContentTypeSchema,
  validateVersionPayloads,
  type ChannelVersion,
} from '../src/share-channels/engine'
import {
  templateFromChannelItems,
  templateToChannelItems,
  TEMPLATE_DOCUMENT_ITEM_ID,
  templatePageItemId,
} from '../src/template-package/channel-items'
import { MAX_ITEM_CONTENT_BYTES } from '../src/share-channels/bounded-body'

const id = (c: string) => c.repeat(21)
const R1 = id('q')
const R2 = id('w')
const A = id('a')
const B = id('b')

function doc(big = ''): TemplateDocument {
  const r = parseTemplateDocument({
    schema: 1,
    templateId: 't',
    title: 'T',
    pages: [
      { id: 'p1', title: 'First', root: R1 },
      { id: 'p2', title: 'Second', root: R2 },
    ],
    nodes: {
      [R1]: { id: R1, kind: 'stack', children: [A] },
      [A]: { id: A, kind: 'text', props: { text: 'a' }, lock: 'open' },
      [R2]: { id: R2, kind: 'stack', children: [B] },
      [B]: { id: B, kind: 'text', props: { text: big || 'b' }, lock: 'input' },
    },
    tokens: { accent: 'blue' },
    breakpoints: [{ id: 'base', label: 'b', condition: { type: 'none' } }],
  })
  if (!r.ok) throw new Error(JSON.stringify(r.issues))
  return r.doc
}

describe('template channel items (VTB-410)', () => {
  it('maps a document to a shell item plus one item per page with stable ids', () => {
    const r = templateToChannelItems(doc())
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.items.map((i) => i.id)).toEqual([
      TEMPLATE_DOCUMENT_ITEM_ID,
      templatePageItemId('p1'),
      templatePageItemId('p2'),
    ])
    const page1 = r.items[1].content as { group: string; pageId: string; data: { nodes: object } }
    expect(page1.group).toBe('page')
    expect(page1.pageId).toBe('p1')
    expect(Object.keys(page1.data.nodes).sort()).toEqual([R1, A].sort())
  })

  it('rebuilds the same document from its items, in any order', () => {
    const original = doc()
    const r = templateToChannelItems(original)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    const back = templateFromChannelItems([...r.items].reverse())
    expect(back.ok).toBe(true)
    if (back.ok) expect(back.doc).toEqual(original)
  })

  it('fails a page over the item byte cap and names the page', () => {
    const r = templateToChannelItems(doc('x'.repeat(MAX_ITEM_CONTENT_BYTES)))
    expect(r.ok).toBe(false)
    if (!r.ok) {
      expect(r.code).toBe('page-too-large')
      expect(r.message).toContain('Second')
    }
  })

  it('fails a page whose root points at a missing node', () => {
    const broken = doc()
    broken.nodes = { ...broken.nodes }
    delete broken.nodes[A]
    const r = templateToChannelItems(broken)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.code).toBe('broken-ref')
  })

  it("the channel content type enum gains 'template' and validates its payloads", () => {
    expect(ChannelContentTypeSchema.safeParse('template').success).toBe(true)
    const r = templateToChannelItems(doc())
    if (!r.ok) throw new Error('mapping failed')
    const version = {
      version: 1,
      changelog: '',
      publishedAt: '2026-11-30T00:00:00.000Z',
      checksum: '',
      items: r.items,
    } as unknown as ChannelVersion
    expect(validateVersionPayloads('template', version)).toEqual([])
    const bad = validateVersionPayloads('template', {
      ...version,
      items: [{ id: 'x', revision: 1, content: { group: 'nope' } }],
    })
    expect(bad).toHaveLength(1)
    expect(bad[0].itemId).toBe('x')
  })

  it('refuses to rebuild without a document item', () => {
    const r = templateToChannelItems(doc())
    if (!r.ok) throw new Error('mapping failed')
    const back = templateFromChannelItems(r.items.filter((i) => i.id !== TEMPLATE_DOCUMENT_ITEM_ID))
    expect(back.ok).toBe(false)
  })
})
