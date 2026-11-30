import { describe, expect, it } from 'vitest'
import { validateTemplateDocument } from '../src/template-doc'
import {
  WIDGETS,
  checkWidgetProps,
  defaultProps,
  getWidget,
  propValue,
  widgetKinds,
} from '../src/template-runtime'
import {
  STARTERS,
  createStarter,
  loadDrafts,
  serializeDrafts,
  upsertDraft,
  DRAFTS_VERSION,
} from '../src/template-editor'

describe('widget registry', () => {
  it('has unique kinds and every default passes its own check', () => {
    expect(new Set(WIDGETS.map((w) => w.kind)).size).toBe(WIDGETS.length)
    for (const w of WIDGETS) expect(checkWidgetProps(w.kind, defaultProps(w.kind))).toBeNull()
  })
  it('rejects extra props, wrong types and out of range values with the prop name', () => {
    expect(checkWidgetProps('heading', { nope: 1 })).toMatch(/^nope:/)
    expect(checkWidgetProps('heading', { text: 5 })).toMatch(/^text:/)
    expect(checkWidgetProps('heading', { level: 9 })).toMatch(/^level:/)
    expect(checkWidgetProps('callout', { tone: 'loud' })).toMatch(/^tone:/)
    expect(checkWidgetProps('list', { ordered: 'yes' })).toMatch(/^ordered:/)
  })
  it('falls back to the default for a missing or invalid prop', () => {
    expect(propValue('heading', {}, 'level')).toBe(2)
    expect(propValue('heading', { level: 99 }, 'level')).toBe(2)
    expect(propValue('heading', { level: 3 }, 'level')).toBe(3)
  })
  it('only layout widgets that declare it accept children', () => {
    expect(getWidget('box')?.acceptsChildren).toBe(true)
    expect(getWidget('text')?.acceptsChildren).toBe(false)
    expect(widgetKinds('nope')).toBeUndefined()
  })
})

describe('starters and drafts storage', () => {
  it('every starter validates against the registry', () => {
    for (const s of STARTERS) {
      const doc = createStarter(s.id, 'Mine')
      const r = validateTemplateDocument(doc, { kinds: widgetKinds, mode: 'publish' })
      expect(r.ok, JSON.stringify(r)).toBe(true)
    }
  })
  it('round trips drafts and keeps the newest first', () => {
    const a = { id: 'a', updatedAt: 1, doc: createStarter('blank', 'A') }
    const b = { id: 'b', updatedAt: 2, doc: createStarter('review-dashboard', 'B') }
    const list = upsertDraft(upsertDraft([], a), b)
    expect(list.map((d) => d.id)).toEqual(['b', 'a'])
    expect(upsertDraft(list, { ...a, updatedAt: 3 }).map((d) => d.id)).toEqual(['a', 'b'])
    const back = loadDrafts(serializeDrafts(list))
    expect(back.status).toBe('loaded')
    expect(back.drafts).toEqual(list)
  })
  it('never throws and flags unreadable data', () => {
    expect(loadDrafts(null).status).toBe('empty')
    expect(loadDrafts('{oops')).toMatchObject({ status: 'corrupt', unreadable: true })
    expect(loadDrafts(JSON.stringify({ version: 9, drafts: [] })).status).toBe(
      'unsupported-version',
    )
    expect(loadDrafts('x'.repeat(4_000_001)).status).toBe('too-large')
    const mixed = loadDrafts(
      JSON.stringify({
        version: DRAFTS_VERSION,
        drafts: [{ id: 'x', updatedAt: 1, doc: { schema: 1 } }, { nope: true }],
      }),
    )
    expect(mixed).toMatchObject({ status: 'loaded', dropped: 2, drafts: [] })
  })
})
