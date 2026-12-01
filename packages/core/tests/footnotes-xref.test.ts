import { describe, expect, it } from 'vitest'
import {
  BACK_STACK_DEPTH,
  backVisible,
  brokenLinkNotice,
  emptyXrefStack,
  popXref,
  pushXref,
  resolveTarget,
  xrefKeyAction,
} from '../src/footnotes/xref'

const AT = (offset: number) => ({ chapterId: 'ch1', offset })

describe('back stack (FTR-003 rules 1 and 2)', () => {
  it('holds ten places and drops the oldest', () => {
    let stack = emptyXrefStack()
    for (let i = 0; i < BACK_STACK_DEPTH + 3; i += 1) stack = pushXref(stack, AT(i))
    expect(stack.entries).toHaveLength(BACK_STACK_DEPTH)
    expect(stack.entries[0]).toEqual(AT(3))
  })

  it('shows the control only when there is somewhere to go', () => {
    expect(backVisible(emptyXrefStack())).toBe(false)
    const stack = pushXref(emptyXrefStack(), AT(5))
    expect(backVisible(stack)).toBe(true)
    const popped = popXref(stack)
    expect(popped.to).toEqual(AT(5))
    expect(popped.stack.entries).toEqual([])
    expect(popXref(emptyXrefStack()).to).toBeNull()
  })
})

describe('keyboard (FTR-003 rule 3)', () => {
  it('goes back on alt left and Escape, and follows on Enter', () => {
    expect(xrefKeyAction('ArrowLeft', true)).toBe('back')
    expect(xrefKeyAction('Escape')).toBe('back')
    expect(xrefKeyAction('Enter')).toBe('follow')
    expect(xrefKeyAction('ArrowLeft', false)).toBe('none')
  })
})

describe('targets (FTR-003 rules 4 and 5)', () => {
  const known = { chapters: ['ch1', 'ch2'], pages: 20 }

  it('resolves a chapter link and a PDF page link', () => {
    expect(resolveTarget('ch1#note', known)).toEqual({ kind: 'text', chapterId: 'ch1', offset: 0 })
    expect(resolveTarget('page=12', known)).toEqual({ kind: 'pdf', page: 12 })
  })

  it('refuses a page past the document and a chapter that does not exist', () => {
    expect(resolveTarget('page=99', known)).toBeNull()
    expect(resolveTarget('ch9#x', known)).toBeNull()
  })

  it('names the address it tried when the link goes nowhere', () => {
    expect(brokenLinkNotice('ch9#x', resolveTarget('ch9#x', known))).toEqual({
      key: 'l6.footnotes.brokenLink',
      href: 'ch9#x',
    })
    expect(brokenLinkNotice('page=3', resolveTarget('page=3', known))).toBeNull()
  })
})
