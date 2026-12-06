/**
 * @file habit-delete-copy.ts
 * @description What deleting a habit says, matching what the server does: a habit with no logs is
 * erased, a habit with logs is archived and its history is kept (`deleteHabit` in the habits repo).
 */
export const HABIT_DELETE_BODY =
  'The habit leaves your list. If it has check-ins, the habit is archived and its 90-day log is kept; a habit with no history is deleted for good.'

export function habitDeleteResult(res: { archived?: boolean } | null | undefined): string {
  return res?.archived
    ? 'Habit archived. Its check-in history is kept.'
    : 'Habit deleted. It had no history to keep.'
}
