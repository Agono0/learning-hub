import { describe, expect, it } from 'vitest'
import {
  DELETE_KINDS,
  TRASH_DAYS,
  emptyMemory,
  planDelete,
  purge,
  rememberChoice,
  restore,
  suggestedChoices,
  trashNoteParams,
  type DeleteChoices,
} from '../src/reading/delete'

const counts = { annotations: 12, cards: 3, notes: 1 }
const deleteAll: DeleteChoices = { annotations: 'delete', cards: 'delete', notes: 'delete' }

describe('deleting a reading item (RDX-003)', () => {
  it('three counts appear before the choice', () => {
    expect(DELETE_KINDS).toEqual(['annotations', 'cards', 'notes'])
    const plan = planDelete(counts, deleteAll)
    expect(plan.counts).toEqual(counts)
  })

  it('keeping cards removes only the link', () => {
    const plan = planDelete(counts, { ...deleteAll, cards: 'keep' })
    expect(plan.detachCards).toBe(true)
    expect(plan.trashed).toEqual(['annotations', 'notes'])
    expect(purge(plan).keptCards).toBe(true)
  })

  it('the trash holds thirty days and restores all three together', () => {
    expect(TRASH_DAYS).toBe(30)
    const plan = planDelete(counts, deleteAll)
    expect(restore(plan.trashed).restored).toEqual(['annotations', 'cards', 'notes'])
  })

  it('a remembered choice lasts one session', () => {
    const memory = rememberChoice(emptyMemory(), planDelete(counts, deleteAll), true)
    expect(suggestedChoices(memory)).toEqual(deleteAll)
    expect(suggestedChoices(emptyMemory())).toBeNull()
    const notRemembered = rememberChoice(emptyMemory(), planDelete(counts, deleteAll), false)
    expect(suggestedChoices(notRemembered)).toBeNull()
  })
})

describe('the trash note names its window as a value', () => {
  it('passes the trash window in days', () => {
    expect(trashNoteParams()).toEqual({ days: TRASH_DAYS })
  })
})
