/**
 * @file packages/core/tests/rules.test.ts
 * @description Copy rules for the words a person reads (LBL-001).
 *
 * Each case is a sentence the product could plausibly ship, and the rule it breaks. The word lists
 * are starting points, so the tests pin behaviour on both sides: a rule fires on the form it names
 * and stays quiet on a word that merely contains it.
 */

import { describe, expect, it } from 'vitest'
import {
  blockingCopyIssues,
  COPY_MAX_WORDS,
  COPY_RULES,
  copyIsClean,
  lintCopy,
} from '../src/content/rules'

const rules = (text: string, kind?: 'message' | 'button' | 'empty-state') =>
  lintCopy(text, { kind }).map((issue) => issue.rule)

describe('the rule list says what it enforces (LBL-001.1)', () => {
  it('gives every rule a statement and no rule an empty one', () => {
    const entries = Object.entries(COPY_RULES)
    expect(entries.length).toBeGreaterThanOrEqual(6)
    for (const [, statement] of entries) expect(statement.length).toBeGreaterThan(10)
  })
})

describe('no sentence carries more than one idea (LBL-001.3)', () => {
  it('accepts a sentence at the limit', () => {
    const atLimit = Array.from({ length: COPY_MAX_WORDS }, (_, i) => `word${i}`).join(' ')
    expect(rules(atLimit)).toEqual([])
  })

  it('reports the sentence that runs over it, with its length', () => {
    const overLimit = Array.from({ length: COPY_MAX_WORDS + 3 }, (_, i) => `word${i}`).join(' ')
    const issues = lintCopy(overLimit)
    expect(issues.map((issue) => issue.rule)).toEqual(['one-idea'])
    expect(issues[0]!.message).toContain(String(COPY_MAX_WORDS + 3))
    expect(issues[0]!.severity).toBe('error')
  })

  it('counts each sentence on its own, so two short sentences pass', () => {
    expect(copyIsClean('The export is ready. Open it from the downloads list.')).toBe(true)
  })

  it('lets a caller raise the limit for a quoted legal sentence', () => {
    const long = Array.from({ length: 30 }, (_, i) => `word${i}`).join(' ')
    expect(lintCopy(long, { maxWords: 40 })).toEqual([])
  })
})

describe('copy never blames the reader (LBL-001.2)', () => {
  it('reports the accusing word and suggests the honest shape', () => {
    const issues = lintCopy('Invalid date.')
    expect(issues.map((issue) => issue.rule)).toEqual(['no-blame'])
    expect(issues[0]!.fragment).toBe('invalid')
    expect(issues[0]!.message).toContain('say what happened')
  })

  it('stays quiet when the word only sits inside a longer one', () => {
    expect(copyIsClean('The saved filter is invalidated by a new column.')).toBe(true)
  })

  it('catches the forms that read as an order', () => {
    expect(rules('You must choose a workspace first.')).toContain('no-blame')
    expect(rules("You can't delete the last owner.")).toContain('no-blame')
  })

  it('treats blame as a warning a writer can weigh, not a blocker', () => {
    expect(blockingCopyIssues('Invalid date.')).toEqual([])
  })
})

describe('no emdash and no slang (LBL-001.5)', () => {
  it('blocks an emdash and names the replacement', () => {
    const issues = lintCopy('Saved, but not synced — retry when you are online.')
    expect(issues.map((issue) => issue.rule)).toEqual(['no-emdash'])
    expect(issues[0]!.severity).toBe('error')
    expect(issues[0]!.message).toContain('comma or a full stop')
  })

  it('leaves an en dash alone, because it marks a range', () => {
    expect(copyIsClean('Pages 4–9 were exported.')).toBe(true)
  })

  it('reports slang and chat shorthand', () => {
    expect(rules('Gonna save this now.')).toContain('no-slang')
    expect(rules('Sorta worked.')).toContain('no-slang')
  })

  it('does not read slang out of an ordinary word', () => {
    expect(copyIsClean('Yesterday the deck was published.')).toBe(true)
  })
})

describe('a button label is a verb, not a sentence (LBL-001.1)', () => {
  it('accepts a label that starts with a verb', () => {
    expect(lintCopy('Save changes', { kind: 'button' })).toEqual([])
    expect(lintCopy('Retry', { kind: 'button' })).toEqual([])
  })

  it('warns when the first word is not a verb it knows', () => {
    const issues = lintCopy('Changes', { kind: 'button' })
    expect(issues.map((issue) => issue.rule)).toEqual(['button-verb'])
    expect(issues[0]!.severity).toBe('warning')
  })

  it('blocks a label that ends like a sentence', () => {
    const issues = lintCopy('Save changes.', { kind: 'button' })
    expect(issues.map((issue) => issue.rule)).toEqual(['button-punctuation'])
    expect(issues[0]!.severity).toBe('error')
  })

  it('applies no button rules to a message', () => {
    expect(rules('Changes.', 'message')).toEqual([])
  })

  it('reads an ellipsis as part of the label, not as punctuation', () => {
    expect(rules('Delete…', 'button')).toEqual([])
  })
})

describe('the check is quiet where it should be', () => {
  it('answers nothing for an empty string', () => {
    expect(lintCopy('')).toEqual([])
    expect(lintCopy('   ')).toEqual([])
  })

  it('passes the copy this repo already ships', () => {
    expect(copyIsClean('Could not load the diagnostics report.')).toBe(true)
    expect(copyIsClean('Open it from the downloads list.')).toBe(true)
  })

  it('does not fire English word lists inside Arabic copy', () => {
    expect(copyIsClean('تعذر تحميل التقرير. أعد المحاولة عند الاتصال.')).toBe(true)
  })
})
