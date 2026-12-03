/**
 * First-run welcome list rules (packages/core/src/first-run/start-here.ts).
 *
 * The point of the list is that it tells the truth about a new account: a step is done when the
 * data says so, a failed read shows nothing instead of zeros, and the list stops showing itself
 * once the account is no longer new. Each of those is pinned below, including the order the hide
 * rules run in.
 */
import { describe, expect, it } from 'vitest'
import {
  CARDS_TO_START,
  FIRST_RUN_STEPS,
  VETERAN_REVIEWS,
  firstRunSteps,
  startHerePlan,
  type FirstRunFacts,
} from '../src/first-run/start-here'

const empty: FirstRunFacts = { decks: 0, cards: 0, reviews: 0, focusSessions: 0, courses: 0 }

const facts = (patch: Partial<FirstRunFacts>): FirstRunFacts => ({ ...empty, ...patch })

describe('firstRunSteps', () => {
  it('reads five steps in the order a person does them', () => {
    const steps = firstRunSteps(empty)
    expect(steps?.map((s) => s.id)).toEqual(['deck', 'cards', 'review', 'session', 'course'])
    expect(steps).toHaveLength(FIRST_RUN_STEPS.length)
  })

  it('points every step at a page that exists', () => {
    const steps = firstRunSteps(empty)!
    expect(steps.map((s) => s.href)).toEqual(['/decks', '/decks', '/review', '/focus', '/courses'])
  })

  it('marks a step done only from the count, not from the previous step', () => {
    // A course with no deck: the course row is done, the deck row is not, and `next` is still the
    // deck — a later step being done never implies the earlier ones are.
    const steps = firstRunSteps(facts({ courses: 1 }))!
    expect(steps.find((s) => s.id === 'course')?.done).toBe(true)
    expect(steps.find((s) => s.id === 'deck')?.done).toBe(false)
    expect(startHerePlan(facts({ courses: 1 })).next?.id).toBe('deck')
  })

  it('needs ten cards for the card step, not one', () => {
    expect(firstRunSteps(facts({ decks: 1, cards: 9 }))?.find((s) => s.id === 'cards')?.done).toBe(
      false,
    )
    expect(
      firstRunSteps(facts({ decks: 1, cards: CARDS_TO_START }))?.find((s) => s.id === 'cards')
        ?.done,
    ).toBe(true)
  })

  it('clamps what the row shows to the target, so a full pile never reads 240 of 10', () => {
    const cards = firstRunSteps(facts({ decks: 3, cards: 240 }))!.find((s) => s.id === 'cards')!
    expect(cards.have).toBe(CARDS_TO_START)
    expect(cards.target).toBe(CARDS_TO_START)
  })

  it('refuses to build steps from a missing or non-numeric count', () => {
    expect(firstRunSteps(null)).toBeNull()
    expect(firstRunSteps({ ...empty, cards: Number.NaN })).toBeNull()
    expect(firstRunSteps({ ...empty, reviews: Infinity })).toBeNull()
    expect(firstRunSteps({ ...empty, decks: undefined as unknown as number })).toBeNull()
  })

  it('treats a negative count as zero rather than as a fact', () => {
    const steps = firstRunSteps(facts({ decks: -4, cards: -1 }))!
    expect(steps.find((s) => s.id === 'deck')?.have).toBe(0)
    expect(steps.every((s) => s.have >= 0)).toBe(true)
  })
})

describe('startHerePlan', () => {
  it('shows a brand-new account the deck step first, at 0 of 5', () => {
    const plan = startHerePlan(empty)
    expect(plan.show).toBe(true)
    expect(plan.reason).toBeNull()
    expect(plan.next?.id).toBe('deck')
    expect(plan.done).toBe(0)
    expect(plan.total).toBe(5)
  })

  it('walks the next step forward as the account fills up', () => {
    expect(startHerePlan(facts({ decks: 1 })).next?.id).toBe('cards')
    expect(startHerePlan(facts({ decks: 1, cards: 12 })).next?.id).toBe('review')
    expect(startHerePlan(facts({ decks: 1, cards: 12, reviews: 1 })).next?.id).toBe('session')
    expect(
      startHerePlan(facts({ decks: 1, cards: 12, reviews: 1, focusSessions: 1 })).next?.id,
    ).toBe('course')
  })

  it('counts done steps for the header', () => {
    const plan = startHerePlan(facts({ decks: 1, cards: 12, reviews: 3 }))
    expect(plan.done).toBe(3)
    expect(plan.total).toBe(5)
  })

  it('hides itself, and says why, once every step is done', () => {
    const plan = startHerePlan(
      facts({ decks: 1, cards: 12, reviews: 3, focusSessions: 2, courses: 1 }),
    )
    expect(plan.show).toBe(false)
    expect(plan.reason).toBe('complete')
    expect(plan.next).toBeNull()
    expect(plan.done).toBe(5)
  })

  it('hides on a dismissal and still reports the state it hid', () => {
    const plan = startHerePlan(facts({ decks: 1 }), { dismissed: true })
    expect(plan.show).toBe(false)
    expect(plan.reason).toBe('dismissed')
    expect(plan.next?.id).toBe('cards')
    expect(plan.done).toBe(1)
  })

  it('dismissal wins over the veteran rule, and both win over showing', () => {
    const veteran = facts({ decks: 1, cards: 50, reviews: VETERAN_REVIEWS })
    expect(startHerePlan(veteran).reason).toBe('veteran')
    expect(startHerePlan(veteran, { dismissed: true }).reason).toBe('dismissed')
  })

  it('leaves a learner who already knows the loop alone', () => {
    // 40 reviews and no course: this is not a new account any more, so no first-week nagging.
    const plan = startHerePlan(
      facts({ decks: 2, cards: 80, reviews: VETERAN_REVIEWS, focusSessions: 1 }),
    )
    expect(plan.show).toBe(false)
    expect(plan.reason).toBe('veteran')
    expect(plan.next?.id).toBe('course')
  })

  it('still shows one review short of the veteran line', () => {
    const plan = startHerePlan(facts({ decks: 2, cards: 80, reviews: VETERAN_REVIEWS - 1 }))
    expect(plan.show).toBe(true)
  })

  it('shows nothing at all when the read failed, and never a zero', () => {
    const plan = startHerePlan(null)
    expect(plan.show).toBe(false)
    expect(plan.reason).toBe('unknown')
    expect(plan.steps).toEqual([])
    expect(plan.next).toBeNull()
    expect(plan.done).toBe(0)
    expect(plan.total).toBe(0)
  })

  it('treats a failed read as unknown even if it was dismissed', () => {
    expect(startHerePlan(null, { dismissed: true }).reason).toBe('unknown')
  })

  it('an account that imported its own deck and cards is past the first two steps', () => {
    const plan = startHerePlan(facts({ decks: 1, cards: 300 }))
    expect(plan.done).toBe(2)
    expect(plan.next?.id).toBe('review')
    expect(plan.show).toBe(true)
  })
})
