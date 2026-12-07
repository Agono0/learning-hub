/**
 * Task-view customizer (S3-44) + save-as-view bar (S3-85) — SSR rendering of
 * the per-view show/hide/sort/group panel and the save capture bar, plus the
 * device-local settings store contract (defaults, round-trip, corruption
 * fallback). The settings store is window-guarded, so off-storage reads
 * exercise the default path in node.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  defaultTaskViewSettings,
  loadTaskViewSettings,
  narrowTaskViewSettings,
  saveTaskViewSettings,
} from '../src/lib/task-view-settings'
import { TaskViewCustomizer } from '../src/components/tasks/TaskViewCustomizer'
import { SaveViewBar } from '../src/components/tasks/SaveViewBar'
import {
  SavedViewsList,
  TASK_VIEWS_KEY,
} from '../src/components/tasks/SavedViewsList'
import { LEGACY_EN as en_legacy } from '@learning-hub/core/i18n/catalogs/legacy-en'
import { en as en_p1_designer_panels } from '@learning-hub/core/i18n/catalogs/lanes/p1-designer-panels'
import { en as en_l6u_reading_lists } from '@learning-hub/core/i18n/catalogs/lanes/l6u-reading-lists'

const clean = (html: string): string => html.replace(/<!-- -->/g, '')

describe('task-view settings store (S3-44)', () => {
  it('defaults: everything on, manual order, flat list', () => {
    expect(defaultTaskViewSettings()).toEqual({
      showEstimate: true,
      showPriority: true,
      showDeadline: true,
      showTags: true,
      showProject: false,
      sortBy: 'manual',
      groupBy: 'none',
    })
  })

  it('an unknown sort/group key falls back to its default instead of throwing', () => {
    expect(narrowTaskViewSettings({ sortBy: 'random' })).toEqual(defaultTaskViewSettings())
    expect(narrowTaskViewSettings({ groupBy: 'assignee' })).toEqual(defaultTaskViewSettings())
    expect(narrowTaskViewSettings({ sortBy: 'priority' }).sortBy).toBe('priority')
  })

  it('a malformed stored payload reads as the defaults, a sound field beside a broken one survives', () => {
    expect(narrowTaskViewSettings('nonsense')).toEqual(defaultTaskViewSettings())
    expect(narrowTaskViewSettings(null)).toEqual(defaultTaskViewSettings())
    expect(narrowTaskViewSettings([])).toEqual(defaultTaskViewSettings())
    expect(narrowTaskViewSettings({ showProject: 'yes' })).toEqual(defaultTaskViewSettings())
    expect(narrowTaskViewSettings({ sortBy: 'priority', showProject: 'yes' })).toEqual({
      ...defaultTaskViewSettings(),
      sortBy: 'priority',
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('a corrupted record in storage loads as the defaults and saves narrowed', () => {
    const store = new Map<string, string>()
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => {
          store.set(key, value)
        },
      },
    })
    store.set('lh:task-view-settings:today', 'not json{')
    expect(loadTaskViewSettings('today')).toEqual(defaultTaskViewSettings())
    store.set('lh:task-view-settings:today', JSON.stringify({ sortBy: 'random', showTags: false }))
    expect(loadTaskViewSettings('today')).toEqual({
      ...defaultTaskViewSettings(),
      showTags: false,
    })
    saveTaskViewSettings('today', { ...defaultTaskViewSettings(), showTags: false })
    expect(JSON.parse(store.get('lh:task-view-settings:today') ?? '{}')).toEqual({
      ...defaultTaskViewSettings(),
      showTags: false,
    })
  })
})

describe('TaskViewCustomizer rendering', () => {
  const settings = defaultTaskViewSettings()

  it('renders show/hide toggles for all five columns plus sort/group', () => {
    const html = clean(
      renderToString(
        React.createElement(TaskViewCustomizer, {
          viewName: en_legacy['notes.props.today'],
          settings,
          onSettingsChange: () => {},
        }),
      ),
    )
    expect(html).toContain('View options — Today')
    expect(html).toContain('Show estimate vs spent')
    expect(html).toContain('Show project')
    expect(html).toContain(en_p1_designer_panels['designerPanels.field.sortBy'])
    expect(html).toContain(en_legacy['database.chart.group'])
  })

  it('is settings only: five switches, the sort/group selects, and no name field to save a view with', () => {
    const html = clean(
      renderToString(
        React.createElement(TaskViewCustomizer, {
          viewName: en_legacy['notes.props.today'],
          settings,
          onSettingsChange: () => {},
        }),
      ),
    )
    // The named-view capture lives in SaveViewBar; this panel must not grow a second one.
    expect(html.match(/role="switch"/g) ?? []).toHaveLength(5)
    expect(html.match(/<select/g) ?? []).toHaveLength(2)
    expect(html).not.toContain('<input')
  })
})

describe('SavedViewsList rendering (S3-17)', () => {
  const views = [
    { id: 7, name: 'Roadmap', kind: 'custom', filter: {}, sortBy: 'priority', groupBy: 'project' },
    { id: 9, name: 'Errands', kind: 'custom', filter: {}, sortBy: null, groupBy: null },
  ]

  it('lists a row per saved view with a delete control, and marks the applied one', () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    client.setQueryData(TASK_VIEWS_KEY, { views })
    const html = clean(
      renderToString(
        React.createElement(
          QueryClientProvider,
          { client },
          React.createElement(SavedViewsList, { activeId: 7, onApply: () => {} }),
        ),
      ),
    )
    expect(html.match(/<li /g) ?? []).toHaveLength(2)
    expect(html.match(/aria-pressed="true"/g) ?? []).toHaveLength(1)
    expect(html.match(/aria-label="Delete/g) ?? []).toHaveLength(2)
    expect(html).toContain('Roadmap')
  })

  it('renders nothing when no view was saved yet', () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    client.setQueryData(TASK_VIEWS_KEY, { views: [] })
    const html = clean(
      renderToString(
        React.createElement(
          QueryClientProvider,
          { client },
          React.createElement(SavedViewsList, { activeId: null, onApply: () => {} }),
        ),
      ),
    )
    expect(html).toBe('')
  })
})

describe('SaveViewBar rendering (S3-85)', () => {
  const bar = () =>
    React.createElement(
      QueryClientProvider,
      { client: new QueryClient({ defaultOptions: { queries: { retry: false } } }) },
      React.createElement(SaveViewBar, {
        filter: { tagId: 3 },
        sortBy: 'priority',
        groupBy: 'none',
      }),
    )

  it('renders the capture affordance before opening', () => {
    expect(clean(renderToString(bar()))).toContain('Save as view')
    expect(clean(renderToString(bar()))).not.toContain(en_l6u_reading_lists['l6u.views.name'])
  })
})
