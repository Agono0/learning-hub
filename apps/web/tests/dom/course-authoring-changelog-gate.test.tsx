/**
 * The changelog studio's gate and its release note (spec 20.22 LMS-216..220, 20.26 LMS-241..245).
 *
 * Three things the page audit of `/course-authoring/changelog` found: the Read button can be
 * disabled with nothing on screen saying what the two fields are for, the release note that reaches
 * learners is written on the first click, and the feedback inbox gives no sign that it holds work.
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

const author = {
  courseId: 'course-1',
  edition: '2026-autumn',
  changes: [{ kind: 'added', entity: 'lesson', key: 'lesson-3', label: 'Reading a balance sheet' }],
  lines: ['Added lesson "Reading a balance sheet"'],
  counts: '1 added, 0 removed, 0 changed, 0 moved, 0 reordered',
  document: '# What changed\n\n- Added lesson "Reading a balance sheet"\n',
  releaseNote: null,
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
  issues: [],
  replies: [],
  noteCounts: { pending: 1 },
}

beforeEach(() => {
  apiGet.mockReset()
  apiSend.mockReset()
  window.localStorage.clear()
  window.localStorage.setItem('pages-active-workspace', '2b3c4d5e6f708192a3b4c5d6e7f8091a')
})

it('says what the gate needs instead of showing a dead button', () => {
  render(<ChangelogFeedbackStudio />)

  expect(
    screen.getByText(
      'Both are required before anything can be read. Enter the course id and the edition.',
    ),
  ).toBeTruthy()
  const read = screen.getByRole('button', { name: 'Read' }) as HTMLButtonElement
  expect(read.disabled).toBe(true)
  // Nothing is read until both values are there, so the route is never called with blanks.
  expect(apiGet).not.toHaveBeenCalled()
})

it('restores the last edition the author read and reads it on arrival', async () => {
  window.localStorage.setItem('course-authoring-course', 'course-1')
  window.localStorage.setItem('course-authoring-edition', '2026-autumn')
  apiGet.mockResolvedValue(author)

  render(<ChangelogFeedbackStudio />)

  await waitFor(() => expect(apiGet).toHaveBeenCalled())
  expect(apiGet.mock.calls[0][0]).toBe('/api/course-authoring')
  expect(apiGet.mock.calls[0][1]).toMatchObject({
    workspaceId: '2b3c4d5e6f708192a3b4c5d6e7f8091a',
    courseId: 'course-1',
    edition: '2026-autumn',
    view: 'author',
  })
  // The page says which edition it is showing, so the author knows what they are editing.
  await waitFor(() => expect(screen.getByText(/Reading:/)).toBeTruthy())
})

it('publishes the release note only after a second, explicit click', async () => {
  apiGet.mockResolvedValue(author)
  apiSend.mockResolvedValue({ ok: true })
  const user = userEvent.setup()
  render(<ChangelogFeedbackStudio />)

  await user.type(screen.getByLabelText('Course id'), 'course-1')
  await user.type(screen.getByLabelText('Edition'), '2026-autumn')
  await user.click(screen.getByRole('button', { name: 'Read' }))
  await waitFor(() => expect(apiGet).toHaveBeenCalled())

  await user.click(screen.getByRole('tab', { name: /Release note/ }))
  await user.type(screen.getByLabelText('Release note'), 'Three new lessons on ratios')
  await user.click(screen.getByRole('button', { name: 'Save the note' }))

  // First click asks; it does not write.
  expect(apiSend).not.toHaveBeenCalled()
  expect(screen.getByText('Learners see this note as soon as it is saved. Save it?')).toBeTruthy()
  expect(screen.getByText('Three new lessons on ratios')).toBeTruthy()

  await user.click(screen.getByRole('button', { name: 'Save it' }))

  await waitFor(() => expect(apiSend).toHaveBeenCalled())
  const sent = apiSend.mock.calls.find(
    (call) => (call[2] as { action: string }).action === 'releaseNote.save',
  )
  expect(sent?.[0]).toBe('/api/course-authoring?workspaceId=2b3c4d5e6f708192a3b4c5d6e7f8091a')
  expect(sent?.[2]).toMatchObject({
    action: 'releaseNote.save',
    courseId: 'course-1',
    edition: '2026-autumn',
    body: 'Three new lessons on ratios',
  })
})

it('backs out of the confirm without writing anything', async () => {
  apiGet.mockResolvedValue(author)
  const user = userEvent.setup()
  render(<ChangelogFeedbackStudio />)

  await user.type(screen.getByLabelText('Course id'), 'course-1')
  await user.type(screen.getByLabelText('Edition'), '2026-autumn')
  await user.click(screen.getByRole('button', { name: 'Read' }))
  await waitFor(() => expect(apiGet).toHaveBeenCalled())

  await user.click(screen.getByRole('tab', { name: /Release note/ }))
  await user.type(screen.getByLabelText('Release note'), 'Half a thought')
  await user.click(screen.getByRole('button', { name: 'Save the note' }))
  await user.click(screen.getByRole('button', { name: 'Not yet' }))

  expect(apiSend).not.toHaveBeenCalled()
  expect(screen.queryByText('Learners see this note as soon as it is saved. Save it?')).toBeNull()
})

it('shows how much feedback is waiting on the tab', async () => {
  apiGet.mockResolvedValue(author)
  const user = userEvent.setup()
  render(<ChangelogFeedbackStudio />)

  await user.type(screen.getByLabelText('Course id'), 'course-1')
  await user.type(screen.getByLabelText('Edition'), '2026-autumn')
  await user.click(screen.getByRole('button', { name: 'Read' }))

  await waitFor(() => expect(screen.getByRole('tab', { name: 'Feedback (1)' })).toBeTruthy())
})

it('counts what is waiting, not what the author already read', async () => {
  apiGet.mockResolvedValue({
    ...author,
    inbox: [
      {
        unitId: 'unit-7',
        notes: [
          ...author.inbox[0]!.notes,
          { id: 'note-2', unitId: 'unit-7', kind: 'wrong', body: 'Read already', state: 'read' },
        ],
      },
    ],
  })
  const user = userEvent.setup()
  render(<ChangelogFeedbackStudio />)

  await user.type(screen.getByLabelText('Course id'), 'course-1')
  await user.type(screen.getByLabelText('Edition'), '2026-autumn')
  await user.click(screen.getByRole('button', { name: 'Read' }))

  // Two notes, one of them read: the tab says one is waiting.
  await waitFor(() => expect(screen.getByRole('tab', { name: 'Feedback (1)' })).toBeTruthy())
})
