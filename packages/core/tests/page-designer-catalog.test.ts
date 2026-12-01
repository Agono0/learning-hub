/**
 * The page designer's widget catalogue, editing operations, layout sets and
 * templates (spec 06 DSG-003 to DSG-005, DSG-007, DSG-008, DSG-010 to DSG-014,
 * DSG-050). Every operation is pure, so undo is "keep the previous layout".
 */
import { describe, expect, it } from 'vitest'
import {
  addLayout,
  addWidget,
  applyThemeOverrides,
  catalogByGroup,
  catalogEntry,
  createLayoutSet,
  DEFAULT_LAYOUT_NAME,
  findFreeSlot,
  layoutFromTemplate,
  LAYOUT_TEMPLATES,
  moveWidget,
  readerWidgets,
  removeLayout,
  removeWidget,
  resetLayoutToTemplate,
  resizeWidget,
  setDefaultLayout,
  setWidgetOverride,
  templateByName,
  WIDGET_CATALOG,
  WIDGET_GROUPS,
} from '../src/page-designer/catalog'
import {
  DEFAULT_PAGE_STYLE,
  emptyPageLayout,
  MAX_WIDGETS_PER_LAYOUT,
  isKnownWidgetType,
  widgetConstraints,
  type PageLayout,
} from '../src/page-designer/layout'

function layout(over: Partial<PageLayout> = {}): PageLayout {
  return { ...emptyPageLayout('page-1'), ...over }
}

function must(result: ReturnType<typeof addWidget>): PageLayout {
  if (!result.ok) throw new Error(`expected ok, got ${result.reason}`)
  return result.layout
}

describe('the widget catalogue (DSG-004, DSG-010 to DSG-014)', () => {
  it('lists every catalogued type with a label and a description key', () => {
    for (const entry of WIDGET_CATALOG) {
      expect(entry.labelKey).toMatch(/^designer\.widget\./)
      expect(entry.descriptionKey).toMatch(/\.hint$/)
      expect(WIDGET_GROUPS).toContain(entry.group)
    }
  })

  it('only catalogues types the size constraints know', () => {
    for (const entry of WIDGET_CATALOG) {
      expect(isKnownWidgetType(entry.type)).toBe(true)
    }
  })

  it('groups the panel in order and skips an empty group', () => {
    const sections = catalogByGroup()
    expect(sections.map((s) => s.group)).toEqual(['learning', 'focus', 'data', 'content', 'decor'])
    for (const section of sections) expect(section.entries.length).toBeGreaterThan(0)
    expect(sections.flatMap((s) => s.entries).length).toBe(WIDGET_CATALOG.length)
  })

  it('finds a catalogue entry by type and returns null for anything else', () => {
    expect(catalogEntry('timer')?.group).toBe('focus')
    expect(catalogEntry('nope')).toBeNull()
  })
})

describe('adding a widget (DSG-003, DSG-004)', () => {
  it('places a new widget at the first free slot with its default size', () => {
    const doc = must(addWidget(layout(), 'timer', { id: 't1' }))
    const placed = doc.widgets[0]!
    expect(placed).toMatchObject({ id: 't1', type: 'timer', x: 0, y: 0 })
    expect(placed.w).toBe(widgetConstraints('timer').defaultW)
    expect(placed.h).toBe(widgetConstraints('timer').defaultH)
  })

  it('never lands on top of an existing widget', () => {
    let doc = must(addWidget(layout(), 'note', { id: 'a' }))
    doc = must(addWidget(doc, 'note', { id: 'b' }))
    const [a, b] = doc.widgets
    const overlap =
      a!.x < b!.x + b!.w && b!.x < a!.x + a!.w && a!.y < b!.y + b!.h && b!.y < a!.y + a!.h
    expect(overlap).toBe(false)
  })

  it('clamps a requested size to the widget constraints', () => {
    const doc = must(addWidget(layout(), 'timer', { id: 't', w: 40, h: 40 }))
    const c = widgetConstraints('timer')
    expect(doc.widgets[0]).toMatchObject({ w: c.maxW, h: c.maxH })
  })

  it('refuses an unknown type, a duplicate id and a full layout', () => {
    expect(addWidget(layout(), 'not_a_widget')).toEqual({ ok: false, reason: 'unknown_type' })
    const doc = must(addWidget(layout(), 'timer', { id: 'same' }))
    expect(addWidget(doc, 'timer', { id: 'same' })).toEqual({ ok: false, reason: 'duplicate_id' })
  })

  it('drops a widget below the rows already used when the top row is full', () => {
    const widgets = Array.from({ length: 12 }, (_, i) => ({
      id: `w${i}`,
      type: 'spacer',
      x: i,
      y: 0,
      w: 1,
      h: 1,
    }))
    expect(findFreeSlot(widgets, { w: 2, h: 1 })).toEqual({ x: 0, y: 1 })
  })

  it('refuses a new widget once the layout holds the maximum', () => {
    const full = layout({
      widgets: Array.from({ length: MAX_WIDGETS_PER_LAYOUT }, (_, i) => ({
        id: `w${i}`,
        type: 'spacer',
        x: 0,
        y: i,
        w: 1,
        h: 1,
      })),
    })
    expect(addWidget(full, 'note')).toEqual({ ok: false, reason: 'full' })
  })
})

