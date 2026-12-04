/**
 * The way into the placement check from a course page (LMS-081): one quiet link when the course has
 * a check, nothing at all when it has none or the read fails, and the course page mounts it.
 */
import React from 'react'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'

const apiGet = vi.fn()
// A failing read is rejected outside the spy, whose own result tracking leaves a native rejection unhandled.
let failRead = false
vi.mock('../../src/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/lib/transport')>()
  return {
    ...actual,
    apiGet: (...args: unknown[]) => (failRead ? Promise.reject(new Error('404')) : apiGet(...args)),
  }
})

vi.mock('../../src/lib/use-app-translator', () => ({
  useAppTranslator: () => ({
    t: (key: string, params?: Record<string, string | number>) =>
      params ? `${key}:${JSON.stringify(params)}` : key,
  }),
}))

import { PlacementLink } from '../../src/components/PlacementLink'

beforeEach(() => {
  apiGet.mockReset()
  failRead = false
})
afterEach(cleanup)

describe('PlacementLink', () => {
  it('links to the check for this course when the course has one', async () => {
    apiGet.mockResolvedValue({ latest: null })
    render(<PlacementLink courseId={7} locale="en" />)
    const link = await screen.findByTestId('placement-link')
    expect(link.getAttribute('href')).toBe('/courses/placement?id=7')
    expect(apiGet).toHaveBeenCalledWith('/api/onboarding/placement', { courseId: 7 })
  })

  it('says where the learner was placed once they took it', async () => {
    apiGet.mockResolvedValue({ latest: { placedUnit: { title: 'Loops' } } })
    render(<PlacementLink courseId={7} locale="en" />)
    const link = await screen.findByTestId('placement-link')
    expect(link.textContent).toBe('placementCheck.link.done:{"unit":"Loops"}')
    expect(link.getAttribute('href')).toBe('/courses/placement?id=7')
  })

  it('shows nothing when the read fails', async () => {
    failRead = true
    render(<PlacementLink courseId={7} locale="en" />)
    await new Promise((r) => setTimeout(r, 30))
    expect(screen.queryByTestId('placement-link')).toBeNull()
  })

  it('is mounted on the course page with the course id and the page locale', () => {
    const page = readFileSync(join(__dirname, '../../app/courses/course/page.tsx'), 'utf8')
    expect(page).toContain("import { PlacementLink } from '@/components/PlacementLink'")
    expect(page).toContain('<PlacementLink courseId={course.id} locale={locale} />')
  })
})
