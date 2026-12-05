import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import {
  catalogSections,
  registerWidgets,
  type WidgetMetadata,
} from '@learning-hub/core/designer/catalog'
import { catalogHeader } from '@learning-hub/core/designer/presets'
import { checkLayoutA11y, a11yBlocksPublish } from '@learning-hub/core/designer/a11y-checks'
import { lintLayout, repairAll } from '@learning-hub/core/designer/lint'
import { checkLayoutLimits, limitViolations } from '@learning-hub/core/designer/limits'
import { paginate, printPlan } from '@learning-hub/core/designer/print-layout'
import {
  PREVIEW_LIMITATIONS,
  previewA11yNodes,
  previewPlan,
} from '@learning-hub/core/designer/print-preview'
import { nextWidgetState } from '@learning-hub/core/designer/widget-state'
import { resolveDensity } from '@learning-hub/core/designer/density'
import { repairOptions, safeModeRequested } from '@learning-hub/core/designer/safe-mode'
import { saveState } from '@learning-hub/core/designer/offline-queue'
import { CatalogPanel } from '@/components/designer/layout/panels/catalog-panel'
import { WidgetSettingsHost } from '@/components/designer/layout/panels/settings-host-panel'
import { A11yPanel } from '@/components/designer/layout/panels/a11y-panel'
import { ValidationPanel } from '@/components/designer/layout/panels/validation-panel'
import { PreviewPanel } from '@/components/designer/layout/panels/preview-panel'
import { PrintPanel } from '@/components/designer/layout/panels/print-panel'
import { SafeModePanel } from '@/components/designer/layout/panels/safe-mode-panel'
import { HistoryPanel } from '@/components/designer/layout/panels/history-panel'
import {
  WIDGET_CATALOG,
  WIDGET_CONSTRAINTS,
  a11yInputsFor,
  schemaFor,
} from '@/components/designer/layout/widget-settings'
import { createTranslator } from '@learning-hub/core/i18n/index'
const en = createTranslator('en').t

const render = (element: React.ReactElement) => renderToStaticMarkup(element)

/** The DOM escapes text; compare against what the panel actually prints. */
const escaped = (text: string) =>
  text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')

const TITLES = Object.fromEntries(WIDGET_CATALOG.map((entry) => [entry.id, entry.title]))

const items = [
  { id: 'p1', widget: 'stats', config: {}, pos: { lg: { x: 0, y: 0, w: 6, h: 6 } } },
  { id: 'p2', widget: 'agenda', config: {}, pos: { lg: { x: 0, y: 6, w: 6, h: 6 } } },
]

const historyStub = {
  label: null,
  canUndo: false,
  canRedo: false,
  announcement: null,
  onUndo: () => undefined,
  onRedo: () => undefined,
}

describe('catalog panel', () => {
  it('lists the widgets the catalog accepted, grouped, with the group label it asked for', () => {
    const registration = registerWidgets(WIDGET_CATALOG)
    const sections = catalogSections(registration.accepted, '')
    const html = render(
      React.createElement(CatalogPanel, {
        catalog: WIDGET_CATALOG,
        usage: { counts: {}, recent: [] },
        knownWidgets: WIDGET_CATALOG.map((entry) => entry.id),
        signals: { decks: 0, cards: 0, courses: 0, streakDays: 0 },
        placements: 2,
        onAdd: () => undefined,
      }),
    )
    // The panel prints what the catalog returned: every accepted entry, in its group.
    for (const section of sections) {
      expect(html).toContain(section.labelKey === 'designer.group.learning' ? 'Learning' : 'Focus')
      for (const match of section.matches) expect(html).toContain(escaped(match.entry.title))
    }
    expect(registration.refused).toHaveLength(0)
  })

  it('shows a refused entry with the reason the catalog gave, instead of dropping it', () => {
    const broken: WidgetMetadata = {
      id: 'no-arabic',
      title: 'No Arabic',
      titleAr: '',
      description: 'An entry with no Arabic at all.',
      descriptionAr: '',
      group: 'content',
      keywords: ['english only'],
      preview: 'sample',
    }
    const registration = registerWidgets([...WIDGET_CATALOG, broken])
    expect(registration.refused).toHaveLength(1)
    const html = render(
      React.createElement(CatalogPanel, {
        catalog: [...WIDGET_CATALOG, broken],
        usage: { counts: {}, recent: [] },
        knownWidgets: WIDGET_CATALOG.map((entry) => entry.id),
        signals: { decks: 1, cards: 10, courses: 0, streakDays: 2 },
        placements: 2,
        onAdd: () => undefined,
      }),
    )
    expect(html).toContain('Refused entries')
    expect(html).toContain(escaped(registration.refused[0]!.reason))
  })

  it('offers the quick-add widgets the usage counts produce, and the empty state on an empty layout', () => {
    const usage = { counts: { stats: 4, agenda: 2 }, recent: ['agenda', 'stats'] }
    const header = catalogHeader(
      usage,
      WIDGET_CATALOG.map((entry) => entry.id),
    )
    const html = render(
      React.createElement(CatalogPanel, {
        catalog: WIDGET_CATALOG,
        usage,
        knownWidgets: WIDGET_CATALOG.map((entry) => entry.id),
        signals: { decks: 0, cards: 0, courses: 0, streakDays: 0 },
        placements: 0,
        onAdd: () => undefined,
      }),
    )
    expect(html).toContain('Quick add')
    for (const id of header.quickAdd) {
      expect(html).toContain(escaped(TITLES[id]!))
    }
    expect(html).toContain('This layout is empty')
  })
})