describe('moving, resizing and removing (DSG-003)', () => {
  it('moves a widget and clamps it inside the grid', () => {
    let doc = must(addWidget(layout(), 'note', { id: 'a', w: 4, h: 2 }))
    doc = must(moveWidget(doc, 'a', { x: 99, y: -3 }))
    expect(doc.widgets[0]).toMatchObject({ x: 8, y: 0 })
  })

  it('resizes within constraints and the remaining columns', () => {
    let doc = must(addWidget(layout(), 'timer', { id: 't', x: 8, y: 0, w: 4, h: 3 }))
    doc = must(resizeWidget(doc, 't', { w: 12, h: 99 }))
    const c = widgetConstraints('timer')
    expect(doc.widgets[0]!.w).toBe(Math.min(c.maxW, 12 - 8))
    expect(doc.widgets[0]!.h).toBe(c.maxH)
  })

  it('reports an unknown widget for move, resize, remove and override', () => {
    const doc = layout()
    expect(moveWidget(doc, 'ghost', { x: 0, y: 0 })).toEqual({
      ok: false,
      reason: 'unknown_widget',
    })
    expect(resizeWidget(doc, 'ghost', { w: 2, h: 2 })).toEqual({
      ok: false,
      reason: 'unknown_widget',
    })
    expect(removeWidget(doc, 'ghost')).toEqual({ ok: false, reason: 'unknown_widget' })
    expect(setWidgetOverride(doc, 'ghost', 'md', { w: 2 })).toEqual({
      ok: false,
      reason: 'unknown_widget',
    })
  })

  it('removes a widget and leaves the rest alone', () => {
    let doc = must(addWidget(layout(), 'timer', { id: 't' }))
    doc = must(addWidget(doc, 'note', { id: 'n' }))
    doc = must(removeWidget(doc, 't'))
    expect(doc.widgets.map((w) => w.id)).toEqual(['n'])
  })

  it('does not mutate the layout it was given', () => {
    const before = must(addWidget(layout(), 'timer', { id: 't' }))
    const snapshot = JSON.stringify(before)
    moveWidget(before, 't', { x: 6, y: 4 })
    resizeWidget(before, 't', { w: 6, h: 6 })
    removeWidget(before, 't')
    expect(JSON.stringify(before)).toBe(snapshot)
  })
})

describe('per breakpoint overrides (DSG-002, DSG-003)', () => {
  it('sets and clears one override without touching the base placement', () => {
    let doc = must(addWidget(layout(), 'note', { id: 'a', w: 6, h: 2 }))
    doc = must(setWidgetOverride(doc, 'a', 'sm', { w: 12 }))
    expect(doc.widgets[0]!.overrides).toEqual({ sm: { w: 12 } })
    expect(doc.widgets[0]!.w).toBe(6)
    doc = must(setWidgetOverride(doc, 'a', 'sm', null))
    expect(doc.widgets[0]!.overrides).toBeUndefined()
  })

  it('drops the overrides object once the last override is cleared', () => {
    let doc = must(addWidget(layout(), 'note', { id: 'a' }))
    doc = must(setWidgetOverride(doc, 'a', 'md', { hidden: true }))
    doc = must(setWidgetOverride(doc, 'a', 'md', null))
    expect('overrides' in doc.widgets[0]!).toBe(true)
    expect(doc.widgets[0]!.overrides).toBeUndefined()
  })
})

