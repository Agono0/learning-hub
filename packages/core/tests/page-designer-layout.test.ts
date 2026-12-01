/**
 * The page designer's layout document (spec 06 DSG-001, DSG-002, DSG-200 to
 * DSG-207, DSG-900 to DSG-902, DSG-905). Pure functions, so every rule the spec
 * states is checked here directly.
 */
import { describe, expect, it } from 'vitest'
import {
  BREAKPOINT_MIN_WIDTH,
  DEFAULT_PAGE_STYLE,
  DEFAULT_WIDGET_CONSTRAINT,
  emptyPageLayout,
  exportPageStyle,
  GRID_COLUMNS,
  importPageStyle,
  isKnownWidgetType,
  LAYOUT_BREAKPOINTS,
  lintLayout,
  mergePageStyle,
  pageStyleToCssVars,
  parsePageLayout,
  reflowWidgets,
  resolveLayoutAt,
  WIDGET_SIZE_CONSTRAINTS,
  widgetConstraints,
  type PageLayout,
  type ResolvedWidget,
} from '../src/page-designer/layout'

function widget(over: Partial<ResolvedWidget> & { id: string }): ResolvedWidget {
  return {
    type: 'note',
    x: 0,
    y: 0,
    w: 6,
    h: 4,
    hidden: false,
    pinned: false,
    resolvedFrom: null,
    ...over,
  }
}

function layout(over: Partial<PageLayout> = {}): PageLayout {
  return { ...emptyPageLayout('page-1'), ...over }
}

describe('the breakpoint set (DSG-900)', () => {
  it('names four breakpoints, narrowest first, with ascending minimum widths', () => {
    expect(LAYOUT_BREAKPOINTS).toEqual(['sm', 'md', 'lg', 'xl'])
    const widths = LAYOUT_BREAKPOINTS.map((b) => BREAKPOINT_MIN_WIDTH[b])
    expect(widths).toEqual([...widths].sort((a, b) => a - b))
    expect(BREAKPOINT_MIN_WIDTH.sm).toBe(0)
  })
})

describe('per-widget size constraints (DSG-901)', () => {
  it('declares a constraint for every known type, with sane bounds', () => {
    for (const [type, c] of Object.entries(WIDGET_SIZE_CONSTRAINTS)) {
      expect(isKnownWidgetType(type)).toBe(true)
      expect(c.minW).toBeLessThanOrEqual(c.defaultW)
      expect(c.defaultW).toBeLessThanOrEqual(c.maxW)
      expect(c.maxW).toBeLessThanOrEqual(GRID_COLUMNS)
      expect(c.minH).toBeLessThanOrEqual(c.defaultH)
      expect(c.defaultH).toBeLessThanOrEqual(c.maxH)
    }
  })

  it('falls back to the default constraint for an unknown type', () => {
    expect(widgetConstraints('not_a_widget')).toEqual(DEFAULT_WIDGET_CONSTRAINT)
    expect(isKnownWidgetType('not_a_widget')).toBe(false)
  })
})

describe('the layout document (DSG-001)', () => {
  it('starts empty with the four breakpoints and the default style', () => {
    const doc = emptyPageLayout('page-9')
    expect(doc.version).toBe(1)
    expect(doc.pageId).toBe('page-9')
    expect(doc.breakpoints).toEqual([...LAYOUT_BREAKPOINTS])
    expect(doc.style).toEqual(DEFAULT_PAGE_STYLE)
    expect(doc.widgets).toEqual([])
  })

  it('rejects a zero width and a column outside the grid', () => {
    expect(() =>
      parsePageLayout({
        ...emptyPageLayout('p'),
        widgets: [{ id: 'a', type: 'note', x: 0, y: 0, w: 0, h: 2 }],
      }),
    ).toThrow()
    expect(() =>
      parsePageLayout({
        ...emptyPageLayout('p'),
        widgets: [{ id: 'a', type: 'note', x: 12, y: 0, w: 4, h: 2 }],
      }),
    ).toThrow()
  })

  it('leaves a widget that starts in the grid but overruns it to the linter', () => {
    // The schema bounds each field; only the linter knows the pair is too wide.
    const doc = parsePageLayout({
      ...emptyPageLayout('p'),
      widgets: [{ id: 'a', type: 'note', x: 10, y: 0, w: 6, h: 2 }],
    })
    expect(lintLayout(doc).map((i) => i.code)).toContain('out_of_bounds')
  })

  it('reports an override keyed to a breakpoint that does not exist', () => {
    const doc = layout({ widgets: [{ id: 'a', type: 'note', x: 0, y: 0, w: 4, h: 2 }] })
    const withBadKey = {
      ...doc,
      widgets: [
        {
          ...doc.widgets[0]!,
          overrides: { xxl: { w: 6 } } as unknown as (typeof doc.widgets)[number]['overrides'],
        },
      ],
    }
    expect(lintLayout(withBadKey).map((i) => i.code)).toContain('unknown_breakpoint_override')
  })

  it('rejects a style outside the readable range', () => {
    expect(() =>
      parsePageLayout({
        ...emptyPageLayout('p'),
        style: { ...DEFAULT_PAGE_STYLE, widthCh: 200 },
      }),
    ).toThrow()
  })

  it('accepts a well-formed document unchanged', () => {
    const doc = layout({
      widgets: [{ id: 'w1', type: 'timer', x: 0, y: 0, w: 4, h: 3 }],
    })
    expect(parsePageLayout(doc)).toEqual(doc)
  })
})

