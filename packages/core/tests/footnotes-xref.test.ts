import { describe, expect, it } from 'vitest'
import { brokenLinkNotice, emptyStack, popPlace, pushPlace } from '../src/footnotes/xref'
import { BACK_STACK_DEPTH } from '../src/footnotes/types'

const AT = (offset: number) => ({ offset })

describe('back stack (FTR-003 rules 1 and 2)', () => {
  it('holds ten places and drops the oldest', () => {
    let stack = emptyStack()
    for (let i = 0; i < BACK_STACK_DEPTH + 3; i += 1) stack = pushPlace(stack, AT(i))
    expect(stack.entries).toHaveLength(BACK_STACK_DEPTH)
    expect(stack.entries[0]).toEqual(AT(3))
    expect(stack.entries[stack.entries.length - 1]).toEqual(AT(BACK_STACK_DEPTH + 2))
  })

  it('takes the last place back, and has nowhere to go on an empty stack', () => {
    const popped = popPlace(pushPlace(emptyStack(), AT(5)))
    expect(popped.place).toEqual(AT(5))
    expect(popped.stack.entries).toEqual([])
    expect(popPlace(emptyStack()).place).toBeNull()
  })
})

describe('a link that leads nowhere (FTR-003 rule 5)', () => {
  it('says so instead of moving the reader', () => {
    expect(brokenLinkNotice()).toEqual({ key: 'footnotes.link.missing', params: {} })
  })
})
