/**
 * `/course-authoring/report`: what the learner is told before and after they report a wrong answer.
 *
 * A sent report cannot be withdrawn - the route has send, accept, decline and seen, and no withdraw -
 * and the panel did not say so. Mounted on an item view the id is known, so the learner should see
 * which item they are reporting rather than an editable id field.
 */
import { render, screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'

const apiGet = vi.fn()
const apiSend = vi.fn()

vi.mock('@/lib/transport', () => ({
  apiGet: (...args: unknown[]) => apiGet(...args),
  apiSend: (...args: unknown[]) => apiSend(...args),
}))

import { ReportWrongAnswer } from '@/components/course-authoring/ReportWrongAnswer'

beforeEach(() => {
  apiGet.mockReset()
  apiSend.mockReset()
  apiGet.mockResolvedValue({ outcomes: [] })
  window.localStorage.clear()
  window.localStorage.setItem('pages-active-workspace', '2b3c4d5e6f708192a3b4c5d6e7f8091a')
})

it('says a report cannot be withdrawn once sent', async () => {
  render(<ReportWrongAnswer />)

  expect(screen.getByTestId('report-final').textContent).toBe(
    'A report cannot be withdrawn once it is sent.',
  )
  await waitFor(() => expect(apiGet).toHaveBeenCalled())
})

it('says it in Arabic too', async () => {
  // The settings registry stores JSON, not a raw string.
  window.localStorage.setItem('language.locale', JSON.stringify('ar'))
  render(<ReportWrongAnswer />)

  await waitFor(() =>
    expect(screen.getByTestId('report-final').textContent).toBe('لا يمكن سحب البلاغ بعد إرساله.'),
  )
})

it('names the item instead of showing an id field when the item is known', async () => {
  render(<ReportWrongAnswer itemId="bank-item-9" />)

  expect(screen.getByTestId('report-item').textContent).toBe('Item: bank-item-9')
  expect(screen.queryByLabelText('Item id')).toBeNull()
  // The answer field is still there: the learner still has to say what they think is right.
  expect(screen.getByLabelText('The answer you think is right')).toBeTruthy()
})

it('keeps the id field on the standalone route, where nothing knows the item', async () => {
  render(<ReportWrongAnswer />)

  expect(screen.getByLabelText('Item id')).toBeTruthy()
  expect(screen.queryByTestId('report-item')).toBeNull()
})
