import { describe, expect, it } from 'vitest'
import { formatMessage } from '../src/i18n/plural'
import { blockingIssues, lintMessage, requiredCategories } from '../src/i18n/message-lint'

const rules = (locale: string, template: string) =>
  lintMessage(locale, template).map((i) => `${i.severity}:${i.rule}`)

describe('message lint (FMT-004)', () => {
  it('a plain message and a full English plural are clean', () => {
    expect(lintMessage('en', 'Hello {name}')).toEqual([])
    expect(lintMessage('en', '{n, plural, one {# card} other {# cards}}')).toEqual([])
  })

  it('an unknown argument type is a save-time error (rule 1)', () => {
    expect(rules('en', '{n, bogus, one {x} other {y}}')).toEqual(['error:argument-type'])
    expect(lintMessage('en', '{n, bogus}')[0]!.message).toContain('bogus')
  })

  it('a plural without other is a blocking error (rule 2)', () => {
    const issues = lintMessage('en', '{n, plural, one {# card}}')
    expect(blockingIssues(issues).map((i) => i.message)).toContain('plural n has no other case')
  })

  it('Arabic needs the six categories and the lint blocks a missing one (rule 3)', () => {
    const issues = lintMessage('ar', '{n, plural, one {# a} other {# b}}')
    const messages = blockingIssues(issues).map((i) => i.message)
    expect(messages).toEqual(
      expect.arrayContaining([
        'plural n is missing zero',
        'plural n is missing two',
        'plural n is missing few',
        'plural n is missing many',
      ]),
    )
    expect(
      lintMessage('ar', '{n, plural, zero {a} one {b} two {c} few {d} many {e} other {f}}'),
    ).toEqual([])
  })

  it('warns when another locale needs a category the message lacks', () => {
    expect(requiredCategories('ru')).toEqual(
      expect.arrayContaining(['one', 'few', 'many', 'other']),
    )
    const issues = lintMessage('ru', '{n, plural, one {a} other {b}}')
    expect(issues.map((i) => `${i.severity}:${i.rule}`)).toEqual([
      'warning:plural-category',
      'warning:plural-category',
    ])
    expect(blockingIssues(issues)).toEqual([])
  })

  it('flags an apostrophe that starts quoting before a syntax character (rule 4)', () => {
    expect(rules('en', "It's {name}")).toEqual([])
    expect(rules('en', "Use '{name}' here")).toEqual(['warning:apostrophe'])
    expect(rules('en', "Don''t '{")).toContain('warning:apostrophe')
    expect(rules('en', "Don''t")).toEqual([])
  })

  it('MF2 syntax in an MF1 message fails (rule 5)', () => {
    expect(rules('en', '.match {$n :number} one {{one}} * {{many}}')).toEqual(['error:mf2'])
    expect(rules('en', 'Hello {$name}')).toEqual(['error:mf2'])
  })

  it('unbalanced braces are a syntax error', () => {
    expect(rules('en', 'Hello {name')).toEqual(['error:syntax'])
    expect(rules('en', 'Hello }')).toEqual(['error:syntax'])
  })

  it('explicit selectors sit beside categories and # renders the count (rule 6)', () => {
    const t = '{n, plural, =0 {none} one {# card} other {# cards}}'
    expect(lintMessage('en', t)).toEqual([])
    expect(formatMessage(t, { n: 0 }, 'en')).toBe('none')
    expect(formatMessage(t, { n: 1 }, 'en')).toBe('1 card')
    expect(formatMessage(t, { n: 5 }, 'en')).toBe('5 cards')
  })

  it('CI fails on an invalid message and passes a valid one', () => {
    expect(blockingIssues(lintMessage('en', '{n, plural, one {x}}')).length).toBeGreaterThan(0)
    expect(blockingIssues(lintMessage('en', '{n, plural, one {x} other {y}}'))).toEqual([])
  })
})
