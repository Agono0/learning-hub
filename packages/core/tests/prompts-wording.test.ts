import { describe, expect, it } from 'vitest'
import { MAX_BODY_CHARS, MAX_BUTTONS, MAX_TITLE_CHARS, lintPrompt } from '../src/prompts/wording'

describe('prompt wording (NDG-006)', () => {
  it('passes neutral copy in both languages', () => {
    expect(
      lintPrompt({
        title: 'Pick up where you left off',
        body: 'On Reading, 42% read.',
        buttons: ['Open', 'Later'],
      }),
    ).toEqual([])
    expect(
      lintPrompt({
        title: 'أكمل من حيث توقفت',
        body: 'في كتاب القراءة، ٤٢٪.',
        buttons: ['افتح', 'لاحقًا'],
      }),
    ).toEqual([])
  })

  it('flags a pressure word in English', () => {
    const problems = lintPrompt({ title: 'Do not miss your streak', body: 'x', buttons: ['Ok'] })
    expect(problems.map((p) => p.problem)).toContain('pressure_word')
  })

  it('flags a pressure word in Arabic, not only in English', () => {
    const problems = lintPrompt({ title: 'لا تفوّت فرصتك', body: 'x', buttons: ['حسنًا'] })
    expect(problems.map((p) => p.problem)).toContain('pressure_word')
  })

  it('flags more than two buttons and no choice at all', () => {
    expect(
      lintPrompt({ title: 't', body: 'b', buttons: ['a', 'b', 'c'] }).map((p) => p.problem),
    ).toContain('too_many_buttons')
    expect(MAX_BUTTONS).toBe(2)
    expect(lintPrompt({ title: 't', body: 'b', buttons: [] }).map((p) => p.problem)).toContain(
      'no_choice',
    )
  })

  it('flags copy that is too long for a card', () => {
    const problems = lintPrompt({
      title: 't'.repeat(MAX_TITLE_CHARS + 1),
      body: 'b'.repeat(MAX_BODY_CHARS + 1),
      buttons: ['a'],
    })
    expect(problems.filter((p) => p.problem === 'too_long')).toHaveLength(2)
  })
})
