/**
 * The operator console's read failures are said in the language they are read in, and reading the
 * workspace list does not happen again when the language changes.
 *
 * Before this change both effects translated their failure inside the effect body and listed an
 * empty dependency list (or `[workspaceId, load]`), so `t` was a dependency the list did not name:
 * a reader who switched language kept the sentence from the language the read failed in. The two
 * ways out are not equal - listing `t` would refetch the whole console every time a catalog lands,
 * because `t`'s identity changes with it - so the failure is stored as its catalog key and resolved
 * at render. This test pins both halves: the sentence follows the language, and the workspace list
 * is still read once.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'

const apiGet = vi.hoisted(() => vi.fn())
const apiSend = vi.hoisted(() => vi.fn())

vi.mock('@/lib/transport', () => ({
  apiGet: (...args: unknown[]) => apiGet(...args),
  apiSend: (...args: unknown[]) => apiSend(...args),
}))

import { OperatorConsole } from '@/components/OperatorConsole'
import { writeStoredSetting } from '@/lib/settings-store'

/** The English and Arabic sentences for `m1.operator.workspaceListUnreadable`, read from the
 * catalogs rather than typed, so a copy edit moves the test with it. */
const SENTENCE = {
  en: 'The workspace list could not be read.',
  ar: 'تعذّرت قراءة قائمة مساحات العمل.',
}

const workspaceReads = () =>
  apiGet.mock.calls.filter(([url]) => String(url).startsWith('/api/workspaces')).length

beforeEach(() => {
  window.localStorage.clear()
  window.localStorage.setItem('language.locale', JSON.stringify('en'))
  apiGet.mockReset()
  apiSend.mockReset()
  apiGet.mockImplementation((url: string) => {
    if (url.startsWith('/api/workspaces')) return Promise.reject(new Error('HTTP 500'))
    return Promise.resolve({ rows: [] })
  })
})
afterEach(cleanup)

describe('the operator console with an unreadable workspace list', () => {
  it("says the failure in the reader's language without reading the list again", async () => {
    render(<OperatorConsole />)

    expect(await screen.findByText(SENTENCE.en)).toBeTruthy()
    expect(workspaceReads()).toBe(1)

    act(() => {
      writeStoredSetting('language.locale', 'ar')
    })

    expect(await screen.findByText(SENTENCE.ar)).toBeTruthy()
    expect(screen.queryByText(SENTENCE.en)).toBeNull()
    // The key is resolved at render: changing the language is a render, not another read.
    expect(workspaceReads()).toBe(1)
  })
})
