/**
 * What the shared-link page says after the enrol resolves, per state (#5163 follow-up).
 *
 * The route now writes the row and answers with the state it wrote: 'active' for an open course,
 * 'requested' for one that enrols by approval. The screen has to read those as two different things,
 * and it has to read the two refusals that mean "you are already in that state" as that state rather
 * than as a failure - the preview was read before the row existed, so a second tab or a revisited
 * link reaches them, and the failure line says nothing was changed, which is false.
 *
 * Every case below mounts the page and presses the button a person presses.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'

const transport = vi.hoisted(() => ({ apiGet: vi.fn(), apiSend: vi.fn() }))

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams('token=share-token'),
}))
vi.mock('@/lib/transport', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/transport')>()
  return {
    ...actual,
    apiGet: (path: string) => transport.apiGet(path),
    apiSend: (path: string, method: string, body?: unknown) =>
      transport.apiSend(path, method, body),
  }
})
vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({ t: (key: string) => key, locale: 'en', dir: 'ltr' }),
}))

import SharedCoursePage from '../../app/courses/shared/detail/page'
import { HubApiError } from '@/lib/transport'

const preview = {
  title: 'Fractions, slowly',
  subtitle: null,
  description: null,
  level: null,
  language: null,
  estHours: null,
  units: [{ title: 'Halves', lessonCount: 3 }],
}

const mount = async () => {
  render(<SharedCoursePage />)
  return screen.findByText('l9.shared.enrol')
}

const pressEnrol = async () => {
  await act(async () => {
    screen.getByText('l9.shared.enrol').click()
  })
  await act(async () => {
    await Promise.resolve()
  })
}

beforeEach(() => {
  transport.apiGet.mockResolvedValue({
    preview,
    access: { canReadPreview: true, canEnrol: true, needsInvite: false, needsAccount: false },
  })
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('after the enrol resolves', () => {
  it('says the person is in when the row is active', async () => {
    transport.apiSend.mockResolvedValue({ enrolled: true, state: 'active', courseId: 1 })
    await mount()
    await pressEnrol()
    expect(screen.getByText('l9.shared.enrolled')).toBeTruthy()
    expect(screen.queryByText('l9.shared.enrolFailed')).toBeNull()
  })

  it('says the request is waiting, and stops offering the button, when the row is requested', async () => {
    transport.apiSend.mockResolvedValue({ enrolled: false, state: 'requested', courseId: 1 })
    await mount()
    await pressEnrol()
    expect(screen.getByText('l9.shared.requested')).toBeTruthy()
    expect(screen.queryByText('l9.shared.enrol')).toBeNull()
    expect(screen.queryByText('l9.shared.enrolFailed')).toBeNull()
  })

  it('reads already_enrolled as enrolled, not as a failure', async () => {
    transport.apiSend.mockRejectedValue(
      new HubApiError(409, 'That enrolment did not go through', undefined, 'already_enrolled'),
    )
    await mount()
    await pressEnrol()
    expect(screen.getByText('l9.shared.enrolled')).toBeTruthy()
    expect(screen.queryByText('l9.shared.enrolFailed')).toBeNull()
  })

  it('reads already_requested as waiting, not as a failure', async () => {
    transport.apiSend.mockRejectedValue(
      new HubApiError(409, 'That enrolment did not go through', undefined, 'already_requested'),
    )
    await mount()
    await pressEnrol()
    expect(screen.getByText('l9.shared.requested')).toBeTruthy()
    expect(screen.queryByText('l9.shared.enrolFailed')).toBeNull()
  })

  it('still shows the failure line for a refusal that changed nothing', async () => {
    transport.apiSend.mockRejectedValue(
      new HubApiError(403, 'That enrolment did not go through', undefined, 'invite_required'),
    )
    await mount()
    await pressEnrol()
    expect(screen.getByText('l9.shared.enrolFailed')).toBeTruthy()
    expect(screen.queryByText('l9.shared.enrolled')).toBeNull()
    expect(screen.queryByText('l9.shared.requested')).toBeNull()
  })
})
