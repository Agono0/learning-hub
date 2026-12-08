/**
 * The delete confirm's sentences live in the `habits-delete` lane now, so the product rule is checked
 * where the words are. The rule: the server archives a habit that has check-ins and keeps its log, so
 * no sentence may promise that the history is gone.
 */
import { expect, it } from 'vitest'
import { en as habitsDeleteEn } from '@learning-hub/core/i18n/catalogs/lanes/habits-delete'

it('the dialog no longer promises permanent removal of the log', () => {
  const body = habitsDeleteEn['habits.delete.body']
  expect(body).not.toMatch(/permanently removed|cannot be undone/)
  expect(body).toMatch(/archived/)
})

it('both results name what the server did', () => {
  expect(habitsDeleteEn['habits.delete.archived']).toMatch(/archived/)
  expect(habitsDeleteEn['habits.delete.deleted']).toMatch(/deleted/)
})
