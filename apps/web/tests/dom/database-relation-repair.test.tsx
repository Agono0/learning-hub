/**
 * DBS-120 rules 4 and 6 from the reader's side: a broken reference can be repaired in place, and
 * the reverse question ("what points at this row") has an answer on the cell instead of only in an
 * API. Both talk to the relations route, so the fetch stub here is the route's contract.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'

const repairDanglingRelation = vi.fn()
const relationSources = vi.fn()
vi.mock('@/lib/databases-api', () => ({
  repairDanglingRelation: (...args: unknown[]) => repairDanglingRelation(...args),
  relationSources: (...args: unknown[]) => relationSources(...args),
}))

import { DatabaseDanglingRepair } from '../../src/components/databases/DatabaseDanglingRepair'
import {
  DatabaseRelationSources,
  DatabaseRelationSourcesToggle,
} from '../../src/components/databases/DatabaseRelationSources'

const t = (key: string, params?: Record<string, unknown>) =>
  params ? `${key} ${JSON.stringify(params)}` : key

beforeEach(() => {
  repairDanglingRelation.mockReset()
  relationSources.mockReset()
})
afterEach(cleanup)

const choices = [
  { id: 'row-a', title: 'Alpha' },
  { id: 'row-b', title: '' },
]

const mountRepair = (over: Record<string, unknown> = {}) => {
  const onRepaired = vi.fn()
  render(
    <DatabaseDanglingRepair
      databaseId="db-1"
      workspaceId="ws-1"
      rowId="row-1"
      propertyId="prop-1"
      dangling={['gone-1']}
      choices={choices}
      onRepaired={onRepaired}
      t={t}
      {...over}
    />,
  )
  return onRepaired
}

describe('repairing a dangling relation (DBS-120 rule 6)', () => {
  it('renders nothing when nothing is dangling', () => {
    mountRepair({ dangling: [] })
    expect(screen.queryByText('database.relation.repair')).toBeNull()
  })

  it('points the broken id at a live row and reports the stored value', async () => {
    repairDanglingRelation.mockResolvedValueOnce({ value: ['row-a'] })
    const onRepaired = mountRepair()
    fireEvent.click(screen.getByText('database.relation.repair'))
    const select = screen.getByLabelText('database.relation.replacement') as HTMLSelectElement
    // The id that is broken is named, and the choices are the target database's live rows.
    expect(screen.getByText('gone-1')).toBeTruthy()
    expect(Array.from(select.options).map((o) => o.textContent)).toEqual([
      'database.relation.drop',
      'Alpha',
      'database.presentation.untitled',
    ])
    fireEvent.change(select, { target: { value: 'row-a' } })
    await waitFor(() => expect(onRepaired).toHaveBeenCalledWith(['row-a']))
    expect(repairDanglingRelation).toHaveBeenCalledWith('db-1', 'ws-1', {
      propertyId: 'prop-1',
      rowId: 'row-1',
      danglingId: 'gone-1',
      replacement: 'row-a',
    })
  })

  it('drops the reference by sending a null replacement', async () => {
    repairDanglingRelation.mockResolvedValueOnce({ value: [] })
    const onRepaired = mountRepair()
    fireEvent.click(screen.getByText('database.relation.repair'))
    const select = screen.getByLabelText('database.relation.replacement') as HTMLSelectElement
    fireEvent.change(select, { target: { value: '' } })
    await waitFor(() => expect(onRepaired).toHaveBeenCalledWith([]))
    expect(repairDanglingRelation.mock.calls[0][2].replacement).toBeNull()
  })

  it('says so instead of claiming success when the route refuses', async () => {
    repairDanglingRelation.mockRejectedValueOnce(new Error('not_a_live_row'))
    const onRepaired = mountRepair()
    fireEvent.click(screen.getByText('database.relation.repair'))
    fireEvent.change(screen.getByLabelText('database.relation.replacement'), {
      target: { value: 'row-a' },
    })
    expect(await screen.findByRole('alert')).toBeTruthy()
    expect(screen.getByRole('alert').textContent).toBe('database.relation.repairFailed')
    expect(onRepaired).not.toHaveBeenCalled()
  })

  it('treats a network failure the same way as a refusal', async () => {
    repairDanglingRelation.mockRejectedValueOnce(new Error('offline'))
    const onRepaired = mountRepair()
    fireEvent.click(screen.getByText('database.relation.repair'))
    fireEvent.change(screen.getByLabelText('database.relation.replacement'), {
      target: { value: 'row-a' },
    })
    expect((await screen.findByRole('alert')).textContent).toBe('database.relation.repairFailed')
    expect(onRepaired).not.toHaveBeenCalled()
  })
})

const titleOf = (id: string) => (id === 'row-b' ? '' : id === 'row-a' ? 'Alpha' : '')

describe('the reverse side of a relation (DBS-120 rule 4)', () => {
  it('lists the rows that point here by title', async () => {
    relationSources.mockResolvedValueOnce({ sources: ['row-a', 'row-b'] })
    render(
      <DatabaseRelationSources
        databaseId="db-1"
        workspaceId="ws-1"
        propertyId="prop-1"
        rowId="row-9"
        titleOf={titleOf}
        t={t}
      />,
    )
    const list = await screen.findByLabelText('database.relation.sources')
    expect(relationSources).toHaveBeenCalledWith('db-1', 'ws-1', 'prop-1', 'row-9')
    expect(Array.from(list.querySelectorAll('li')).map((li) => li.textContent)).toEqual([
      'Alpha',
      'database.presentation.untitled',
    ])
  })

  it('says nothing links here rather than showing an empty list', async () => {
    relationSources.mockResolvedValueOnce({ sources: [] })
    render(
      <DatabaseRelationSources
        databaseId="db-1"
        workspaceId="ws-1"
        propertyId="prop-1"
        rowId="row-9"
        titleOf={titleOf}
        t={t}
      />,
    )
    expect(await screen.findByText('database.relation.noSources')).toBeTruthy()
    expect(screen.queryByLabelText('database.relation.sources')).toBeNull()
  })

  it('stays closed until asked, then asks once per linked row', async () => {
    relationSources.mockResolvedValue({ sources: [] })
    render(
      <DatabaseRelationSourcesToggle
        databaseId="db-1"
        workspaceId="ws-1"
        propertyId="prop-1"
        targets={['row-a', 'row-b']}
        titleOf={titleOf}
        t={t}
      />,
    )
    expect(relationSources).not.toHaveBeenCalled()
    fireEvent.click(screen.getByText('database.relation.sources'))
    await waitFor(() => expect(relationSources).toHaveBeenCalledTimes(2))
    expect(relationSources.mock.calls.map((call) => call[3])).toEqual(['row-a', 'row-b'])
  })
})
