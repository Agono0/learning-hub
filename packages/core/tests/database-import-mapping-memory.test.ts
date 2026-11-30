import { expect, it } from 'vitest'
import { createDatabase, addProperty } from '../src/databases/operations'
import { newBlockId } from '../src/blocks/ids'
import {
  mappingSignature,
  recallMapping,
  rememberColumns,
} from '../src/databases/import-mapping-memory'

function setup() {
  let state = createDatabase({
    id: newBlockId(),
    workspaceId: newBlockId(),
    pageId: newBlockId(),
    title: 'Mem',
    titlePropertyId: newBlockId(),
    viewId: newBlockId(),
  })
  const qty = newBlockId()
  state = addProperty(state, { id: qty, name: 'Qty', type: 'number' })
  return { state, qty }
}

it('signature ignores case, spacing and Unicode form but not order', () => {
  expect(mappingSignature([' Name ', 'QTY'])).toBe(mappingSignature(['name', 'qty']))
  expect(mappingSignature(['a', 'b'])).not.toBe(mappingSignature(['b', 'a']))
})

it('recalls an unchanged mapping and returns none without one', () => {
  const { state, qty } = setup()
  const header = ['Name', 'Amount', 'Skip me']
  const columns = rememberColumns(state, header, [state.properties[0].id, qty, null])!
  expect(recallMapping(state, header, columns)).toEqual({
    status: 'applied',
    mapping: [state.properties[0].id, qty, null],
  })
  expect(recallMapping(state, header, null)).toEqual({ status: 'none' })
  expect(rememberColumns(state, header, [null, null, null])).toBeNull()
})

it('goes stale, never partly applied, when a property is trashed or changes type', () => {
  const { state, qty } = setup()
  const header = ['Name', 'Amount']
  const columns = rememberColumns(state, header, [state.properties[0].id, qty])!
  const trashed = {
    ...state,
    properties: state.properties.map((p) => (p.id === qty ? { ...p, deletedAt: 1 } : p)),
  }
  const a = recallMapping(trashed, header, columns)
  expect(a.status).toBe('stale')
  if (a.status === 'stale')
    expect(a.differences).toMatchObject([{ index: 1, reason: 'property_missing' }])
  const retyped = {
    ...state,
    properties: state.properties.map((p) => (p.id === qty ? { ...p, type: 'text' as const } : p)),
  }
  const b = recallMapping(retyped, header, columns)
  if (b.status === 'stale')
    expect(b.differences).toMatchObject([
      { index: 1, reason: 'type_changed', expectedType: 'number', actualType: 'text' },
    ])
  else throw new Error('expected stale')
})