describe('resolving a breakpoint (DSG-002)', () => {
  it('uses the base placement when no override exists', () => {
    const doc = layout({ widgets: [{ id: 'w1', type: 'note', x: 2, y: 1, w: 6, h: 4 }] })
    const [resolved] = resolveLayoutAt(doc, 'lg')
    expect(resolved).toMatchObject({ x: 2, y: 1, w: 6, h: 4, resolvedFrom: null })
  })

  it('cascades a wider override down to a narrower breakpoint', () => {
    const doc = layout({
      widgets: [
        {
          id: 'w1',
          type: 'note',
          x: 0,
          y: 0,
          w: 8,
          h: 4,
          overrides: { md: { w: 12 }, sm: { w: 6, x: 0 } },
        },
      ],
    })
    // An override set for a narrow breakpoint never leaks into a wider one.
    expect(resolveLayoutAt(doc, 'xl')[0]).toMatchObject({ w: 8, resolvedFrom: null })
    expect(resolveLayoutAt(doc, 'lg')[0]).toMatchObject({ w: 8, resolvedFrom: null })
    // At md the md override applies; at sm the sm override wins and md still supplies h.
    expect(resolveLayoutAt(doc, 'md')[0]).toMatchObject({ w: 12, resolvedFrom: 'md' })
    expect(resolveLayoutAt(doc, 'sm')[0]).toMatchObject({ w: 6, h: 4, resolvedFrom: 'sm' })
  })

  it('keeps a hidden widget but marks it hidden, and sorts by row then column', () => {
    const doc = layout({
      widgets: [
        { id: 'late', type: 'note', x: 0, y: 5, w: 4, h: 2 },
        { id: 'early', type: 'note', x: 6, y: 1, w: 4, h: 2 },
        { id: 'gone', type: 'note', x: 0, y: 9, w: 4, h: 2, overrides: { sm: { hidden: true } } },
      ],
    })
    const resolved = resolveLayoutAt(doc, 'sm')
    expect(resolved.map((w) => w.id)).toEqual(['early', 'late', 'gone'])
    expect(resolved.find((w) => w.id === 'gone')!.hidden).toBe(true)
    expect(resolved.find((w) => w.id === 'gone')!.resolvedFrom).toBe('sm')
  })

  it('never lets an override widen a widget past the grid', () => {
    const doc = layout({
      widgets: [{ id: 'w1', type: 'note', x: 0, y: 0, w: 6, h: 2, overrides: { xl: { w: 12 } } }],
    })
    expect(resolveLayoutAt(doc, 'xl')[0]!.w).toBe(GRID_COLUMNS)
  })
})

describe('reflow (DSG-902)', () => {
  it('pushes an overlapping widget down and keeps reading order', () => {
    const packed = reflowWidgets([
      widget({ id: 'a', y: 0, h: 3 }),
      widget({ id: 'b', y: 0, h: 3, x: 3, w: 3 }),
      widget({ id: 'c', y: 1, h: 3 }),
    ])
    const c = packed.find((w) => w.id === 'c')!
    const a = packed.find((w) => w.id === 'a')!
    expect(a.y).toBe(0)
    // b does not overlap a (different columns), c does and is pushed below a.
    expect(c.y).toBeGreaterThanOrEqual(a.y + a.h)
    expect(packed.map((w) => w.id).indexOf('a')).toBeLessThan(packed.map((w) => w.id).indexOf('c'))
  })

  it('is idempotent', () => {
    const once = reflowWidgets([widget({ id: 'a', h: 3 }), widget({ id: 'b', y: 1, h: 3 })])
    const twice = reflowWidgets(once)
    expect(twice.map((w) => [w.id, w.y])).toEqual(once.map((w) => [w.id, w.y]))
  })

  it('leaves a pinned widget on its row and packs others around it', () => {
    const packed = reflowWidgets([
      widget({ id: 'pinned', y: 2, h: 4, pinned: true }),
      widget({ id: 'free', y: 2, h: 2 }),
    ])
    expect(packed.find((w) => w.id === 'pinned')!.y).toBe(2)
    expect(packed.find((w) => w.id === 'free')!.y).toBeGreaterThanOrEqual(6)
  })

  it('ignores hidden widgets when packing', () => {
    const packed = reflowWidgets([
      widget({ id: 'hidden', y: 0, h: 6, hidden: true }),
      widget({ id: 'shown', y: 0, h: 2 }),
    ])
    expect(packed.find((w) => w.id === 'shown')!.y).toBe(0)
  })
})

