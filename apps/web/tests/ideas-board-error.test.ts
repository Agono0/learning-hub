import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { Callout } from '../src/ui'

/**
 * The ideas board used to have no error state: a failed GET /api/ideas left the
 * skeleton on screen forever, with no message and no way back. The board now
 * says the read failed, in the reader's language, and offers a Retry that
 * refetches. These checks are node-level: the catalog resolves in both locales,
 * the Callout really carries the alert role and the retry control, and the page
 * wires the branch (source contract, the same mechanical check the a11y
 * contract uses).
 */

const here = dirname(fileURLToPath(import.meta.url))
const WEB = resolve(here, '..')
const pageSource = readFileSync(join(WEB, 'app/ideas/page.tsx'), 'utf8')

const KEYS = ['ideas.error.title', 'ideas.error.detail', 'ideas.error.retry'] as const

describe('ideas board error copy', () => {
  it('resolves English copy from the lane catalog', () => {
    const { t } = createTranslator('en')
    expect(t('ideas.error.title')).toBe('Could not load the idea board.')
    expect(t('ideas.error.detail')).toBe('Your ideas are safe. The board just could not read them.')
    expect(t('ideas.error.retry')).toBe('Try again')
  })

  it('resolves Arabic copy, and it is not the English fallback', () => {
    const en = createTranslator('en')
    const ar = createTranslator('ar')
    for (const key of KEYS) {
      const value = ar.t(key)
      expect(value).not.toBe(key)
      expect(value).not.toBe(en.t(key))
      expect(value.length).toBeGreaterThan(0)
    }
    expect(ar.t('ideas.error.title')).toBe('تعذّر تحميل لوحة الأفكار.')
  })
})

describe('the error callout is an alert with a keyboard-reachable retry', () => {
  it('renders role="alert" with the title, detail and a real button', () => {
    const html = renderToStaticMarkup(
      React.createElement(
        Callout,
        { tone: 'danger', title: 'Could not load the idea board.' },
        React.createElement('p', null, 'Your ideas are safe.'),
        React.createElement('button', { type: 'button' }, 'Try again'),
      ),
    )
    expect(html).toContain('role="alert"')
    expect(html).toContain('Could not load the idea board.')
    expect(html).toContain('<button type="button">Try again</button>')
  })
})

describe('the board wires the error branch before the skeleton', () => {
  it('reads isError and refetch from the list query', () => {
    expect(pageSource).toContain('isError,')
    // The branch shows the catalog copy and the retry label, not the raw error object: the page
    // destructures `{ data, isError, refetch }` and nothing reads the error itself.
    expect(pageSource).not.toContain('queryError')
    expect(pageSource).toContain('isError, refetch }')
=======
    // This used to assert the literals `error: queryError,` and `refetch,`. Both pinned the
    // source to one way of reading the list query's error, and the first was already stale:
    // the page destructures `isError` and `refetch` from `useQuery` and wires the branch
    // below, which is the behaviour this test exists to protect.
    expect(pageSource).toContain('const { data, isError, refetch } = useQuery')
    expect(pageSource).toContain('onClick={() => void refetch()}')
  })

  it('renders the alert with the catalog copy and the retry label', () => {
    expect(pageSource).toContain("tr('ideas.error.title')")
    expect(pageSource).toContain("tr('ideas.error.detail')")
    expect(pageSource).toContain("tr('ideas.error.retry')")
    expect(pageSource).toContain('<Callout tone="danger"')
  })

  it('checks the error before falling through to the skeleton', () => {
    const errorAt = pageSource.indexOf('{isError ? (')
    const skeletonAt = pageSource.indexOf(') : data === undefined ? (')
    expect(errorAt).toBeGreaterThan(-1)
    expect(skeletonAt).toBeGreaterThan(errorAt)
  })
})
