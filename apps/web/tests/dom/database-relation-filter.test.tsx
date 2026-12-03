/**
 * DBS-120 rule 5 and DBS-121 from the reader's side: picking a related row and filtering by one
 * both name a live row of the target database, never a hand-typed id.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import {
  addProperty,
  createDatabase,
  type DatabaseRow,
  type DatabaseState,
  type FilterGroup,
} from '@learning-hub/core/databases/index'

import { DatabaseCellEditor } from '../../src/components/databases/DatabaseCellEditor'
import { DatabaseFilterBuilder } from '../../src/components/databases/DatabaseFilterBuilder'

const t = (key: string, params?: Record<string, unknown>) =>
  params ? `${key} ${JSON.stringify(params)}` : key

const id = (n: number) => `0000000000000000000000${String(n).padStart(4, '0')}`

function seeded(): DatabaseState {
  let s = createDatabase({
    id: id(1),
    workspaceId: id(2),
    pageId: id(3),
    title: 'Projects',
    titlePropertyId: id(4),
    viewId: id(5),
  })
  s = addProperty(s, {
    id: id(6),
    name: 'Owner',
    type: 'relation',
    config: { relationId: 'db-people', cardinality: 'many' },
  })
  return s
}

const relationProperty = () => seeded().properties.find((p) => p.id === id(6))!

const row = (values: Record<string, unknown>): DatabaseRow => ({
  id: id(7),
  pageId: id(3),
  title: 'Launch',
  values: values as DatabaseRow['values'],
  position: 'a0',
  createdAt: 0,
  updatedAt: 0,
  deletedAt: null,
})

afterEach(cleanup)

describe('picking a related row in a cell (DBS-120 rule 5)', () => {
  it('offers only the live rows of the target database', () => {
    const commit = vi.fn().mockResolvedValue(undefined)
    render(
      <DatabaseCellEditor
        row={row({ [id(6)]: [] })}
        property={relationProperty()}
        commit={commit}
        t={t}
        relationTargets={[
          { id: 'person-1', title: 'Nour' },
          { id: 'person-2', title: '' },
        ]}
      />,
    )
    const select = screen.getByLabelText(/database.cell.label/) as HTMLSelectElement
    expect(Array.from(select.options).map((o) => o.textContent)).toEqual([
      'database.presentation.noValue',
      'Nour',
      'database.presentation.untitled',
    ])
    expect(screen.queryByText('database.relation.noTargets')).toBeNull()
    select.options[1].selected = true
    fireEvent.change(select)
    expect(commit).toHaveBeenCalledWith(['person-1'])
  })

  it('says the target list is empty instead of offering a pick that cannot exist', () => {
    render(
      <DatabaseCellEditor
        row={row({ [id(6)]: [] })}
        property={relationProperty()}
        commit={vi.fn()}
        t={t}
        relationTargets={[]}
      />,
    )
    expect(screen.getByText('database.relation.noTargets')).toBeTruthy()
  })
})

describe('filtering by a related row (DBS-121)', () => {
  const filter = (value: unknown): FilterGroup => ({
    op: 'and',
    items: [
      {
        propertyId: id(6),
        operator: 'relation.contains',
        value: value as never,
      },
    ],
  })

  it('names the target row by title instead of asking for an id', () => {
    const onChange = vi.fn()
    render(
      <DatabaseFilterBuilder
        state={seeded()}
        filter={filter(null)}
        t={t}
        relationChoices={{ 'db-people': [{ id: 'person-1', title: 'Nour' }] }}
        onChange={onChange}
      />,
    )
    const select = screen.getByLabelText(/database.views.value/) as HTMLSelectElement
    expect(select.tagName).toBe('SELECT')
    expect(Array.from(select.options).map((o) => o.textContent)).toEqual([
      'database.views.none',
      'Nour',
    ])
    fireEvent.change(select, { target: { value: 'person-1' } })
    expect(onChange).toHaveBeenCalled()
    const committed = onChange.mock.calls[0][0] as FilterGroup
    expect((committed.items[0] as { value: unknown }).value).toBe('person-1')
  })

  it('says the target database has no live rows rather than showing an empty picker', () => {
    render(
      <DatabaseFilterBuilder
        state={seeded()}
        filter={filter(null)}
        t={t}
        relationChoices={{ 'db-people': [] }}
        onChange={vi.fn()}
      />,
    )
    const select = screen.getByLabelText(/database.views.value/) as HTMLSelectElement
    expect(Array.from(select.options).map((o) => o.textContent)).toEqual([
      'database.views.none',
      'database.relation.noTargets',
    ])
  })

  it('keeps a plain field when the target list is not loaded yet', () => {
    render(
      <DatabaseFilterBuilder state={seeded()} filter={filter(null)} t={t} onChange={vi.fn()} />,
    )
    expect((screen.getByLabelText(/database.views.value/) as HTMLElement).tagName).toBe('INPUT')
  })
})