describe('settings panel host', () => {
  const widget = {
    id: 'daily-loop',
    title: 'Review loop',
    schema: schemaFor('daily-loop'),
    config: { maxCards: 5, density: 'minimal', motion: 'calm' },
  }

  it('draws the widget schema with the panel label the widget title produces', () => {
    const html = render(
      React.createElement(WidgetSettingsHost, {
        widget,
        level: 'standard',
        reducedMotion: false,
        history: historyStub,
        onChange: () => undefined,
        onSave: () => undefined,
        onClose: () => undefined,
        onLevelChange: () => undefined,
      }),
    )
    expect(html).toContain('Cards shown')
    expect(html).toContain('Review loop')
    expect(html).toContain('role="complementary"')
  })

  it('hides advanced fields at the basic level and shows them at standard', () => {
    const basic = render(
      React.createElement(WidgetSettingsHost, {
        widget,
        level: 'basic',
        reducedMotion: false,
        history: historyStub,
        onChange: () => undefined,
        onSave: () => undefined,
        onClose: () => undefined,
        onLevelChange: () => undefined,
      }),
    )
    const standard = render(
      React.createElement(WidgetSettingsHost, {
        widget,
        level: 'standard',
        reducedMotion: false,
        history: historyStub,
        onChange: () => undefined,
        onSave: () => undefined,
        onClose: () => undefined,
        onLevelChange: () => undefined,
      }),
    )
    // At basic no advanced group is drawn at all; at standard the fields sit in a group that starts closed.
    expect(basic).not.toContain('aria-expanded="false"')
    expect(standard).toContain('aria-expanded="false"')
    expect(basic).toContain('id="setting-maxCards"')
    expect(basic).not.toContain('id="setting-density"')
  })

  it('says when the density asked for is not available and the smallest readable one is used', () => {
    const chartWidget = {
      id: 'analytics-glimpse',
      title: 'Analytics glimpse',
      schema: schemaFor('analytics-glimpse'),
      config: { density: 'minimal', motion: 'calm' },
    }
    const resolved = resolveDensity('minimal', 'chart')
    expect(resolved.explanation).toBe('smallest-readable')
    const html = render(
      React.createElement(WidgetSettingsHost, {
        widget: chartWidget,
        level: 'standard',
        reducedMotion: false,
        history: historyStub,
        onChange: () => undefined,
        onSave: () => undefined,
        onClose: () => undefined,
        onLevelChange: () => undefined,
      }),
    )
    expect(html).toContain('The smallest readable density is used here.')
  })
})

