/**
 * HIS-021 rule 7: the restore prompt appears only when someone else is on the page, and it knows
 * who among them is editing.
 */
import { describe, expect, it } from 'vitest'
import type { Participant } from '../src/collab-presence/state'
import { restoreCompany } from '../src/history/restore-company'

const person = (userId: string, state: Participant['state']): Participant => ({
  userId,
  state,
  deviceIds: ['d1'],
  tabIds: ['t1'],
  deviceCount: 1,
  tabCount: 1,
  joinedAt: 1,
  lastSeenAt: 2,
})

describe('restore company', () => {
  it('asks nothing when the restorer is alone', () => {
    const r = restoreCompany([person('me', 'editing')], 'me')
    expect(r).toEqual({ others: [], editors: [], needsPrompt: false, choices: [] })
  })

  it('asks, and offers wait or notify, when someone else is viewing', () => {
    const r = restoreCompany([person('me', 'active'), person('sam', 'viewing')], 'me')
    expect(r.others).toEqual(['sam'])
    expect(r.editors).toEqual([])
    expect(r.needsPrompt).toBe(true)
    expect(r.choices).toEqual(['wait', 'notify'])
  })

  it('names the people who are editing, because they hold work a restore would replace', () => {
    const r = restoreCompany(
      [person('me', 'active'), person('sam', 'editing'), person('noor', 'idle')],
      'me',
    )
    expect(r.others).toEqual(['sam', 'noor'])
    expect(r.editors).toEqual(['sam'])
  })

  it('leaves out someone whose tab is only still listed because it went offline', () => {
    const r = restoreCompany([person('me', 'active'), person('sam', 'offline')], 'me')
    expect(r.needsPrompt).toBe(false)
    expect(r.others).toEqual([])
  })
})
