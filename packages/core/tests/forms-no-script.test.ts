/**
 * When JavaScript is off (NJS-001, spec 14.122): the plain render shows every
 * question, resolves pipes to plain text, keeps the honeypot and the
 * idempotency key, and the checklist names the features that need scripts.
 */
import { describe, expect, it } from 'vitest'
import {
  hasPipe,
  linearQuestions,
  plainFormHtml,
  plainProblemHtml,
  plainResultHtml,
  plainText,
  scriptOnlyFeatures,
  type PlainQuestion,
} from '../src/forms/no-script'

const words = {
  requiredMark: '*',
  conditionalNote: 'Shown because this page has no scripts.',
  submit: 'Send',
  honeypot: 'Leave this empty',
  noScriptNote: 'This page works without scripts.',
  fileNeedsScript: 'A file answer needs the scripted page.',
  accepted: 'Thank you',
  reference: 'Reference',
  refused: 'Not sent',
  back: 'Back to the form',
}

const questions: PlainQuestion[] = [
  { id: 'f1', label: 'Your name', help: '', required: true, readOnly: false, propertyType: 'text' },
  {
    id: 'f2',
    label: 'Why {{Your name}}?',
    help: 'Say a little',
    required: false,
    readOnly: false,
    propertyType: 'long-text',
    conditional: true,
  },
  {
    id: 'f3',
    label: 'Colour',
    help: '',
    required: false,
    readOnly: false,
    propertyType: 'select',
    options: [
      { id: 'o1', label: 'Red' },
      { id: 'o2', label: 'Blue' },
    ],
  },
]

describe('pipes without scripts', () => {
  it('reads a pipe as the question it points at', () => {
    expect(plainText('Why {{ Your name }}?')).toBe('Why Your name?')
    expect(hasPipe('Why {{Your name}}?')).toBe(true)
    expect(hasPipe('No pipe here')).toBe(false)
  })

  it('resolves every label and help text, and keeps the conditional flag', () => {
    const linear = linearQuestions(questions)
    expect(linear[1].label).toBe('Why Your name?')
    expect(linear[1].conditional).toBe(true)
    expect(linear[0].conditional).toBeUndefined()
  })
})

describe('the plain form page', () => {
  const html = plainFormHtml({
    title: 'Feedback',
    description: 'Tell us {{Your name}}',
    questions,
    action: '/api/f/abc/submit-plain',
    idempotencyKey: 'key-12345678',
    language: 'ar',
    words,
  })

  it('shows every question, including the one a condition would hide', () => {
    expect(html).toContain('Your name')
    expect(html).toContain('Why Your name?')
    expect(html).toContain('Shown because this page has no scripts.')
    expect(html).toContain('Colour')
  })

  it('is a real form post that keeps the dedupe and the honeypot', () => {
    expect(html).toContain('method="post"')
    expect(html).toContain('action="/api/f/abc/submit-plain"')
    expect(html).toContain('name="idempotencyKey" value="key-12345678"')
    expect(html).toContain('name="_hp"')
    expect(html).toContain('<button type="submit">Send</button>')
  })

  it('carries the language direction without a script', () => {
    expect(html).toContain('<html lang="ar" dir="rtl">')
    expect(html).toContain('This page works without scripts.')
  })

  it('renders a select with the owner options and a textarea for long text', () => {
    expect(html).toContain('<option value="o1">Red</option>')
    expect(html).toContain('<textarea id="q_f2"')
  })

  it('escapes what the owner wrote', () => {
    const escaped = plainFormHtml({
      title: '<script>x</script>',
      description: '',
      questions: [],
      action: '/a',
      idempotencyKey: 'k',
      words,
    })
    expect(escaped).not.toContain('<script>x</script>')
    expect(escaped).toContain('&lt;script&gt;')
  })
})

describe('the pages after the answer', () => {
  it('gives the reference and nothing to resubmit', () => {
    const html = plainResultHtml({
      title: 'Feedback',
      reference: 'sub_123',
      words,
    })
    expect(html).toContain('sub_123')
    expect(html).toContain('noindex')
    expect(html).not.toContain('<form')
  })

  it('lists every refusal with a way back to the form', () => {
    const html = plainProblemHtml({
      title: 'Feedback',
      messages: ['Your name is required', 'Pick a colour'],
      backHref: '/api/f/abc/plain',
      words,
    })
    expect(html).toContain('Your name is required')
    expect(html).toContain('Pick a colour')
    expect(html).toContain('href="/api/f/abc/plain"')
  })
})

describe('the publish checklist', () => {
  it('names only the features the form actually uses', () => {
    expect(scriptOnlyFeatures({ conditionalFields: 0, pipedTexts: 0, savesDrafts: false })).toEqual(
      [],
    )
    expect(scriptOnlyFeatures({ conditionalFields: 2, pipedTexts: 0, savesDrafts: false })).toEqual(
      ['conditional'],
    )
    expect(scriptOnlyFeatures({ conditionalFields: 1, pipedTexts: 1, savesDrafts: true })).toEqual([
      'conditional',
      'piping',
      'resume',
    ])
  })
})