describe('accessibility panel', () => {
  const unknown = [{ id: 'p9', widget: 'mystery', config: {} }]

  it('refuses to publish while a blocking rule fails, and names the count the check returned', () => {
    const inputs = a11yInputsFor(unknown, TITLES)
    const report = checkLayoutA11y({ revision: 3, widgets: inputs })
    expect(report.blocking).toBeGreaterThan(0)
    expect(a11yBlocksPublish(report)).toBe(true)

    const html = render(
      React.createElement(A11yPanel, {
        items: unknown,
        titles: TITLES,
        revision: 3,
        onPublish: () => undefined,
      }),
    )
    expect(html).toContain('disabled=""')
    expect(html).toContain(
      `${report.blocking} blocking accessibility problems must be fixed first.`,
    )
    // And the finding itself, with the fix sentence the check wrote.
    for (const issue of report.issues) expect(html).toContain(issue.fix)
  })

  it('lets the same panel publish when nothing blocks, so the guard is not always closed', () => {
    const inputs = a11yInputsFor(items, TITLES)
    const report = checkLayoutA11y({ revision: 3, widgets: inputs })
    expect(report.blocking).toBe(0)

    const html = render(
      React.createElement(A11yPanel, {
        items,
        titles: TITLES,
        revision: 3,
        onPublish: () => undefined,
      }),
    )
    expect(html).not.toContain('disabled=""')
    expect(html).not.toContain('must be fixed first')
  })

  it('offers no publish control when the surface has nothing to publish with', () => {
    // The designer passes no handler, so a live-looking button here would do nothing on press.
    const html = render(React.createElement(A11yPanel, { items, titles: TITLES, revision: 3 }))
    expect(html).not.toContain(en('designerPanels.publish'))
  })

  it('says a report belongs to an older revision rather than trusting it', () => {
    const html = render(
      React.createElement(A11yPanel, {
        items,
        titles: TITLES,
        revision: 7,
        reportRevision: 6,
      }),
    )
    expect(html).toContain(en('designerPanels.a11y.stale'))
  })
})

describe('validation panel', () => {
  const overlapping = [
    { id: 'a', widget: 'stats', config: {}, pos: { lg: { x: 0, y: 0, w: 6, h: 6 } } },
    { id: 'b', widget: 'agenda', config: {}, pos: { lg: { x: 0, y: 0, w: 6, h: 6 } } },
  ]

  it('prints the lint findings the lint actually returned, and blocks export while errors remain', () => {
    const lint = lintLayout({
      placements: overlapping.map((item) => ({
        id: item.id,
        widgetType: item.widget,
        ...item.pos.lg,
      })),
      registry: WIDGET_CONSTRAINTS,
    })
    const html = render(
      React.createElement(ValidationPanel, {
        items: overlapping,
        registry: WIDGET_CONSTRAINTS,
        usage: { placements: 2 },
        chain: { widget: 'layout', current: 2, migrations: {} },
        selected: null,
        onRepair: () => undefined,
        onApplyConfig: () => undefined,
      }),
    )
    for (const issue of lint.issues) expect(html).toContain(issue.fix)
    expect(html).toContain(`${lint.errors} errors`)
    if (lint.exportBlocked) expect(html).toContain('Export is blocked until the errors are fixed.')
  })

  it('offers the repair the lint says is safe and counts what it would change', () => {
    const placements = overlapping.map((item) => ({
      id: item.id,
      widgetType: item.widget,
      ...item.pos.lg,
    }))
    const repair = repairAll({ placements, registry: WIDGET_CONSTRAINTS })
    expect(repair.repaired.length).toBeGreaterThan(0)
    const html = render(
      React.createElement(ValidationPanel, {
        items: overlapping,
        registry: WIDGET_CONSTRAINTS,
        usage: { placements: 2 },
        chain: { widget: 'layout', current: 2, migrations: {} },
        selected: null,
        onRepair: () => undefined,
        onApplyConfig: () => undefined,
      }),
    )
    expect(html).toContain('Repair what is safe')
    expect(html).toContain(`Repaired ${repair.repaired.length} placements`)
  })

  it('names a limit that has been passed, from the limits check itself', () => {
    const usage = { placements: 400 }
    const over = limitViolations(checkLayoutLimits(usage))
    expect(over.length).toBeGreaterThan(0)
    const html = render(
      React.createElement(ValidationPanel, {
        items: overlapping,
        registry: WIDGET_CONSTRAINTS,
        usage,
        chain: { widget: 'layout', current: 2, migrations: {} },
        selected: null,
        onRepair: () => undefined,
        onApplyConfig: () => undefined,
      }),
    )
    for (const check of over) expect(html).toContain(check.limit)
  })
})

