/**
 * One question embedded alone (EMB-004, spec 14.10): which questions may be
 * asked on their own, what a response says it skipped, and the two page
 * pieces the single-question routes lean on. Pure decisions, no database.
 */
import { describe, expect, it } from 'vitest'
import {
  notAskedQuestionIds,
  plainFormHtml,
  plainResultHtml,
  singleQuestionDecision,
  statedPageHtml,
} from '../src/forms'

const text = { propertyType: 'text', conditional: false }

describe('which questions can be embedded alone', () => {
  it('allows a plain question on a form that takes no files', () => {
    expect(singleQuestionDecision({ field: text, hasFileUpload: false })).toEqual({
      embeddable: true,
      refusal: null,
    })
  })

  it('refuses a conditional question, because the condition may never be met (rule 6)', () => {
    expect(
      singleQuestionDecision({ field: { ...text, conditional: true }, hasFileUpload: false }),
    ).toEqual({ embeddable: false, refusal: 'conditional' })
  })

  it('refuses a file question, and any question on a form that collects files (rule 7)', () => {
    expect(
      singleQuestionDecision({
        field: { propertyType: 'file', conditional: false },
        hasFileUpload: false,
      }),
    ).toEqual({ embeddable: false, refusal: 'file_upload' })
    // EMB-001 rule 7 applies to the whole form, so one question of it is out too.
    expect(singleQuestionDecision({ field: text, hasFileUpload: true })).toEqual({
      embeddable: false,
      refusal: 'file_upload',
    })
  })

  it('refuses a question that is no longer on the form (rule 10)', () => {
    expect(singleQuestionDecision({ field: null, hasFileUpload: false })).toEqual({
      embeddable: false,
      refusal: 'question_gone',
    })
  })

  it('reads a multi-word property type however the database spells it', () => {
    expect(
      singleQuestionDecision({
        field: { propertyType: 'long_text', conditional: false },
        hasFileUpload: false,
      }),
    ).toEqual({ embeddable: true, refusal: null })
  })
})

describe('what a single-question response says it skipped', () => {
  it('names every question it did not ask, in form order (rule 3)', () => {
    expect(notAskedQuestionIds([{ id: 'a' }, { id: 'b' }, { id: 'c' }], ['b'])).toEqual(['a', 'c'])
  })

  it('names nothing when the response answered everything', () => {
    expect(notAskedQuestionIds([{ id: 'a' }], ['a'])).toEqual([])
  })
})

describe('the pages a single-question embed shows', () => {
  const words = {
    requiredMark: '*',
    conditionalNote: 'Shows when an earlier answer calls for it.',
    submit: 'Send',
    honeypot: 'Leave empty',
    noScriptNote: 'This page works without JavaScript.',
    fileNeedsScript: 'Files need JavaScript.',
  }

  it('states that the page is one question of a longer form', () => {
    const html = plainFormHtml({
      title: 'Survey',
      description: '',
      questions: [
        {
          id: 'q1',
          label: 'Your name',
          help: '',
          required: true,
          readOnly: false,
          propertyType: 'text',
        },
      ],
      contextNote: 'This is one question of a longer form.',
      action: '/api/f/abc/submit-plain?embed=1&question=q1',
      idempotencyKey: 'key-12345678',
      words,
    })
    expect(html).toContain('This is one question of a longer form.')
    expect(html).toContain('name="q_q1"')
    expect(html).toContain('action="/api/f/abc/submit-plain?embed=1&amp;question=q1"')
    // Only the one question is on the page.
    expect(html).not.toContain('name="q_q2"')
  })

  it('offers the full form after the answer, and omits it when the owner turned it off', () => {
    const withLink = plainResultHtml({
      title: 'Survey',
      reference: 'ref-1',
      link: { href: '/f/abc', label: 'Open the full form' },
      words: { accepted: 'Thank you', reference: 'Reference' },
    })
    expect(withLink).toContain('<a href="/f/abc">Open the full form</a>')
    const withoutLink = plainResultHtml({
      title: 'Survey',
      reference: 'ref-1',
      words: { accepted: 'Thank you', reference: 'Reference' },
    })
    expect(withoutLink).not.toContain('/f/abc')
  })

  it('states one thing on a refusal page and escapes what it was given', () => {
    const html = statedPageHtml({
      title: 'Survey',
      heading: 'This question is no longer on the form',
      body: 'The form changed after this snippet was made.',
      link: { href: '/f/abc', label: 'Open the full form' },
    })
    expect(html).toContain('This question is no longer on the form')
    expect(html).toContain('<a href="/f/abc">Open the full form</a>')
    const escaped = statedPageHtml({
      title: '<script>x</script>',
      heading: 'Nothing here',
      body: 'Body',
    })
    expect(escaped).not.toContain('<script>x</script>')
    expect(escaped).toContain('&lt;script&gt;x&lt;/script&gt;')
  })
})
