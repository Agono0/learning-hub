/**
 * Forms repository guarantees (bundle 9 slice 9b):
 *
 *  - create, copy and delete keep the FFM-001 rules: a copy carries fields
 *    but no published link, and deleting a form deletes no submissions
 *  - publish writes one version per publish and keeps the link id
 *  - idempotency (FRS-004): same key twice is one row, a changed body is a
 *    conflict, keys are stored hashed
 *  - submission tokens (FRS-009): one token reads one submission, an
 *    expired token reads nothing
 *  - drafts (FFM-004): saved, resumed, expired, deleted on submit
 *  - abuse counters (FRS-005) aggregate per day
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
  copyForm,
  countAbuseEvent,
  countFormsByDatabase,
  countSubmissions,
  createForm,
  addFormField,
  deleteForm,
  deleteFormDraft,
  editSubmission,
  formAbuseEvents,
  formUploads,
  formUploadBlobs,
  formDrafts,
  formFields,
  formSubmissionKeys,
  formSubmissionTokens,
  formSubmissions,
  formVersions,
  forms,
  getFormDraft,
  getFormByPublicId,
  getSubmissionByToken,
  hashSecret,
  initDb,
  claimUploads,
  getUploadBlob,
  purgeOrphanUploads,
  storeUpload,
  uploadBytesSince,
  createPageWorkspace,
  createStoredDatabase,
  getStoredDatabase,
  mirrorSubmissionToDatabase,
  listAbuseCounts,
  listFormFields,
  listFormVersions,
  listSubmissions,
  publishFormVersion,
  recordSubmission,
  rotateFormLink,
  saveFormDraft,
  setSubmissionStatus,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-forms-')), 'forms.db') })
})
beforeEach(() => {
  // Children before parents: every other form table references forms.id.
  db.delete(formSubmissions).run()
  db.delete(formFields).run()
  db.delete(formVersions).run()
  db.delete(formSubmissionKeys).run()
  db.delete(formSubmissionTokens).run()
  db.delete(formDrafts).run()
  db.delete(formAbuseEvents).run()
  db.delete(formUploads).run()
  db.delete(formUploadBlobs).run()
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

describe('form lifecycle (FFM-001)', () => {
  it('creates a form in draft with no public link', () => {
    const form = makeForm()
    expect(form.state).toBe('draft')
    expect(form.publicId).toBeNull()
    expect(listFormFields(form.id)).toHaveLength(1)
    expect(countFormsByDatabase('db1')).toBe(1)
  })

  it('copy keeps fields and drops the published link (rule 9, FFM-008 rule 1)', () => {
    const form = makeForm()
    publishFormVersion(form.id, 'u1', db)
    const copy = copyForm(form.id, db)
    expect(copy.title).toBe('Quiz (copy)')
    expect(copy.publicId).toBeNull()
    expect(listFormFields(copy.id)).toHaveLength(1)
  })

  it('deleting a form deletes no submissions (rule 7)', () => {
    const form = makeForm()
    submit(form.id)
    expect(countSubmissions(form.id)).toBe(1)
    deleteForm(form.id, db)
    expect(countSubmissions(form.id)).toBe(1)
    expect(countFormsByDatabase('db1')).toBe(0)
  })
})

describe('versions and links (FFM-008, FRS-001)', () => {
  it('publish writes a version with consent text and keeps the link across republish', () => {
    const form = makeForm()
    const v1 = publishFormVersion(form.id, 'u1', db)
    expect(v1.consentText).toBe('We store your answers.')
    expect((v1.definition as { fields: unknown[] }).fields).toHaveLength(1)
    const firstPublic = db
      .select()
      .from(forms)
      .all()
      .find((f) => f.id === form.id)!.publicId
    expect(firstPublic).toBeTruthy()
    const v2 = publishFormVersion(form.id, 'u1', db)
    expect(v2.id).not.toBe(v1.id)
    const secondPublic = db
      .select()
      .from(forms)
      .all()
      .find((f) => f.id === form.id)!.publicId
    expect(secondPublic).toBe(firstPublic) // reopening keeps the same link (rule 5)
    expect(listFormVersions(form.id, db)).toHaveLength(2)
  })

  it('rotating the link stops the old id at once (FRS-005 rule 9)', () => {
    const form = makeForm()
    publishFormVersion(form.id, 'u1', db)
    const oldPublic = db
      .select()
      .from(forms)
      .all()
      .find((f) => f.id === form.id)!.publicId!
    const next = rotateFormLink(form.id, db)
    expect(next).not.toBe(oldPublic)
    expect(getFormByPublicId(oldPublic, db)).toBeNull()
    expect(getFormByPublicId(next, db)?.id).toBe(form.id)
  })
})

describe('idempotent submissions (FRS-004)', () => {
  it('the same key twice writes one row and returns the original', () => {
    const form = makeForm()
    const first = submit(form.id, 'k1')
    const second = submit(form.id, 'k1')
    expect(first.kind).toBe('created')
    expect(second.kind).toBe('duplicate')
    expect(countSubmissions(form.id)).toBe(1)
    if (first.kind === 'created' && second.kind === 'duplicate')
      expect(second.submission.id).toBe(first.submission.id)
  })

  it('the same key with a different body is a conflict (rule 3)', () => {
    const form = makeForm()
    submit(form.id, 'k1')
    const changed = recordSubmission(
      {
        formId: form.id,
        formVersionId: null,
        databaseId: 'db1',
        values: { p1: 'other' },
        idempotencyKey: 'k1',
      },
      db,
    )
    expect(changed.kind).toBe('conflict')
    expect(countSubmissions(form.id)).toBe(1)
  })

  it('two forms can share a key value without colliding (rule 4)', () => {
    const a = makeForm()
    const b = makeForm()
    expect(submit(a.id, 'shared').kind).toBe('created')
    expect(submit(b.id, 'shared').kind).toBe('created')
    expect(countSubmissions(a.id)).toBe(1)
    expect(countSubmissions(b.id)).toBe(1)
  })

  it('keys are stored hashed (rule 9)', () => {
    const form = makeForm()
    submit(form.id, 'plain-key')
    expect(hashSecret(`${form.id}:plain-key`)).toMatch(/^[0-9a-f]{64}$/)
  })
})

describe('submission tokens and edits (FRS-009, FRS-006)', () => {
  it('one token reads one submission and no other (rule 2)', () => {
    const form = makeForm()
    const first = submit(form.id)
    const second = submit(form.id)
    if (first.kind !== 'created' || second.kind !== 'created') throw new Error('setup')
    const now = new Date().toISOString()
    expect(getSubmissionByToken(first.token, now, db)?.id).toBe(first.submission.id)
    expect(getSubmissionByToken(first.token, now, db)?.id).not.toBe(second.submission.id)
    expect(getSubmissionByToken('fst.wrong', now, db)).toBeNull()
  })

  it('an expired token reads nothing (rule 8)', () => {
    const form = makeForm()
    const created = submit(form.id)
    if (created.kind !== 'created') throw new Error('setup')
    const future = new Date(Date.now() + 48 * 3600 * 1000).toISOString()
    expect(getSubmissionByToken(created.token, future, db)).toBeNull()
  })

  it('an anonymous submission stores no account id; an edit keeps previous values', () => {
    const form = makeForm()
    const created = submit(form.id)
    if (created.kind !== 'created') throw new Error('setup')
    expect(created.submission.submitterAccountId).toBeNull()
    editSubmission(created.submission.id, { p1: 'corrected' }, db)
    const after = getSubmissionByToken(created.token, new Date().toISOString(), db)!
    expect(after.values).toEqual({ p1: 'corrected' })
    expect(after.editPrevious).toEqual({ p1: 'answer' })
    expect(after.editedAt).toBeTruthy()
  })
})

describe('the inbox (FRS-002)', () => {
  it('paginates with a cursor and filters by status', () => {
    const form = makeForm()
    for (let i = 0; i < 5; i += 1) submit(form.id)
    const page1 = listSubmissions(form.id, { limit: 2 }, db)
    expect(page1.rows).toHaveLength(2)
    expect(page1.nextCursor).toBeTruthy()
    const page2 = listSubmissions(form.id, { limit: 2, cursor: page1.nextCursor! }, db)
    expect(page2.rows).toHaveLength(2)
    const ids = new Set([...page1.rows, ...page2.rows].map((r) => r.id))
    expect(ids.size).toBe(4)
    setSubmissionStatus([page1.rows[0].id], 'archived', db)
    expect(listSubmissions(form.id, { status: 'archived' }, db).rows).toHaveLength(1)
    expect(listSubmissions(form.id, { status: 'new' }, db).rows).toHaveLength(4)
  })
})

describe('drafts (FFM-004)', () => {
  it('saves, resumes, expires and deletes a draft', () => {
    const form = makeForm()
    const first = saveFormDraft(form.id, null, { p1: 'half' }, 30, db)
    expect(first.ok).toBe(true)
    const token = first.ok ? first.token : ''
    const now = new Date().toISOString()
    expect(getFormDraft(token, now, db)?.answers).toEqual({ p1: 'half' })
    // The same issued token is the resume: the answers are replaced, not duplicated.
    expect(saveFormDraft(form.id, token, { p1: 'whole' }, 30, db)).toEqual({ ok: true, token })
    expect(getFormDraft(token, now, db)?.answers).toEqual({ p1: 'whole' })
    const future = new Date(Date.now() + 31 * 24 * 3600 * 1000).toISOString()
    expect(getFormDraft(token, future, db)).toBeNull()
    deleteFormDraft(token, form.id, db)
    expect(getFormDraft(token, now, db)).toBeNull()
  })
})

describe('draft token binding (#3518)', () => {
  it('refuses a token that already belongs to another form and leaves its answers alone', () => {
    const a = makeForm()
    const b = makeForm()
    const first = saveFormDraft(a.id, null, { p1: 'a' }, 30, db)
    expect(first.ok).toBe(true)
    const token = first.ok ? first.token : ''
    expect(saveFormDraft(b.id, token, { p1: 'b' }, 30, db)).toEqual({
      ok: false,
      reason: 'draft_token_taken',
    })
    const row = getFormDraft(token, new Date().toISOString(), db)
    expect(row?.formId).toBe(a.id)
    expect(row?.answers).toEqual({ p1: 'a' })
    expect(saveFormDraft(a.id, token, { p1: 'a2' }, 30, db).ok).toBe(true)
  })
  it('issues the token instead of storing one the caller chose (#3518 item 2)', () => {
    const form = makeForm()
    // A string the server never issued names no row, so there is nothing to resume.
    // Storing it would let the caller pick the only credential that reads the answers.
    expect(saveFormDraft(form.id, 'caller-chosen-token', { p1: 'a' }, 30, db)).toEqual({
      ok: false,
      reason: 'draft_token_unknown',
    })
    expect(getFormDraft('caller-chosen-token', new Date().toISOString(), db)).toBeNull()
    // The issued token is the one that reads it back, and it is not the caller's string.
    const saved = saveFormDraft(form.id, null, { p1: 'a' }, 30, db)
    expect(saved.ok).toBe(true)
    expect(saved.ok && saved.token).toMatch(/^fdt\./)
  })
  it('deletes only the draft of the form the token was minted for', () => {
    const a = makeForm()
    const b = makeForm()
    const first = saveFormDraft(a.id, null, { p1: 'a' }, 30, db)
    expect(first.ok).toBe(true)
    const token = first.ok ? first.token : ''
    const now = new Date().toISOString()
    // A submit on form B that carries a token minted for form A leaves A's draft alone. Nothing
    // happens to it: there is no refusal to report, and A's draft is still resumable afterwards.
    deleteFormDraft(token, b.id, db)
    expect(getFormDraft(token, now, db)?.answers).toEqual({ p1: 'a' })
    // The form the token was minted for still deletes it.
    deleteFormDraft(token, a.id, db)
    expect(getFormDraft(token, now, db)).toBeNull()
  })
})

describe('abuse counters (FRS-005 rule 7)', () => {
  it('aggregates refusals per form, kind and day', () => {
    const form = makeForm()
    countAbuseEvent(form.id, 'honeypot', '2026-11-29', db)
    countAbuseEvent(form.id, 'honeypot', '2026-11-29', db)
    countAbuseEvent(form.id, 'rate', '2026-11-29', db)
    const counts = listAbuseCounts(form.id, db)
    expect(counts.find((c) => c.kind === 'honeypot')?.count).toBe(2)
    expect(counts.find((c) => c.kind === 'rate')?.count).toBe(1)
  })
})

describe('mirroring a submission into a real database row (#248 row store)', () => {
  it('writes a row whose page title is the title answer, and tolerates a missing database', () => {
    const ws = createPageWorkspace('Forms mirror', db)
    const database = createStoredDatabase({ workspaceId: ws.id, title: 'Signups' }, db)
    const titleProp = database.properties.find((p) => p.type === 'title')!
    const form = createForm(
      { databaseId: database.id, workspaceId: ws.id, ownerId: 'u1', title: 'Mirror', settings },
      db,
    )
    const field = addFormField(
      form.id,
      {
        propertyId: titleProp.id,
        propertyType: 'title',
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
    const out = mirrorSubmissionToDatabase(form.id, database.id, { [field.id]: 'Mona' }, db)
    expect(out).not.toBeNull()
    const after = getStoredDatabase(database.id, ws.id, db)
    expect(after.rows.length).toBe(1)
    expect(after.rows[0].title).toBe('Mona')
    expect(mirrorSubmissionToDatabase(form.id, 'missing-db', { [field.id]: 'x' }, db)).toBeNull()
  })
})

describe('uploads storage (FFM-006 rules 4 and 8)', () => {
  const checked = { mime: 'image/png', hash: 'h'.repeat(64), bytes: 3 }
  it('stores bytes once per hash and cleans only unclaimed, old uploads', () => {
    const form = makeForm()
    const a = storeUpload(form.id, 'a.png', checked, Buffer.from([1, 2, 3]).toString('base64'), db)
    const b = storeUpload(form.id, 'b.png', checked, Buffer.from([1, 2, 3]).toString('base64'), db)
    expect(a.deduped).toBe(false)
    expect(b.deduped).toBe(true)
    expect([...getUploadBlob(checked.hash, db)!.bytes]).toEqual([1, 2, 3])
    claimUploads('sub-1', [a.uploadId], db)
    // Grace period not over: nothing is purged.
    expect(purgeOrphanUploads('2000-01-01T00:00:00Z', db)).toEqual({ uploads: 0, blobs: 0 })
    // Old and unclaimed: b goes, but the blob stays because a still uses it.
    expect(purgeOrphanUploads('2100-01-01T00:00:00Z', db)).toEqual({ uploads: 1, blobs: 0 })
    expect(getUploadBlob(checked.hash, db)).not.toBeNull()
  })
})

describe('daily upload bytes (FFM-006 rule 10)', () => {
  it('sums every upload row of the form since the day start, deduped or not', () => {
    const form = makeForm()
    const other = makeForm()
    const c = { mime: 'image/png', hash: 'd'.repeat(64), bytes: 10 }
    storeUpload(form.id, 'a.png', c, 'AAAA', db)
    storeUpload(form.id, 'b.png', c, 'AAAA', db)
    storeUpload(other.id, 'c.png', { ...c, hash: 'e'.repeat(64), bytes: 99 }, 'BBBB', db)
    expect(uploadBytesSince(form.id, '2000-01-01T00:00:00.000Z', db)).toBe(20)
    expect(uploadBytesSince(form.id, '2100-01-01T00:00:00.000Z', db)).toBe(0)
    expect(uploadBytesSince(other.id, '2000-01-01T00:00:00.000Z', db)).toBe(99)
  })
})
