/**
 * The teaching panel paints the prose it is sent (#5808).
 *
 * Three things reached the screen and were dropped there: a profile's `mechanisms` and `notYet`,
 * and the `why` lines `describeResolution` computes. This mounts the panel against a fixture and
 * reads what it painted, so the failure it could introduce is the one caught: a paragraph that
 * renders as its catalog key (`tch.profile.<id>.mechanism.1`) instead of words, or a heading whose
 * key was never registered and so shows raw.
 *
 * The translator here resolves from the lane's own English catalog and hands the key back when it
 * has nothing, which is exactly what the real translator does and what `teachingCopy` keys its
 * fallback on: the registry's English must win over a missing key.
 */
import React from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { en } from '../../../packages/core/src/i18n/catalogs/lanes/tch-teaching'

const stub = vi.hoisted(() => ({ get: vi.fn(), send: vi.fn() }))

vi.mock('@/lib/transport', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/transport')>()
  return { ...original, apiGet: stub.get, apiSend: stub.send }
})

vi.mock('@/lib/use-app-translator', () => ({
  useAppTranslator: () => ({
    locale: 'en',
    dir: 'ltr',
    t: (key: string) => (en as Record<string, string>)[key] ?? key,
  }),
}))

import { CourseTeachingSystemPanel } from '@/components/CourseTeachingSystemPanel'

const MECHANISMS = ['First mechanism, with its limit.', 'Second mechanism.', 'Third mechanism.']
const NOT_YET = ['Not built: the start screen.', 'Not built: feedback at the answer.']
const WHY = ['session limit 20 — set by the learner profile (ADHD-Friendly)']

const view = {
  ok: true,
  course: { systemId: null, patch: {} },
  resolved: {
    order: { value: 'auto', layer: 'profile', detail: 'the learner profile (ADHD-Friendly)' },
    sessionLimit: { value: 20, layer: 'profile', detail: 'the learner profile (ADHD-Friendly)' },
  },
  why: WHY,
  adaptation: { teaching: { sessionLimit: 20 }, label: 'ADHD-Friendly' },
  systems: [],
  profiles: [
    {
      id: 'attention-and-initiation',
      label: 'Short session, few new cards',
      blurb: 'A session with a stated end.',
      teaching: { newItemsPerSession: 3 },
      mechanisms: MECHANISMS,
      notYet: NOT_YET,
    },
  ],
  rejected: [],
  canManage: false,
}

beforeEach(() => {
  stub.get.mockResolvedValue(view)
})

afterEach(() => {
  cleanup()
  stub.get.mockReset()
})

describe('the teaching panel', () => {
  it('paints both profile headings as catalog words, not as their keys', async () => {
    render(<CourseTeachingSystemPanel courseId={7} locale="en" />)
    await waitFor(() => expect(stub.get).toHaveBeenCalled())
    expect(await screen.findByText('What it does, and the limit of each')).toBeTruthy()
    expect(await screen.findByText('Not built yet, and what each one needs first')).toBeTruthy()
  })

  it('renders every mechanism and every not-yet paragraph', async () => {
    render(<CourseTeachingSystemPanel courseId={7} locale="en" />)
    await screen.findByText(MECHANISMS[0])
    for (const line of [...MECHANISMS, ...NOT_YET]) {
      expect(screen.getByText(line), line).toBeTruthy()
    }
    const lists = document.querySelectorAll('ul.list-disc')
    expect(lists.length).toBe(2)
    expect(lists[0].querySelectorAll('li').length).toBe(MECHANISMS.length)
    expect(lists[1].querySelectorAll('li').length).toBe(NOT_YET.length)
  })

  it('paints no catalog key at the reader', async () => {
    render(<CourseTeachingSystemPanel courseId={7} locale="en" />)
    await screen.findByText(MECHANISMS[0])
    expect(document.body.textContent ?? '').not.toContain('tch.')
  })

  it('leaves the layer word alone in the badge and lists the reasons below it', async () => {
    render(<CourseTeachingSystemPanel courseId={7} locale="en" />)
    await screen.findByText(MECHANISMS[0])
    const badges = screen.getAllByText('your profile')
    // The badge says which layer set the value; the reason is its own line, not a second half of
    // the badge. Before this change the badge read "your profile · Set by" and the reason was gone.
    for (const badge of badges) expect(badge.textContent).toBe('your profile')
    expect(screen.getByText('Set by')).toBeTruthy()
    expect(screen.getByText(WHY[0])).toBeTruthy()
  })
})
