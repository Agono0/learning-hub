/**
 * Binding a data widget to a source (spec 06.06 DSG-501): ids only, the widget's accepted kinds, and
 * three honest states - unbound, ready and denied.
 */
import { describe, expect, it } from 'vitest'
import {
  bindingState,
  pickableSources,
  rebind,
  validateBinding,
  type BindableSource,
  type BindingWidget,
  type WidgetBinding,
} from '../src/designer/binding'

const widget: BindingWidget = { id: 'due-cards', accepts: ['database', 'view'] }

function source(over: Partial<BindableSource> = {}): BindableSource {
  return {
    id: 'db-decks',
    kind: 'database',
    name: 'Decks',
    readable: true,
    properties: ['deck', 'due'],
    ...over,
  }
}

describe('binding validation (DSG-501 rule 7)', () => {
  it('accepts a database binding the widget takes', () => {
    expect(validateBinding(widget, { kind: 'database', id: 'db-decks' })).toEqual({ ok: true })
  })

  it('refuses a missing binding at the binding path', () => {
    const check = validateBinding(widget, null)
    expect(check).toMatchObject({
      ok: false,
      problem: { code: 'missing_id', path: 'config.binding' },
    })
  })

  it('refuses an unknown kind with its field path', () => {
    const bad = { kind: 'spreadsheet', id: 'x' } as unknown as WidgetBinding
    expect(validateBinding(widget, bad)).toMatchObject({
      ok: false,
      problem: { code: 'unknown_kind', path: 'config.binding.kind' },
    })
  })

  it('refuses a kind the widget does not accept', () => {
    expect(validateBinding(widget, { kind: 'metric', id: 'm-1' })).toMatchObject({
      ok: false,
      problem: { code: 'kind_not_accepted' },
    })
  })

  it('refuses a view binding with no view', () => {
    expect(validateBinding(widget, { kind: 'view', id: 'v-1' })).toMatchObject({
      ok: false,
      problem: { code: 'missing_view', path: 'config.binding.viewId' },
    })
  })

  it('refuses a query binding with no query', () => {
    const queryWidget: BindingWidget = { id: 'chart', accepts: ['query'] }
    expect(validateBinding(queryWidget, { kind: 'query', id: 'q-1', query: ' ' })).toMatchObject({
      ok: false,
      problem: { code: 'missing_query', path: 'config.binding.query' },
    })
    expect(validateBinding(queryWidget, { kind: 'query', id: 'q-1', query: 'due < now' })).toEqual({
      ok: true,
    })
  })
})

describe('binding state (DSG-501 rules 3, 5)', () => {
  it('is unbound with no binding and with a source that no longer exists', () => {
    expect(bindingState(null, [source()])).toBe('unbound')
    expect(bindingState({ kind: 'database', id: 'gone' }, [source()])).toBe('unbound')
  })

  it('is ready for a readable source and denied for one the learner cannot read', () => {
    expect(bindingState({ kind: 'database', id: 'db-decks' }, [source()])).toBe('ready')
    expect(bindingState({ kind: 'database', id: 'db-decks' }, [source({ readable: false })])).toBe(
      'denied',
    )
  })
})

describe('the source picker (DSG-501 rule 6)', () => {
  it('lists only readable sources, recent first then by name', () => {
    const picked = pickableSources([
      source({ id: 'b', name: 'Beta' }),
      source({ id: 'a', name: 'Alpha' }),
      source({ id: 'c', name: 'Gamma', lastUsedAt: 1_700_000_000_000 }),
      source({ id: 'hidden', name: 'Hidden', readable: false }),
    ])
    expect(picked.map((entry) => entry.id)).toEqual(['c', 'a', 'b'])
  })
})

describe('rebinding (DSG-501 rule 4)', () => {
  it('keeps the filters the new source has and drops the rest with a note', () => {
    const result = rebind({ deck: 'bio', due: true, colour: 'red' }, source())
    expect(result.keptFilters).toEqual(['deck', 'due'])
    expect(result.droppedFilters).toEqual(['colour'])
    expect(result.note).toBe('filters_dropped')
    expect(result.binding).toEqual({ kind: 'database', id: 'db-decks' })
  })

  it('says nothing when every filter survives', () => {
    const result = rebind({ deck: 'bio' }, source())
    expect(result.note).toBeNull()
    expect(result.droppedFilters).toEqual([])
  })

  it('takes the kind from the source and keeps the view it belongs to', () => {
    const result = rebind({}, source({ id: 'view-1', kind: 'view', name: 'Due today' }), {
      kind: 'view',
      viewId: 'db-decks',
    })
    expect(result.binding).toEqual({ kind: 'view', id: 'view-1', viewId: 'db-decks' })
  })
})
