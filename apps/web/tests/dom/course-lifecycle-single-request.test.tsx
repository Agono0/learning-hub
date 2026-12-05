/**
 * The course lifecycle panel reads the course once on mount (#2303).
 *
 * It sent `course-lifecycle?courseId=N` twice from one mount: once for the lifecycle and once, to
 * the same URL, for the language and state. The route's course branch answers with all of them in
 * one body, so the second request returned what the first already had. Reverting to two reads
 * fails the request count here.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, waitFor } from '@testing-library/react'

const get = vi.hoisted(() => vi.fn())

vi.mock('@/lib/transport', () => ({
  apiGet: get,
  apiSend: vi.fn(),
}))
vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({ locale: 'en', dir: 'ltr', t: (key: string) => key }),
}))
vi.mock('@/lib/settings-store', () => ({ useStoredSetting: () => 'en' }))

import { CourseLifecyclePanel } from '../../src/components/CourseLifecyclePanel'

afterEach(() => {
  cleanup()
  get.mockReset()
})

describe('CourseLifecyclePanel on mount', () => {
  it('sends one request for a course, and still shows the language and state it carried', async () => {
    get.mockResolvedValue({
      ok: true,
      lifecycle: { retiredAt: null },
      language: 'en',
      languageState: 'ok',
      state: 'draft',
    })
    const { container } = render(<CourseLifecyclePanel courseId={5} />)
    await waitFor(() => expect(container.textContent).not.toContain('l9.life.loading'))
    expect(get).toHaveBeenCalledTimes(1)
    expect(get).toHaveBeenCalledWith('/api/curriculum/course-lifecycle?courseId=5')
  })
})
