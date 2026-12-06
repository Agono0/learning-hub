import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'

const transport = vi.hoisted(() => ({ get: vi.fn(), send: vi.fn() }))
vi.mock('@/lib/transport', () => ({ apiGet: transport.get, apiSend: transport.send }))

import { LogRedactionAudit } from '../../src/components/LogRedactionAudit'

/**
 * The policy names a catalog key per row, and the page printed `t(key ?? '')`. A row with no key
 * therefore rendered an empty string: a cell that looks like a translation which failed to load,
 * with nothing on screen to say which of the two it is. The page now falls back to the field name it
 * always knows, and leaves an unknown key to the translator, which prints the key itself.
 */
const BODY = {
  allowed: [
    { field: 'value', descriptionKey: 'logs.allowed.value' },
    { field: 'unnamedField' },
    { field: 'staleField', descriptionKey: 'logs.allowed.keyThatNoCatalogCarries' },
  ],
  debug: [],
  redacted: [{ field: 'note' }],
  debugTtlMinutes: 60,
  reviewKey: 'logs.review.body',
}

beforeEach(() => {
  cleanup()
  transport.get.mockReset()
  transport.get.mockResolvedValue(BODY)
})

describe('/settings/log-redaction rows without a description', () => {
  it('says the field name instead of an empty string, and lets an unknown key show itself', async () => {
    const { container } = render(<LogRedactionAudit locale="en" />)
    // The field name appears twice for a row with no description key: the field itself, and the
    // sentence where a description would be.
    expect((await screen.findAllByText('unnamedField')).length).toBeGreaterThan(1)

    const paragraphs = [...container.querySelectorAll('p')].map((p) => p.textContent ?? '')
    expect(paragraphs).not.toContain('')
    // The row whose key the policy did not name says the field name where its sentence would be.
    expect(paragraphs).toContain('unnamedField')
    // The row whose key no catalog carries shows the key, not a blank.
    expect(paragraphs).toContain('logs.allowed.keyThatNoCatalogCarries')
  })
})
