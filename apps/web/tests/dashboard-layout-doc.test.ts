/**
 * The document the dashboard editor opens with (report 2026-12-05).
 *
 * A learner who has never saved a dashboard has no row on the server, but they still have a
 * dashboard on screen. `editingDoc` promotes the shipped order to placements so the editor always
 * has something to edit, and keeps a saved document's own placements while appending widgets it
 * never had (a plugin installed later).
 */
import { describe, expect, it } from 'vitest'
import {
  DASHBOARD_LAYOUT_ID,
  layoutFor,
  layoutFromLegacyOrder,
} from '@learning-hub/core/layout-engine'
import { editingDoc, withMissingWidgets, type WidgetMeta } from '@/lib/dashboard-layout'
import { duplicateName, freeName } from '@/lib/layout-switcher'

const WIDGETS: WidgetMeta[] = [
  { id: 'stats', title: 'Stats', span: 'full' },
  { id: 'agenda', title: 'Agenda', span: 'full' },
  { id: 'quote', title: 'Quote', span: 'half' },
]

describe('editingDoc', () => {
  it('is the shipped dashboard when nothing has been saved', () => {
    const doc = editingDoc(null, WIDGETS, ['stats', 'agenda', 'quote'])

    expect(doc.id).toBe(DASHBOARD_LAYOUT_ID)
    expect(doc.surface).toBe('dashboard')
    expect(doc.items.map((item) => item.widget)).toEqual(['stats', 'agenda', 'quote'])
    // Every placement has a box at every breakpoint, so the editor can draw and move it.
    for (const slot of layoutFor(doc, 'sm')) {
      expect(slot.box.w).toBeGreaterThan(0)
      expect(slot.box.h).toBeGreaterThan(0)
    }
  })

  it('never comes back empty for an order the registry no longer has', () => {
    const doc = editingDoc(null, WIDGETS, ['retired-widget'])

    expect(doc.items.map((item) => item.widget)).toEqual(['stats', 'agenda', 'quote'])
  })

  it('keeps a saved placement and appends a widget the saved document never had', () => {
    const saved = layoutFromLegacyOrder(['stats'], WIDGETS)
    const statsBox = saved.items[0]!.pos.lg

    const doc = editingDoc({ doc: saved }, WIDGETS, ['stats', 'agenda', 'quote'])

    expect(doc.id).toBe(DASHBOARD_LAYOUT_ID)
    expect(doc.items.map((item) => item.widget)).toEqual(['stats', 'agenda', 'quote'])
    expect(doc.items[0]!.pos.lg).toEqual(statsBox)
  })

  it('adds a widget installed after the document was saved exactly once', () => {
    const saved = layoutFromLegacyOrder(['stats'], WIDGETS)
    const once = withMissingWidgets(saved, WIDGETS)
    const twice = editingDoc({ doc: once }, WIDGETS, ['stats'])

    expect(twice.items.filter((item) => item.widget === 'quote')).toHaveLength(1)
  })
})

describe('naming a new dashboard', () => {
  it('keeps the template name when nothing holds it', () => {
    expect(freeName('Exam prep', [])).toBe('Exam prep')
    expect(freeName('Exam prep', ['Focus'])).toBe('Exam prep')
  })

  it('falls back to the duplicate name when the name is taken', () => {
    expect(freeName('Exam prep', ['Exam prep'])).toBe(duplicateName('Exam prep', ['Exam prep']))
  })
})
