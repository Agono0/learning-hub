/**
 * Deleting a form must clear every table that references `forms.id`, in one transaction.
 *
 * `deleteForm` cleared five of the nine children. A form with an abuse counter, an upload, an open
 * attempt or an embed setting therefore threw `FOREIGN KEY constraint failed` on the parent delete -
 * after its fields, versions, tokens and drafts had already been deleted, because there was no
 * transaction either. The form survived, stripped, with no way back.
 *
 * Submissions are the exception and stay: `form_submissions` carries no foreign key on purpose
 * (FFM-001 rule 7 - a submission outlives its form).
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
  addFormField,
  countAbuseEvent,
  createForm,
  deleteForm,
  formAbuseEvents,
  formAttempts,
  formDrafts,
  formEmbeds,
  formFields,
  formSubmissionKeys,
  formSubmissionTokens,
  formUploads,
  formVersions,
  forms,
  getForm,
  listAbuseCounts,
  listFormFields,
  upsertFormEmbed,
  type LearningHubDB,
} from '../src/index'
import { initDb } from '../src/client'

let db: LearningHubDB

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-forms-del-')), 'forms.db') })
})

beforeEach(() => {
  db.delete(formEmbeds).run()
  db.delete(formAttempts).run()
  db.delete(formUploads).run()
  db.delete(formAbuseEvents).run()
  db.delete(formDrafts).run()
  db.delete(formSubmissionKeys).run()
  db.delete(formSubmissionTokens).run()
  db.delete(formVersions).run()
  db.delete(formFields).run()
  db.delete(forms).run()
})

const settings = { identity: 'anonymous', consentText: 'We store your answers.' }

function makeForm() {
  const form = createForm(
    { databaseId: 'db1', workspaceId: 'ws1', ownerId: 'u1', title: 'Quiz', settings },
    db,
  )
  addFormField(
    form.id,
    {
      propertyId: 'p1',
      propertyType: 'text',
      label: 'Name',
      help: '',
      required: true,
      readOnly: false,
      position: 0,
      sectionId: null,
      defaultValue: null,
      rules: {},
    },
    db,
  )
  return form
}

describe('deleteForm with children that are not submissions', () => {
  it('deletes a form that has an abuse counter', () => {
    const form = makeForm()
    countAbuseEvent(form.id, 'rate_limited', '2026-12-07', db)
    expect(() => deleteForm(form.id, db)).not.toThrow()
    expect(getForm(form.id, db)).toBeNull()
    expect(listAbuseCounts(form.id, db)).toEqual([])
  })

  it('deletes a form that has an embed setting', () => {
    const form = makeForm()
    upsertFormEmbed(
      form.id,
      { mode: 'restricted', allowedOrigins: [], singleQuestionFullLink: true },
      db,
    )
    expect(() => deleteForm(form.id, db)).not.toThrow()
    expect(getForm(form.id, db)).toBeNull()
  })

  it('takes the fields with it, so nothing is left half deleted', () => {
    const form = makeForm()
    countAbuseEvent(form.id, 'rate_limited', '2026-12-07', db)
    deleteForm(form.id, db)
    expect(listFormFields(form.id, db)).toEqual([])
    expect(getForm(form.id, db)).toBeNull()
  })
})
