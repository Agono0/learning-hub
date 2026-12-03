/**
 * @file apps/web/tests/transport-panel-feedback.test.ts
 * @description The transport panel's error and copy feedback (spec 16.87 TRP-002 and TRP-003).
 *
 * A pasted reply that fails the schema comes back as 400 `{ ok: false, error }` and the shared
 * client throws it, so the panel used to say "network error" and hide the sentence that names the
 * bad field. These tests pin the split and cap of that sentence, the honest network wording, the
 * copy outcome, and the markup that carries them.
 */

import { readFileSync } from 'node:fs'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  COPIED_TEXT_MS,
  copyStatusText,
  MAX_SHOWN_PROBLEMS,
  moreProblemsText,
  splitProblems,
  validationFailure,
} from '../src/lib/transport-feedback'

const { t } = createTranslator('en')
const ar = createTranslator('ar').t

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-transport-')), 'a.db')
vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

const PANEL_SOURCE = readFileSync(
  fileURLToPath(new URL('../src/components/TransportPanel.tsx', import.meta.url)),
  'utf8',
)

describe('schema problems are split and capped', () => {
  it('keeps a single problem whole', () => {
    expect(splitProblems('cards.0.text: Too small')).toEqual({
      problems: ['cards.0.text: Too small'],
      more: 0,
    })
  })

  it('shows three and counts the rest', () => {
    const message = ['a.0: one', 'b.0: two', 'c.0: three', 'd.0: four', 'e.0: five'].join('; ')
    const split = splitProblems(message)
    expect(split.problems).toEqual(['a.0: one', 'b.0: two', 'c.0: three'])
    expect(split.more).toBe(2)
    expect(split.problems).toHaveLength(MAX_SHOWN_PROBLEMS)
  })

  it('drops empty fragments and treats an empty sentence as no problems', () => {
    expect(splitProblems('')).toEqual({ problems: [], more: 0 })
    expect(splitProblems('a: one; ; b: two').problems).toEqual(['a: one', 'b: two'])
  })

  it('words the tail in the singular and the plural', () => {
    expect(moreProblemsText(1, t)).toBe('and 1 more problem')
    expect(moreProblemsText(4, t)).toBe('and 4 more problems')
    expect(moreProblemsText(0, t)).toBe('')
  })

  it('words the tail in Arabic with the right plural form', () => {
    expect(moreProblemsText(1, ar)).toContain('مشكلة واحدة')
    expect(moreProblemsText(2, ar)).toContain('مشكلتان')
    expect(moreProblemsText(4, ar)).toContain('مشكلات')
    expect(moreProblemsText(12, ar)).toContain('مشكلة')
  })
})

describe('a thrown server error is shown, a real network failure is not', () => {
  it('uses the server sentence when the error carries a status', () => {
    const error = Object.assign(new Error('cloze-generator: cards.0.text: Too small'), {
      status: 400,
    })
    expect(validationFailure(error, t)).toEqual({
      text: 'cloze-generator: cards.0.text: Too small',
      network: false,
    })
  })

  it('keeps the honest wording when nothing reached the server', () => {
    expect(validationFailure(new TypeError('Failed to fetch'), t)).toEqual({
      text: 'network error',
      network: true,
    })
    expect(validationFailure(new TypeError('Failed to fetch'), ar).text).toBe('خطأ في الشبكة')
    expect(validationFailure(undefined, t)).toEqual({ text: '', network: false })
  })
})

describe('copy outcome is text', () => {
  it('says Copied, says how to recover, and says nothing before a copy', () => {
    expect(copyStatusText('copied', t)).toBe('Copied')
    expect(copyStatusText('failed', t)).toBe('Copy failed. Select the text and copy it by hand')
    expect(copyStatusText(null, t)).toBe('')
    expect(copyStatusText('copied', ar)).toBe('تم النسخ')
    expect(copyStatusText('failed', ar)).toContain('تعذّر النسخ')
  })

  it('keeps the confirmation up long enough to read', () => {
    expect(COPIED_TEXT_MS).toBe(2500)
  })
})

describe('the route sends the field path the panel now shows', () => {
  let transport: { POST: (req: Request) => Promise<Response> }

  beforeAll(async () => {
    transport = await import('../src/server/handlers/ai/transport/route')
  })

  it('answers 400 with the schema problem for a reply missing a field', async () => {
    const res = await transport.POST(
      new Request('http://localhost/api/ai/transport', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ feature: 'cloze-generator', result: '{"cards":[{"text":"ab"}]}' }),
      }),
    )
    expect(res.status).toBe(400)
    const json = (await res.json()) as { ok?: boolean; error?: string }
    expect(json.ok).toBe(false)
    expect(json.error).toContain('cards.0.text')
  })
})

describe('panel markup carries the state', () => {
  it('labels the paste box and names the prompt preview', () => {
    expect(PANEL_SOURCE).toContain('htmlFor={pasteId}')
    expect(PANEL_SOURCE).toContain("aria-label={t('transport.promptLabel')}")
  })

  it('keeps a live region for the validation sentence and the copy outcome', () => {
    expect(PANEL_SOURCE).toContain('role="status"')
    expect(PANEL_SOURCE).toContain('aria-live="polite"')
  })

  it('exposes both toggle states and uses a logical margin for the hide button', () => {
    expect(PANEL_SOURCE).toContain('aria-expanded={showSteps}')
    expect(PANEL_SOURCE).toContain('aria-expanded={open}')
    expect(PANEL_SOURCE).toContain('ms-auto')
    expect(PANEL_SOURCE).not.toContain('ml-auto')
  })

  it('no longer prints the fixed network error sentence in the panel', () => {
    expect(PANEL_SOURCE).not.toContain('>network error<')
  })
})