describe('theme overrides (DSG-050)', () => {
  it('restyles the tokens a layout overrides and keeps the rest', () => {
    const doc = applyThemeOverrides(layout(), { density: 'compact', widthCh: 60 })
    expect(doc.style.density).toBe('compact')
    expect(doc.style.widthCh).toBe(60)
    expect(doc.style.typeScale).toBe(DEFAULT_PAGE_STYLE.typeScale)
  })

  it('returns the same layout when there is nothing to override', () => {
    const doc = layout()
    expect(applyThemeOverrides(doc, null)).toBe(doc)
  })
})

describe('multiple layouts and defaults (DSG-007)', () => {
  it('starts with one desktop layout as the default', () => {
    const set = createLayoutSet('page-1')
    expect(Object.keys(set.layouts)).toEqual([DEFAULT_LAYOUT_NAME])
    expect(set.defaultLayout).toBe(DEFAULT_LAYOUT_NAME)
  })

  it('adds a layout, switches the default, and refuses a duplicate name', () => {
    let set = createLayoutSet('page-1')
    set = addLayout(set, 'print', 'page-1')
    expect(Object.keys(set.layouts).sort()).toEqual(['desktop', 'print'])
    set = setDefaultLayout(set, 'print')
    expect(set.defaultLayout).toBe('print')
    expect(addLayout(set, 'print', 'page-1')).toBe(set)
    expect(setDefaultLayout(set, 'nope')).toBe(set)
  })

  it('removes a layout but never the last one, and repoints the default', () => {
    let set = createLayoutSet('page-1')
    set = addLayout(set, 'print', 'page-1')
    set = setDefaultLayout(set, 'print')
    set = removeLayout(set, 'print')
    expect(Object.keys(set.layouts)).toEqual(['desktop'])
    expect(set.defaultLayout).toBe('desktop')
    expect(removeLayout(set, 'desktop')).toBe(set)
  })
})

describe('templates and reset (DSG-008, DSG-009)', () => {
  it('offers a blank template and named starting points', () => {
    expect(templateByName('blank')?.widgets).toEqual([])
    for (const template of LAYOUT_TEMPLATES) {
      expect(template.labelKey).toMatch(/^designer\.template\./)
    }
  })

  it('builds a layout from a template with its widgets placed', () => {
    const doc = layoutFromTemplate('page-1', 'review')!
    expect(doc.widgets.map((w) => w.type)).toEqual([
      'review_queue',
      'analytics_glimpse',
      'daily_loop',
    ])
    expect(doc.widgets.every((w) => isKnownWidgetType(w.type))).toBe(true)
    // No two template widgets overlap.
    for (let i = 0; i < doc.widgets.length; i += 1) {
      for (let j = i + 1; j < doc.widgets.length; j += 1) {
        const a = doc.widgets[i]!
        const b = doc.widgets[j]!
        const overlap = a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
        expect(overlap).toBe(false)
      }
    }
  })

  it('returns null for a template that does not exist', () => {
    expect(layoutFromTemplate('page-1', 'nope')).toBeNull()
    expect(resetLayoutToTemplate(layout(), 'nope')).toBeNull()
  })

  it('resets the widgets but keeps the page style', () => {
    const styled = applyThemeOverrides(layout(), { widthCh: 58, density: 'cozy' })
    const reset = resetLayoutToTemplate(styled, 'focus')!
    expect(reset.style.widthCh).toBe(58)
    expect(reset.widgets.map((w) => w.type)).toEqual(['timer', 'streak'])
  })
})

describe('what the reader renders', () => {
  it('drops hidden widgets and resolves the breakpoint', () => {
    let doc = must(addWidget(layout(), 'timer', { id: 't' }))
    doc = must(addWidget(doc, 'note', { id: 'n' }))
    doc = must(setWidgetOverride(doc, 'n', 'sm', { hidden: true }))
    expect(readerWidgets(doc, 'sm').map((w) => w.id)).toEqual(['t'])
    expect(
      readerWidgets(doc, 'lg')
        .map((w) => w.id)
        .sort(),
    ).toEqual(['n', 't'])
  })
})
