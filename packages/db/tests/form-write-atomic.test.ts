/**
 * The form write path is one unit, and the two indexes that carry its rules are
 * enforced by the storage layer.
 *
 *  - FRS-004: a second row for the same `(form_id, key_hash)` is refused by the
 *    index, not by the read-then-write in `recordSubmission`, so two concurrent
 *    submits cannot both pass the check
 *  - ORP-001: the same for `(form_id, identity_key)`
 *  - FRS-004/FRS-009: a throw after the submission row is inserted leaves no
 *    submission behind, so the retry returns the original instead of writing a
 *    second one
 *
 * The last test is the one that fails on the pre-transaction code: the row was
 * committed by the time the key insert threw.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
  addFormField,
  countSubmissions,
  createForm,
  formDrafts,
  formFields,
  formResponseIdentities,
  formSubmissionKeys,
  formSubmissionTokens,
  formSubmissions,
  formVersions,
  forms,
  hashSecret,
  initDb,
  recordSubmission,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-form-atomic-')), 'f.db') })
})

beforeEach(() => {
  db.delete(formSubmissions).run()
  db.delete(formFields).run()
  db.delete(formVersions).run()
  db.delete(formSubmissionKeys).run()
  db.delete(formSubmissionTokens).run()
  db.delete(formDrafts).run()
  db.delete(forms).run()
  db.delete(formResponseIdentities).run()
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

function submit(formId: string, key?: string) {
  return recordSubmission(
    {
      formId,
      formVersionId: null,
      databaseId: 'db1',
      values: { p1: 'answer' },
      idempotencyKey: key,
    },
    db,
  )
}

describe('the form key indexes are enforced (FRS-004, ORP-001)', () => {
  it('a second submission key row for the same form and key hash is refused', () => {
    const form = makeForm()
    const keyHash = hashSecret(`${form.id}:k1`)
    const row = {
      formId: form.id,
      keyHash,
      rowId: 'sub_1',
      formVersionId: null,
      createdAt: new Date().toISOString(),
    }
    db.insert(formSubmissionKeys).values(row).run()
    // A plain index would take this row and leave two keys pointing at different submissions.
    expect(() =>
      db
        .insert(formSubmissionKeys)
        .values({ ...row, rowId: 'sub_2' })
        .run(),
    ).toThrow()
    expect(db.select().from(formSubmissionKeys).all()).toHaveLength(1)
  })

  it('a second response identity for the same form and identity key is refused', () => {
    const form = makeForm()
    const row = {
      formId: form.id,
      identityKey: 'sha256:abc',
      responseId: 'sub_1',
      createdAt: new Date().toISOString(),
    }
    db.insert(formResponseIdentities).values(row).run()
    expect(() =>
      db
        .insert(formResponseIdentities)
        .values({ ...row, responseId: 'sub_2' })
        .run(),
    ).toThrow()
    expect(db.select().from(formResponseIdentities).all()).toHaveLength(1)
  })

  it('the same key on two different forms is allowed', () => {
    const first = makeForm()
    const second = makeForm()
    for (const form of [first, second]) {
      db.insert(formSubmissionKeys)
        .values({
          formId: form.id,
          keyHash: hashSecret(`${form.id}:k1`),
          rowId: `sub_${form.id}`,
          formVersionId: null,
          createdAt: new Date().toISOString(),
        })
        .run()
    }
    expect(db.select().from(formSubmissionKeys).all()).toHaveLength(2)
  })
})

describe('a submission and its key are one write (FRS-004, FRS-009)', () => {
  it('a throw after the submission insert rolls the submission back', () => {
    const form = makeForm()
    // The key insert is the write that follows the submission insert, so a trigger on that table
    // makes the transaction fail exactly where a crash between the two writes would.
    db.$client.exec(
      "CREATE TRIGGER fail_key_insert BEFORE INSERT ON form_submission_keys BEGIN SELECT RAISE(ABORT, 'forced'); END;",
    )
    try {
      expect(() => submit(form.id, 'k1')).toThrow()
    } finally {
      db.$client.exec('DROP TRIGGER fail_key_insert;')
    }
    // On the pre-transaction code this is 1: the submission row survived with no key, so the
    // retry that the key exists to absorb would write a second one.
    expect(countSubmissions(form.id)).toBe(0)
    expect(db.select().from(formSubmissionKeys).all()).toHaveLength(0)

    // With the trigger gone the same call succeeds once and only once.
    const created = submit(form.id, 'k1')
    expect(created.kind).toBe('created')
    expect(submit(form.id, 'k1').kind).toBe('duplicate')
    expect(countSubmissions(form.id)).toBe(1)
  })

  it('a throw on the token insert rolls back the submission and its key', () => {
    const form = makeForm()
    db.$client.exec(
      "CREATE TRIGGER fail_token_insert BEFORE INSERT ON form_submission_tokens BEGIN SELECT RAISE(ABORT, 'forced'); END;",
    )
    try {
      expect(() => submit(form.id, 'k1')).toThrow()
    } finally {
      db.$client.exec('DROP TRIGGER fail_token_insert;')
    }
    expect(countSubmissions(form.id)).toBe(0)
    expect(db.select().from(formSubmissionKeys).all()).toHaveLength(0)
  })
})