describe('preview panel', () => {
  it('walks the widget state machine and prints the states it reached', () => {
    const html = render(
      React.createElement(PreviewPanel, {
        items,
        width: 0,
        editorWidth: 1200,
        policy: 'daily',
        lastFetchedAt: null,
        now: 0,
        budget: { interactiveMs: 200, minFps: 50, maxLongTaskMs: 50 },
        measured: { interactiveMs: 120, fps: 59, longestTaskMs: 20 },
        marks: [],
      }),
    )
    expect(html).toContain(nextWidgetState('loading', 'loaded'))
    expect(html).toContain('Within the performance budget.')
    expect(html).toContain('The preview is read only and never writes.')
  })

  it('says the surface is over its budget when the measurement is over it', () => {
    const html = render(
      React.createElement(PreviewPanel, {
        items,
        width: 390,
        editorWidth: 1200,
        policy: 'live',
        lastFetchedAt: 0,
        now: 600_000,
        budget: { interactiveMs: 200, minFps: 50, maxLongTaskMs: 50 },
        measured: { interactiveMs: 900, fps: 21, longestTaskMs: 400 },
        marks: [{ surface: 'designer', widgetId: 'p1', renderMs: 42, at: 1 }],
      }),
    )
    expect(html).toContain(
      en('designerPanels.preview.budgetOver', { metric: 'interactive 900ms · fps 21' }),
    )
    expect(html).toContain('p1 42ms')
  })

  it('says nothing has measured the layout instead of reporting a verdict it did not earn', () => {
    // The designer passes no measurement: the panel must not claim the layout is within budget.
    const html = render(
      React.createElement(PreviewPanel, {
        items,
        width: 390,
        editorWidth: 1200,
        policy: 'daily',
        lastFetchedAt: null,
        now: 0,
        budget: { interactiveMs: 200, minFps: 50, maxLongTaskMs: 50 },
        marks: [],
      }),
    )
    expect(html).toContain(en('designerPanels.preview.notMeasured'))
    expect(html).not.toContain(en('designerPanels.preview.budgetOk'))
  })
})

describe('print panel', () => {
  it('prints the page count and split the pagination returned, and states the limitations', () => {
    const widgets = items.map((item) => ({
      id: item.id,
      title: TITLES[item.widget]!,
      kind: 'list' as const,
      values: 'x',
      heightPx: 320,
    }))
    const breaks = paginate(widgets)
    const plan = printPlan({ widgets, title: 'My layout', date: '2026-12-02' })
    expect(plan.uploads).toBe(false)

    const html = render(
      React.createElement(PrintPanel, {
        items,
        titles: TITLES,
        layoutName: 'My layout',
        date: '2026-12-02',
      }),
    )
    expect(html).toContain(`${breaks.pages.length} pages`)
    for (const limitation of PREVIEW_LIMITATIONS) expect(html).toContain(limitation)
    expect(html).toContain('uploads false')
  })

  it('lists the preview landmarks the preview plan produced', () => {
    const blocks = items.map((item) => ({
      id: item.id,
      kind: 'heading' as const,
      heightMm: 8,
    }))
    const plan = previewPlan(blocks, { pageSize: 'A4', margin: 'normal' })
    const nodes = previewA11yNodes(plan)
    expect(nodes.length).toBeGreaterThan(0)
    const html = render(
      React.createElement(PrintPanel, {
        items,
        titles: TITLES,
        layoutName: 'My layout',
        date: '2026-12-02',
      }),
    )
    expect(html).toContain('Preview landmarks')
  })
})

describe('safe mode panel', () => {
  it('reports safe mode from the query flag and lists the repair actions with what each removes', () => {
    expect(safeModeRequested('?safe=1')).toBe(true)
    const options = repairOptions({
      unsupportedWidgets: 2,
      nonDefaultConfigs: 3,
      layoutName: 'Draft',
    })
    const html = render(
      React.createElement(SafeModePanel, {
        search: '?safe=1',
        unsupportedWidgets: 2,
        nonDefaultConfigs: 3,
        layoutName: 'Draft',
        layoutAccess: 'edit',
        pageAccess: 'edit',
        isOwner: true,
        lockedWidgets: [],
        selectedWidgetId: 'p1',
        placements: items.map((item) => ({ id: item.id, region: 'grid' as const })),
        width: 1200,
        surface: 'course',
        requestedHeader: ['timer', 'not-a-header-widget'],
      }),
    )
    expect(html).toContain('Safe mode is on')
    for (const option of options) expect(html).toContain(escaped(option.removes))
    expect(html).toContain('Access: edit')
  })
})

describe('history panel', () => {
  it('says a save is on this device when the queue holds it, from the save state machine', () => {
    const state = saveState({ online: false, pending: 2, sending: false, failed: false })
    expect(state).toBe('saved-on-device')
    const html = render(
      React.createElement(HistoryPanel, {
        history: historyStub,
        online: false,
        queue: [
          {
            id: 'q1',
            deviceId: 'dev',
            seq: 1,
            kind: 'layout-save',
            targetId: 'layout-1',
            payload: {},
            createdAt: 1,
          },
        ],
        sending: false,
        failed: false,
        targetId: 'layout-1',
        onUndoQueuedDelete: () => undefined,
      }),
    )
    expect(html).toContain('Saved on this device, waiting to send.')
    expect(html).toContain('1 waiting to send')
    expect(html).toContain('Offline:')
  })
})
