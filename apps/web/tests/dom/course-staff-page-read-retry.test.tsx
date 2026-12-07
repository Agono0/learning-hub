/**
 * The staff frame's course list, when it cannot be read (#l9.staff.error).
 *
 * The page drew `<p role="alert">` with "could not load" and no way to ask again: on the desk
 * picker - the page a teacher lands on before any course is chosen - that left them with an empty
 * panel and a reload. It draws the shared notice now, naming the course staff, with the retry for
 * that one read.
 *
 * The read goes through `curriculumApi.courses()`, not `apiGet`, so the harness stubs that module
 * in its real shape and counts its calls. This mounts the real page; no browser and no Arabic
 * render were run.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { en as failureWhatEn } from '@learning-hub/core/i18n/catalogs/lanes/failure-what'
import { expectArabicFailure } from '../support/arabic-failure'
import { primeLocale } from '../support/render-in-locale'

const h = vi.hoisted(() => ({ courses: vi.fn() }))

vi.mock('@/lib/curriculum-api', async (orig) => {
  const real = (await orig()) as Record<string, unknown>
  return { ...real, curriculumApi: { ...(real.curriculumApi as object), courses: h.courses } }
})

// No `?courseId=`, which is the desk picker: the only place this page draws the list's failure.
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams('') }))

import { CourseStaffPage } from '@/components/CourseStaffPage'

function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <CourseStaffPage
        desk="assignments"
        title="Staff"
        intro="Pick a course"
        children={() => null}
      />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  h.courses.mockReset()
})

afterEach(() => {
  cleanup()
})

describe('the staff frame course list', () => {
  it('says the failed course list in Arabic, on the rendered text', async () => {
    window.localStorage.setItem('language.locale', JSON.stringify('ar'))
    try {
      h.courses.mockRejectedValue(new Error('offline'))
      mount()
      const notice = await screen.findByTestId('localized-load-failure')
      expectArabicFailure(notice, 'course list read')
    } finally {
      window.localStorage.removeItem('language.locale')
      primeLocale('en')
    }
  })

  it('names the course staff and retries that read', async () => {
    h.courses.mockRejectedValue(new Error('offline'))
    mount()
    const notice = await screen.findByTestId('localized-load-failure')
    expect(notice.textContent).toContain(failureWhatEn['failure.what.courseStaff']!)
    expect(h.courses).toHaveBeenCalledTimes(1)
    fireEvent.click(within(notice).getByRole('button'))
    await waitFor(() => expect(h.courses).toHaveBeenCalledTimes(2))
  })

  it('keeps the empty sentence for a read that answered with no courses', async () => {
    h.courses.mockResolvedValue([])
    mount()
    expect(await screen.findByText(/no courses|No courses/i)).toBeTruthy()
    expect(screen.queryByTestId('localized-load-failure')).toBeNull()
  })
})
