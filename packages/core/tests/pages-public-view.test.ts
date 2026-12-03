/** Public render of a designed page (DSG-806). */
import { describe, expect, it } from 'vitest'
import {
  PUBLIC_LEAK_KEYS,
  WIDGET_KIND,
  publicFooter,
  publicPayloadCheck,
  publicRender,
  shareToggle,
} from '../src/pages/public-view'

describe('widget classification', () => {
  it('classifies the personal, shared and neutral widgets', () => {
    expect(WIDGET_KIND.dueCounts).toBe('personal')
    expect(WIDGET_KIND.databaseView).toBe('shared')
    expect(WIDGET_KIND.quote).toBe('neutral')
  })
})

describe('public render', () => {
  const widgets = [
    { id: 'dueCounts' },
    { id: 'quote' },
    { id: 'databaseView', readable: true },
    { id: 'resources', readable: false },
  ]

  it('hides every personal widget on the live page', () => {
    const render = publicRender(widgets, 'live')
    expect(render.visible.map((widget) => widget.id)).toEqual(['quote', 'databaseView'])
    expect(render.hidden).toEqual(['dueCounts', 'resources'])
  })

  it('draws a placeholder for a personal widget only in the edit preview', () => {
    const preview = publicRender(widgets, 'edit-preview')
    const placeholder = preview.visible.find((widget) => widget.id === 'dueCounts')
    expect(placeholder).toEqual({ id: 'dueCounts', kind: 'personal', placeholder: true })
    expect(publicRender(widgets, 'live').visible.some((widget) => widget.placeholder)).toBe(false)
  })

  it('hides a shared widget the visitor cannot read', () => {
    expect(publicRender([{ id: 'databaseView' }], 'live').hidden).toEqual(['databaseView'])
  })

  it('treats an unclassified widget as personal', () => {
    // Hidden on its own does not say which kind it was: a shared widget the visitor cannot read is
    // hidden too. The edit preview tells them apart, because only a personal widget gets a placeholder.
    expect(publicRender([{ id: 'brandNewWidget' }], 'live').hidden).toEqual(['brandNewWidget'])
    expect(publicRender([{ id: 'brandNewWidget' }], 'edit-preview').visible).toEqual([
      { id: 'brandNewWidget', kind: 'personal', placeholder: true },
    ])
  })

  it('accepts an explicit kind over the registry', () => {
    const render = publicRender([{ id: 'dueCounts', kind: 'neutral' }], 'live')
    expect(render.visible[0]).toEqual({ id: 'dueCounts', kind: 'neutral', placeholder: false })
  })
})

describe('footer', () => {
  it('states who shared the page and when it was updated', () => {
    expect(publicFooter('Ahmed', 1_700_000_000_000)).toEqual({
      sharedBy: 'Ahmed',
      updatedAt: 1_700_000_000_000,
      key: 'designer.public.footer',
    })
  })
})

describe('payload leaks', () => {
  it('accepts a payload of kinds and labels', () => {
    expect(publicPayloadCheck({ widgets: [], title: 'Study plan' })).toEqual({ ok: true })
  })

  it('refuses a payload carrying a database id or a count', () => {
    expect(publicPayloadCheck({ databaseId: 'db-1', rowCount: 12 })).toEqual({
      ok: false,
      leaks: ['databaseId', 'rowCount'],
    })
  })

  it('names every key it guards', () => {
    expect(PUBLIC_LEAK_KEYS).toContain('ownerId')
  })
})

describe('share toggle', () => {
  it('leaves the stored layout untouched either way', () => {
    const stored = ['dueCounts', 'quote']
    expect(shareToggle(stored, true)).toEqual({ shared: true, layout: stored })
    expect(shareToggle(stored, false)).toEqual({ shared: false, layout: stored })
  })
})
