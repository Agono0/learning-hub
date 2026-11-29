/** DBS-172 and DBS-308: the JSON document, its refusals, id remapping and the Trello mapping. */
import { describe, expect, it } from 'vitest'
import { newBlockId } from '../src/blocks/index'
import {
  parseDatabaseJson,
  parseTrelloBoard,
  planTransfer,
  type TransferDoc,
} from '../src/databases/index'

const trello = JSON.stringify({
  name: 'Sprint',
  lists: [
    { id: 'l1', name: 'Todo', closed: false },
    { id: 'l2', name: 'Old', closed: true },
  ],
  cards: [
    {
      name: 'مهمة',
      desc: 'details',
      idList: 'l1',
      due: '2026-01-02T10:00:00.000Z',
      dueComplete: true,
      labels: [{ name: '', color: 'green' }],
      closed: false,
    },
    { name: 'archived', idList: 'l1', closed: true },
    { name: 'in closed list', idList: 'l2', closed: false },
  ],
})

describe('Trello import', () => {
  it('keeps open cards in open lists and groups the board view by list', () => {
    const doc = parseTrelloBoard(trello, newBlockId)
    expect(doc.title).toBe('Sprint')
    expect(doc.rows).toHaveLength(1)
    expect(doc.rows[0].title).toBe('مهمة')
    const list = doc.properties.find((p) => p.name === 'List')!
    expect(list.config.options).toHaveLength(1)
    expect(doc.views[0].layout).toBe('board')
    expect(doc.views[0].config.groupBy).toBe(list.id)
  })
  it('refuses a file that is not a board', () => {
    expect(() => parseTrelloBoard('{"a":1}', newBlockId)).toThrow(/Trello/)
    expect(() => parseTrelloBoard('nope', newBlockId)).toThrow(/valid JSON/)
  })
})

describe('JSON document', () => {
  const base = (over: Record<string, unknown> = {}) =>
    JSON.stringify({
      format: 'learning-hub-db',
      version: 1,
      title: 'T',
      properties: [{ id: 'a', name: 'Title', type: 'title', config: {} }],
      views: [],
      rows: [],
      ...over,
    })
  it('refuses unknown versions, formats and property types', () => {
    expect(() => parseDatabaseJson(base({ version: 2 }))).toThrow(/version 2/)
    expect(() => parseDatabaseJson(base({ format: 'x' }))).toThrow(/not a Learning Hub/)
    expect(() =>
      parseDatabaseJson(
        base({ properties: [{ id: 'a', name: 'X', type: 'relation', config: {} }] }),
      ),
    ).toThrow(/unsupported type/)
  })
  it('remaps ids and drops view references to missing properties with a warning', () => {
    const doc = parseDatabaseJson(
      base({
        views: [
          {
            name: 'V',
            layout: 'table',
            config: {
              version: 1,
              visiblePropertyIds: ['a', 'gone'],
              filter: { op: 'and', items: [{ propertyId: 'gone', operator: 'empty' }] },
              sorts: [{ propertyId: 'gone', direction: 'asc' }],
              groupBy: 'gone',
              showNewProperties: true,
            },
          },
        ],
        rows: [{ title: 'r', values: { gone: 'x' } }],
      }),
    ) as TransferDoc
    const plan = planTransfer(doc, newBlockId)
    expect(plan.properties[0].id).not.toBe('a')
    expect(plan.views[0].config.visiblePropertyIds).toEqual([plan.properties[0].id])
    expect(plan.views[0].config.sorts).toEqual([])
    expect(plan.views[0].config.groupBy).toBeNull()
    expect(plan.rows[0].values).toEqual({})
    expect(plan.warnings.length).toBeGreaterThanOrEqual(2)
  })
})
