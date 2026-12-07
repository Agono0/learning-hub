/**
 * The two authoring screens (spec 20.22 LMS-216..220, 20.26 LMS-241..245): the author's changelog,
 * release note and feedback inbox read from the route, and the learner's report on a wrong marked
 * answer, including an outcome that is told once.
 */
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'

const apiGet = vi.fn()
const apiSend = vi.fn()

vi.mock('@/lib/transport', () => ({
  apiGet: (...args: unknown[]) => apiGet(...args),
  apiSend: (...args: unknown[]) => apiSend(...args),
}))

import { ChangelogFeedbackStudio } from '@/components/course-authoring/ChangelogFeedbackStudio'
import { ReportWrongAnswer } from '@/components/course-authoring/ReportWrongAnswer'

const author = {
  courseId: 'course-1',
  edition: '2026-autumn',
  changes: [{ kind: 'added', entity: 'lesson', key: 'lesson-3', label: 'Reading a balance sheet' }],
  lines: ['Added lesson "Reading a balance sheet"'],
  counts: '1 added, 0 removed, 0 changed, 0 moved, 0 reordered',
  document:
    '# What changed\n\n1 added, 0 removed, 0 changed, 0 moved, 0 reordered\n\n- Added lesson "Reading a balance sheet"\n',
  releaseNote: { body: 'Three new lessons on ratios', history: [] },
  inbox: [
    {
      unitId: 'unit-7',
      notes: [
        {
          id: 'note-1',
          unitId: 'unit-7',
          kind: 'unclear',
          body: 'The worked example stops early',
          state: 'pending',
        },
      ],
    },
  ],
  issues: [
    {
      unitId: 'unit-7',
      kind: 'unclear',
      edition: '2026-autumn',
      noteIds: ['note-1'],
      state: 'closed',
      reason: 'Fixed',
    },
  ],
  replies: [],
  noteCounts: { pending: 1 },
  locale: 'en',
}

beforeEach(() => {
  apiGet.mockReset()
  apiSend.mockReset()
  window.localStorage.setItem('pages-active-workspace', '2b3c4d5e6f708192a3b4c5d6e7f8091a')
})

it('reads the changelog, the note and the inbox from the route', async () => {
  apiGet.mockResolvedValue(author)
  const user = userEvent.setup()
  render(<ChangelogFeedbackStudio />)

  await user.type(screen.getByLabelText('Course id'), 'course-1')
  await user.type(screen.getByLabelText('Edition'), '2026-autumn')
  await user.click(screen.getByRole('button', { name: 'Read' }))

  await waitFor(() =>
    expect(screen.getByText('1 added, 0 removed, 0 changed, 0 moved, 0 reordered')).toBeTruthy(),
  )
  expect(screen.getByText('Added lesson "Reading a balance sheet"')).toBeTruthy()
  // The document panel renders the whole markdown, so the heading is the proof it was built.
  expect(screen.getByText(/# What changed/)).toBeTruthy()

  await user.click(screen.getByRole('tab', { name: /Feedback/ }))
  await waitFor(() => expect(screen.getByText('The worked example stops early')).toBeTruthy())
  expect(screen.getAllByText('unit-7').length).toBeGreaterThanOrEqual(1)

  await user.click(screen.getByRole('button', { name: 'Mark read' }))
  await waitFor(() => expect(apiSend).toHaveBeenCalled())
  expect(apiSend.mock.calls[0][0]).toBe(
    '/api/course-authoring?workspaceId=2b3c4d5e6f708192a3b4c5d6e7f8091a',
  )
  expect(apiSend.mock.calls[0][2]).toMatchObject({ action: 'feedback.read', id: 'note-1' })
})

it('says the changelog is empty rather than showing a blank panel', async () => {
  apiGet.mockResolvedValue({
    ...author,
    changes: [],
    lines: [],
    counts: '0 added, 0 removed, 0 changed, 0 moved, 0 reordered',
    document: '# What changed\n\nNothing has changed in this edition.\n',
    inbox: [],
    issues: [],
    releaseNote: null,
  })
  const user = userEvent.setup()
  render(<ChangelogFeedbackStudio />)

  await user.type(screen.getByLabelText('Course id'), 'course-1')
  await user.type(screen.getByLabelText('Edition'), '2026-autumn')
  await user.click(screen.getByRole('button', { name: 'Read' }))

  await waitFor(() =>
    expect(screen.getByText('Nothing has changed in this edition yet.')).toBeTruthy(),
  )
})

it('sends the report and tells the learner the outcome once', async () => {
  apiGet.mockResolvedValue({
    outcomes: [
      {
        report: { id: 'report-1', itemId: 'bank-item-9', state: 'accepted' },
        message: 'Thank you. We checked this item and corrected its marked answer.',
      },
    ],
  })
  const user = userEvent.setup()
  render(<ReportWrongAnswer />)

  await waitFor(() =>
    expect(
      screen.getByText('Thank you. We checked this item and corrected its marked answer.'),
    ).toBeTruthy(),
  )
  await waitFor(() => expect(apiSend).toHaveBeenCalled())
  expect(apiSend.mock.calls[0][2]).toMatchObject({ action: 'itemReport.seen', id: 'report-1' })

  await user.type(screen.getByLabelText('Item id'), 'bank-item-9')
  await user.type(screen.getByLabelText('The answer you think is right'), 'C')
  await user.click(screen.getByRole('button', { name: 'Send the report' }))

  await waitFor(() =>
    expect(screen.getByText('Report sent. You will hear the outcome here once.')).toBeTruthy(),
  )
  const report = apiSend.mock.calls.find(
    (call) => (call[2] as { action: string }).action === 'itemReport.send',
  )
  expect(report?.[2]).toMatchObject({
    action: 'itemReport.send',
    itemId: 'bank-item-9',
    answer: 'C',
  })
})