describe('linting a layout (DSG-905)', () => {
  it('reports duplicate ids, unknown types, size violations, overlaps and wide measures', () => {
    const doc = layout({
      style: { ...DEFAULT_PAGE_STYLE, widthCh: 100 },
      widgets: [
        { id: 'dup', type: 'note', x: 0, y: 0, w: 6, h: 4 },
        { id: 'dup', type: 'note', x: 3, y: 0, w: 6, h: 4 },
        { id: 'tiny', type: 'timer', x: 0, y: 6, w: 1, h: 1 },
        { id: 'huge', type: 'timer', x: 0, y: 9, w: 8, h: 3 },
        { id: 'mystery', type: 'not_a_widget', x: 0, y: 12, w: 4, h: 2 },
      ],
    })
    const codes = lintLayout(doc).map((i) => i.code)
    expect(codes).toContain('duplicate_widget_id')
    expect(codes).toContain('overlap')
    expect(codes).toContain('below_min_size')
    expect(codes).toContain('above_max_size')
    expect(codes).toContain('unknown_widget_type')
    expect(codes).toContain('measure_too_wide')
  })

  it('names the widget each issue belongs to', () => {
    const doc = layout({ widgets: [{ id: 'tiny', type: 'timer', x: 0, y: 0, w: 1, h: 1 }] })
    const issue = lintLayout(doc).find((i) => i.code === 'below_min_size')!
    expect(issue.widgetId).toBe('tiny')
    expect(issue.message).toContain('timer')
  })

  it('reports a widget running past the grid', () => {
    const doc = layout({
      widgets: [{ id: 'wide', type: 'spacer', x: 8, y: 0, w: 6, h: 1 }],
    })
    expect(lintLayout(doc).map((i) => i.code)).toContain('out_of_bounds')
  })

  it('is clean for a sensible layout', () => {
    const doc = layout({
      widgets: [
        { id: 'a', type: 'timer', x: 0, y: 0, w: 4, h: 3 },
        { id: 'b', type: 'note', x: 4, y: 0, w: 8, h: 3 },
      ],
    })
    expect(lintLayout(doc)).toEqual([])
  })
})

describe('page style and tokens (DSG-200 to DSG-207)', () => {
  it('inherits workspace defaults and lets the page override one field', () => {
    const merged = mergePageStyle({ widthCh: 60, density: 'cozy' }, { widthCh: 80 })
    expect(merged.widthCh).toBe(80)
    expect(merged.density).toBe('cozy')
    expect(merged.typeScale).toBe(DEFAULT_PAGE_STYLE.typeScale)
    expect(mergePageStyle(null, null)).toEqual(DEFAULT_PAGE_STYLE)
  })

  it('turns style into CSS custom properties for the reader and the designer', () => {
    const vars = pageStyleToCssVars({ ...DEFAULT_PAGE_STYLE, widthCh: 66, density: 'compact' })
    expect(vars['--page-measure']).toBe('66ch')
    expect(vars['--page-widget-gap']).toBe('0.5rem')
    expect(vars['--page-cover-height']).toBe('0px')
    const withCover = pageStyleToCssVars({
      ...DEFAULT_PAGE_STYLE,
      cover: { url: 'https://example.test/c.png', heightPx: 200 },
    })
    expect(withCover['--page-cover-height']).toBe('200px')
  })

  it('gives each type scale a distinct body and heading size', () => {
    const compact = pageStyleToCssVars({ ...DEFAULT_PAGE_STYLE, typeScale: 'compact' })
    const editorial = pageStyleToCssVars({ ...DEFAULT_PAGE_STYLE, typeScale: 'editorial' })
    expect(compact['--page-body-size']).not.toBe(editorial['--page-body-size'])
    expect(compact['--page-heading-size']).not.toBe(editorial['--page-heading-size'])
  })

  it('round-trips a style through export and import, and refuses garbage', () => {
    const style = { ...DEFAULT_PAGE_STYLE, widthCh: 58, typeScale: 'editorial' as const }
    expect(importPageStyle(exportPageStyle(style))).toEqual(style)
    expect(importPageStyle('not json')).toBeNull()
    expect(importPageStyle('{"widthCh": 10}')).toBeNull()
  })
})
