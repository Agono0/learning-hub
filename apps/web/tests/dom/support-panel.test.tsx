/**
 * Settings > Help and support (spec 27.15, ENC-141 to ENC-148; spec 27.47, ENC-463 to ENC-465).
 *
 * What matters here: the check reports a state it cannot read as unknown instead of passing it, the
 * bundle comes back from the route with its files and the sections this build cannot fill named, the
 * crash preview shows the filtered text, the choice is stored for this device, and the page reads in
 * Arabic right to left.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createTranslator } from '@learning-hub/core/i18n'
import { SUPPORT_SCRIPTS } from '@learning-hub/core/support/scripts'
import { SupportPanel } from '../../src/components/SupportPanel'

const en = createTranslator('en').t
const ar = createTranslator('ar').t

const BUNDLE_ANSWER = {
  ok: true,
  appVersion: '0.1.0',
  platform: 'linux x64',
  preview: {
    showsEverySection: true,
    everySectionCanBeUnchecked: true,
    showsWhatTitlesReveal: true,
  },
  shape: { sections: ['appVersion'], titlesIncluded: false, excluded: ['itemTitles', 'itemIds'] },
  file: { files: ['bundle.json', 'summary.txt'], savedLocally: true, uploadedAutomatically: false },
  bundle: { appVersion: '0.1.0' },
  unavailable: [{ section: 'ceremonyRecord', reason: 'device only' }],
  text: '{\n  "appVersion": "0.1.0"\n}',
  summary: 'sections: appVersion',
  sizeBytes: 30,
}

const CRASH_ANSWER = {
  ok: true,
  report: { carriesASnapshot: false, carriesTheWorkspaceId: false },
  capBytes: 262144,
  truncated: {
    lines: ['version: 0.1.0', 'at: item=[redacted:id]'],
    droppedFromTheMiddle: 0,
    sizeBytes: 40,
  },
  text: 'version: 0.1.0\nat: item=[redacted:id]',
  consent: { sentOnlyAfterReview: true },
}

function stubFetch() {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input)
    const body = url.includes('crash-report') ? CRASH_ANSWER : BUNDLE_ANSWER
    return {
      ok: true,
      json: async () => body,
      text: async () => 'version: 0.1.0',
    } as unknown as Response
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

beforeEach(() => {
  window.localStorage.clear()
  Object.defineProperty(navigator, 'storage', {
    configurable: true,
    value: { estimate: async () => ({ quota: 2_000_000_000, usage: 100_000_000 }) },
  })
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('SupportPanel', () => {
  it('reports a check it cannot read as unknown instead of passing it', async () => {
    render(<SupportPanel locale="en" />)
    expect(screen.queryByTestId('support-self-check-items')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: en('support.selfCheck.run') }))
    await waitFor(() => expect(screen.getByTestId('support-self-check-items')).toBeTruthy())
    const unreadable = screen.getByTestId('support-self-check-unreadable')
    expect(unreadable.textContent).toContain(en('support.selfCheck.item.vault_exists'))
    // The storage headroom is read on the device, so it is a real state rather than an unknown.
    expect(screen.getByTestId('support-self-check-items').textContent).toContain(
      en('support.state.pass'),
    )
  })

  it('builds the bundle and shows its files, its size and the section this build cannot fill', async () => {
    const fetchMock = stubFetch()
    render(<SupportPanel locale="en" />)
    fireEvent.click(screen.getByRole('button', { name: en('support.bundle.build') }))
    await waitFor(() => expect(screen.getByTestId('support-bundle-result')).toBeTruthy())
    expect(fetchMock).toHaveBeenCalled()
    const result = screen.getByTestId('support-bundle-result').textContent ?? ''
    expect(result).toContain('bundle.json, summary.txt')
    expect(result).toContain(en('support.bundle.section.ceremonyRecord'))
    expect(result).toContain(en('support.bundle.unavailableReason.ceremonyRecord'))
  })

  it('previews a crash report and shows the filtered text', async () => {
    stubFetch()
    render(<SupportPanel locale="en" />)
    fireEvent.click(screen.getByRole('button', { name: en('support.crash.preview') }))
    await waitFor(() => expect(screen.getByTestId('support-crash-result')).toBeTruthy())
    expect(screen.getByTestId('support-crash-result').textContent).toContain('[redacted:id]')
  })

  it('stores the crash-report choice for this device', () => {
    render(<SupportPanel locale="en" />)
    fireEvent.change(screen.getByLabelText(en('support.crash.modeLabel')), {
      target: { value: 'off' },
    })
    expect(JSON.parse(window.localStorage.getItem('privacy.crash-reports.mode') ?? 'null')).toBe(
      'off',
    )
    expect(screen.getByText(en('support.crash.notSent'))).toBeTruthy()
  })

  it('has a catalog line for every checklist line the scripts ship', () => {
    for (const script of SUPPORT_SCRIPTS) {
      script.checklist.forEach((_line, index) => {
        const key = `support.checklist.${script.code}.${index}`
        expect(en(key)).not.toBe(key)
        expect(ar(key)).not.toBe(key)
      })
    }
  })

  it('reads in Arabic, right to left', () => {
    render(<SupportPanel locale="ar" />)
    expect(screen.getByTestId('support-surface').getAttribute('dir')).toBe('rtl')
    expect(screen.getByRole('heading', { name: ar('support.title') })).toBeTruthy()
    expect(ar('support.title')).not.toBe('support.title')
  })

  it('names the copy as the thing that failed, not the check', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: () => Promise.reject(new Error('denied')) },
    })
    render(<SupportPanel locale="en" />)
    fireEvent.click(screen.getByRole('button', { name: en('support.selfCheck.run') }))
    fireEvent.click(await screen.findByRole('button', { name: en('support.selfCheck.copy') }))
    await act(async () => {
      await Promise.resolve()
    })

    const body = document.body.textContent ?? ''
    expect(body).toContain(en('support.error.copy'))
    // The check itself ran: a failed copy must not borrow the sentence for a check that could not run.
    expect(body).not.toContain(en('support.error.load'))
  })
})
