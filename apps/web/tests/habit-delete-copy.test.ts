import { expect, it } from 'vitest'
import { HABIT_DELETE_BODY, habitDeleteResult } from '../src/lib/habit-delete-copy'

it('the dialog no longer promises permanent removal of the log', () => {
  expect(HABIT_DELETE_BODY).not.toMatch(/permanently removed|cannot be undone/)
  expect(HABIT_DELETE_BODY).toContain('archived')
})

it('the result says archived when the server archived', () => {
  expect(habitDeleteResult({ archived: true })).toMatch(/archived/)
  expect(habitDeleteResult({ archived: false })).toMatch(/deleted/)
})
