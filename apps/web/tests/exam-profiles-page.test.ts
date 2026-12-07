/**
 * /exam-profiles page (spec 24/01 ARE-001, ARE-009): the page that calls the
 * profile API. SSR renderToString with a pending list query, the same pattern
 * as debate-page.test.ts; the export and import wiring is asserted by the
 * route suite (exam-profile-portability.test.ts).
 */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ExamProfilesPage from '../app/exam-profiles/page'

function render(): string {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return renderToString(
    React.createElement(QueryClientProvider, { client: qc }, React.createElement(ExamProfilesPage)),
  )
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('/exam-profiles page', () => {
  it('renders its three panels while the list query is pending', () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise<Response>(() => {})),
    )
    const html = render()
    expect(html).toContain('s4.page.exam-profiles.title')
    expect(html).toContain('s4.el.examProfiles.yourProfiles')
    expect(html).toContain('s4.el.examProfiles.bundledTitle')
    expect(html).toContain('s4.el.examProfiles.importTitle')
  })

  it('offers a file input for the import, with an accessible label', () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise<Response>(() => {})),
    )
    const html = render()
    expect(html).toContain('type="file"')
    expect(html).toContain('s4.el.examProfiles.importAria')
    expect(html).toContain('accept=".json,application/json"')
  })

  it('does not call the API during the server render', () => {
    const fetchSpy = vi.fn(() => new Promise<Response>(() => {}))
    vi.stubGlobal('fetch', fetchSpy)
    render()
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('shows a skeleton, not an empty-state claim, while the list is still loading', () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise<Response>(() => {})),
    )
    const html = render()
    expect(html).toContain('animate-pulse')
    expect(html).not.toContain('No profiles yet')
  })
})
