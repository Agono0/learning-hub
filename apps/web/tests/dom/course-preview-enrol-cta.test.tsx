/**
 * The preview's only action has to land somewhere (#2558).
 *
 * The enrol CTA pointed at `/login?next=...`, and `/login` is not a route in this app: there is no
 * `app/login/page.tsx`, `legacyRouteRedirects` in `next.config.ts` has no rule for it, and that line
 * was the only `/login` anywhere in the tree. Sign-in lives at `/pair` - `FirstRunGate.tsx:132`
 * assigns it when the transport raises the auth-required event, and `ShareReader.tsx:54` links to it
 * for the comment affordance - so the CTA's only outcome was a 404.
 *
 * `/pair` reads no query parameters and assigns `/` after a successful pair, so the `?next=` the CTA
 * carried was inert; this commit drops it rather than forwarding a value nothing consumes. On main
 * this test fails for the right reason: the href is `/login?next=%2Fcourses%2Fpreview%3Fslug%3D...`.
 */
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams('slug=algebra'),
  usePathname: () => '/courses/preview',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn(), back: vi.fn() }),
}))
vi.mock('next/link', () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))
vi.mock('@/lib/transport', () => ({
  apiGet: vi.fn(async () => ({
    preview: {
      title: 'Algebra',
      subtitle: null,
      level: 'beginner',
      language: 'en',
      estHours: 4,
      description: null,
      units: [
        {
          title: 'Unit one',
          lessonCount: 1,
          lessons: [{ title: 'Lesson one', isPreview: false, body: null }],
        },
      ],
      completionRuleStated: false,
      completionRule: null,
      certificateIssued: false,
      certificateRule: null,
      updatedAt: '2026-12-01T00:00:00.000Z',
    },
  })),
}))
vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({ locale: 'en', dir: 'ltr', t: (key: string) => key }),
}))
vi.mock('../../app/courses/courses-lane-catalogs', () => ({}))

import CoursePreviewPage from '../../app/courses/preview/page'

afterEach(cleanup)

describe('/courses/preview enrol CTA', () => {
  it('sends a reader who wants to enrol to the sign-in route, not a 404', async () => {
    render(<CoursePreviewPage />)

    const button = await screen.findByTestId('preview-enrol')
    const link = button.closest('a')

    expect(link).not.toBeNull()
    expect(link?.getAttribute('href')).toBe('/pair')
    expect(link?.getAttribute('href')).not.toContain('/login')
  })
})
