/**
 * The plan a note ↔ card link repair applies (spec 22.9 REL-1004).
 *
 * The plan is the only thing standing between a finding and a mass edit: it dedupes a card that
 * names both a deleted note and a deleted bullet, caps the run, and says in words what each action
 * clears so the record a person reads is not a list of ids with no verb.
 */
import { describe, expect, it } from 'vitest'
import {
  EMPTY_NOTE_CARD_LINKS,
  NOTE_CARD_LINK_LIMIT,
  planNoteCardLinkRepair,
  summarizeNoteCardLinks,
} from '../src/integrity/note-card-links'

describe('summarizeNoteCardLinks', () => {
  it('counts a card that names both a deleted note and a deleted bullet once', () => {
    const summary = summarizeNoteCardLinks({
      cardsWithoutNote: [3, 4],
      cardsWithoutBullet: [4, 5],
      bulletsWithoutCard: [9],
      reachedLimit: false,
    })
    expect(summary.cards).toBe(3)
    expect(summary.bullets).toBe(1)
    expect(summary.total).toBe(4)
  })

  it('reports an empty database as empty rather than as unchecked', () => {
    expect(summarizeNoteCardLinks(EMPTY_NOTE_CARD_LINKS)).toEqual({
      cards: 0,
      bullets: 0,
      total: 0,
      reachedLimit: false,
    })
  })
})

describe('planNoteCardLinkRepair', () => {
  it('dedupes the card list and states what each action clears', () => {
    const plan = planNoteCardLinkRepair({
      cardsWithoutNote: [7, 2],
      cardsWithoutBullet: [2],
      bulletsWithoutCard: [11],
      reachedLimit: false,
    })
    expect(plan.cardIds).toEqual([2, 7])
    expect(plan.bulletIds).toEqual([11])
    expect(plan.deferred).toBe(0)
    expect(plan.record).toEqual([
      'clear cards#2: its note or bullet no longer exists',
      'clear cards#7: its note or bullet no longer exists',
      'clear note_bullets#11: its card no longer exists',
    ])
  })

  it('caps the run and states how much it left', () => {
    const plan = planNoteCardLinkRepair(
      {
        cardsWithoutNote: [1, 2, 3],
        cardsWithoutBullet: [],
        bulletsWithoutCard: [8, 9],
        reachedLimit: true,
      },
      4,
    )
    expect(plan.cardIds).toHaveLength(3)
    expect(plan.bulletIds).toHaveLength(1)
    expect(plan.deferred).toBe(1)
    expect(plan.record).toHaveLength(4)
  })

  it('keeps the default cap at the constant the check reads', () => {
    const many = Array.from({ length: NOTE_CARD_LINK_LIMIT + 25 }, (_, i) => i + 1)
    const plan = planNoteCardLinkRepair({
      cardsWithoutNote: many,
      cardsWithoutBullet: [],
      bulletsWithoutCard: [],
      reachedLimit: true,
    })
    expect(plan.cardIds).toHaveLength(NOTE_CARD_LINK_LIMIT)
    expect(plan.deferred).toBe(25)
  })
})
