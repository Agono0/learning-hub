/**
 * Course authoring over HTTP (spec 20.22 LMS-216..220, 20.26 LMS-241..245): a change read back as a
 * document in both languages, the release note and its ten minute edit window, a learner's note
 * withdrawn until read and refused after, the one reply, merging notes into an issue and closing it
 * with every note kept, and the report on a wrong marked answer told once.
 */
import { ownerHeaders } from './helpers/principal'
import { addPageWorkspaceMember, createVerifiedSession } from '@learning-hub/db'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(
  mkdtempSync(join(tmpdir(), 'course-authoring-api-')),
  'db.sqlite',
)

let H: {
  workspaces: typeof import('@/server/handlers/workspaces/route')
  authoring: typeof import('@/server/handlers/course-authoring/route')
}

const req = (
  path: string,
  method = 'GET',
  body?: unknown,
  language = 'en',
  headers: Record<string, string> = {},
) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: {
      ...ownerHeaders(),
      'accept-language': language,
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      // Last, so a member's cookie replaces the owner's rather than being merged with it.
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const anonymous = (path: string, method = 'GET', body?: unknown) =>
  new Request(`http://localhost/api/${path}`, {
    method,
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

beforeAll(async () => {
  H = {
    workspaces: await import('@/server/handlers/workspaces/route'),
    authoring: await import('@/server/handlers/course-authoring/route'),
  }
})

async function workspace(name = 'Authoring') {
  const created = await (
    await H.workspaces.POST(req('workspaces', 'POST', { action: 'create', name }))
  ).json()
  return created.workspace.id as string
}

const path = (workspaceId: string, rest: string) =>
  `course-authoring?workspaceId=${workspaceId}${rest}`

const change = {
  kind: 'added' as const,
  entity: 'lesson' as const,
  key: 'lesson-3',
  label: 'Reading a balance sheet',
}

async function sendNote(
  workspaceId: string,
  unitId: string,
  body = 'The worked example stops early',
) {
  const response = await H.authoring.POST(
    req(path(workspaceId, ''), 'POST', {
      action: 'feedback.send',
      courseId: 'course-1',
      unitId,
      edition: '2026-autumn',
      kind: 'unclear',
      body,
    }),
  )
  expect(response.status).toBe(201)
  return (await response.json()).note as { id: string; state: string }
}

const MEMBER = 'actor-authoring-member'

/** A session for a member, the way the app issues one: a real row and a real token. */
function memberHeaders(actorId: string, workspaceId: string | null): Record<string, string> {
  const session = createVerifiedSession({
    actorId,
    kind: 'browser',
    deviceLabel: 'test',
    workspaceId,
  })
  return { cookie: `lh_session=${encodeURIComponent(session.token)}` }
}

/**
 * A seat in the workspace. `POST /api/workspaces` creates a page workspace and seats its creator
 * alone; `requireWorkspaceMember` asks this table about everyone else. The page role is not read
 * by this route - the action decides what a member may do - so the seat is all this gives.
 */
function seatMemberIn(workspaceId: string, actorId: string): void {
  addPageWorkspaceMember({ workspaceId, principalId: actorId, role: 'viewer' })
}

it('refuses a request with no principal and a body it does not know', async () => {
  const workspaceId = await workspace('Authoring guards')
  expect((await H.authoring.GET(anonymous(path(workspaceId, '&view=learner')))).status).toBe(401)
  expect(
    (
      await H.authoring.POST(
        req(path(workspaceId, ''), 'POST', {
          action: 'changelog.add',
          courseId: 'c',
          edition: 'e',
        }),
      )
    ).status,
  ).toBe(400)
  expect(
    (await H.authoring.POST(req('course-authoring', 'POST', { action: 'feedback.send' }))).status,
  ).toBe(400)
})

it('stores a change and reads it back as a document in English and Arabic', async () => {
  const workspaceId = await workspace('Authoring changelog')
  const added = await H.authoring.POST(
    req(path(workspaceId, ''), 'POST', {
      action: 'changelog.add',
      courseId: 'course-1',
      edition: '2026-autumn',
      change,
    }),
  )
  expect(added.status).toBe(201)
  expect((await added.json()).change).toMatchObject({
    kind: 'added',
    entity: 'lesson',
    key: 'lesson-3',
  })

  const english = await (
    await H.authoring.GET(
      req(path(workspaceId, '&courseId=course-1&edition=2026-autumn&view=author')),
    )
  ).json()
  expect(english.changes).toHaveLength(1)
  expect(english.lines).toEqual(['Added lesson "Reading a balance sheet"'])
  expect(english.counts).toBe('1 added, 0 removed, 0 changed, 0 moved, 0 reordered')
  expect(english.document).toContain('- Added lesson "Reading a balance sheet"')

  const arabic = await (
    await H.authoring.GET(
      req(
        path(workspaceId, '&courseId=course-1&edition=2026-autumn&view=author'),
        'GET',
        undefined,
        'ar',
      ),
    )
  ).json()
  expect(arabic.locale).toBe('ar')
  expect(arabic.lines).toEqual(['أُضيف الدرس «Reading a balance sheet»'])
  expect(arabic.document).toContain('أُضيف الدرس «Reading a balance sheet»')
})

it('keeps an edition of the changelog apart from another', async () => {
  const workspaceId = await workspace('Authoring editions')
  await H.authoring.POST(
    req(path(workspaceId, ''), 'POST', {
      action: 'changelog.add',
      courseId: 'course-1',
      edition: '2026-autumn',
      change,
    }),
  )
  const spring = await (
    await H.authoring.GET(
      req(path(workspaceId, '&courseId=course-1&edition=2027-spring&view=author')),
    )
  ).json()
  expect(spring.changes).toEqual([])
  expect(spring.document).not.toContain('Reading a balance sheet')
})

it('writes the release note once and edits it inside the window, keeping the history', async () => {
  const workspaceId = await workspace('Authoring release note')
  const saved = await H.authoring.POST(
    req(path(workspaceId, ''), 'POST', {
      action: 'releaseNote.save',
      courseId: 'course-1',
      edition: '2026-autumn',
      body: 'Three new lessons on ratios',
      locale: 'en',
    }),
  )
  expect(saved.status).toBe(201)
  expect((await saved.json()).note.body).toBe('Three new lessons on ratios')

  const edited = await H.authoring.POST(
    req(path(workspaceId, ''), 'POST', {
      action: 'releaseNote.edit',
      courseId: 'course-1',
      edition: '2026-autumn',
      body: 'Four new lessons on ratios',
    }),
  )
  expect(edited.status).toBe(200)
  const note = (await edited.json()).note
  expect(note.body).toBe('Four new lessons on ratios')
  expect(note.history.map((entry: { body: string }) => entry.body)).toEqual([
    'Three new lessons on ratios',
  ])

  const missing = await H.authoring.POST(
    req(path(workspaceId, ''), 'POST', {
      action: 'releaseNote.edit',
      courseId: 'course-1',
      edition: '2025-spring',
      body: 'Nothing written yet',
    }),
  )
  expect(missing.status).toBe(404)

  const refused = await H.authoring.POST(
    req(path(workspaceId, ''), 'POST', {
      action: 'releaseNote.save',
      courseId: 'course-1',
      edition: '2027-spring',
      body: '   ',
      locale: 'en',
    }),
  )
  expect(refused.status).toBe(400)
})

it('lets a learner take a note back until the author reads it, and not after', async () => {
  const workspaceId = await workspace('Authoring withdrawal')
  const note = await sendNote(workspaceId, 'unit-7')
  expect(note.state).toBe('pending')

  const learner = await (await H.authoring.GET(req(path(workspaceId, '&view=learner')))).json()
  expect(learner.notes.map((entry: { id: string }) => entry.id)).toEqual([note.id])

  const withdrawn = await H.authoring.POST(
    req(path(workspaceId, ''), 'POST', {
      action: 'feedback.withdraw',
      courseId: 'course-1',
      id: note.id,
    }),
  )
  expect(withdrawn.status).toBe(200)
  expect((await withdrawn.json()).note.state).toBe('withdrawn')

  // Taking back a note that is already withdrawn changes nothing and is not an error.
  const again = await H.authoring.POST(
    req(path(workspaceId, ''), 'POST', {
      action: 'feedback.withdraw',
      courseId: 'course-1',
      id: note.id,
    }),
  )
  expect(again.status).toBe(200)
  expect((await again.json()).note.state).toBe('withdrawn')

  const kept = await sendNote(workspaceId, 'unit-8', 'A second note that stays')
  const read = await H.authoring.POST(
    req(path(workspaceId, ''), 'POST', {
      action: 'feedback.read',
      courseId: 'course-1',
      id: kept.id,
    }),
  )
  expect(read.status).toBe(200)
  expect((await read.json()).note.state).toBe('read')

  const tooLate = await H.authoring.POST(
    req(path(workspaceId, ''), 'POST', {
      action: 'feedback.withdraw',
      courseId: 'course-1',
      id: kept.id,
    }),
  )
  expect(tooLate.status).toBe(422)
})

it('answers a learner once and refuses the second reply', async () => {
  const workspaceId = await workspace('Authoring replies')
  const note = await sendNote(workspaceId, 'unit-7')
  const first = await H.authoring.POST(
    req(path(workspaceId, ''), 'POST', {
      action: 'feedback.reply',
      courseId: 'course-1',
      noteId: note.id,
      body: 'Fixed in the next release',
    }),
  )
  expect(first.status).toBe(201)
  expect((await first.json()).reply.body).toBe('Fixed in the next release')

  const second = await H.authoring.POST(
    req(path(workspaceId, ''), 'POST', {
      action: 'feedback.reply',
      courseId: 'course-1',
      noteId: note.id,
      body: 'One more thing',
    }),
  )
  expect(second.status).toBe(422)

  const author = await (
    await H.authoring.GET(
      req(path(workspaceId, '&courseId=course-1&edition=2026-autumn&view=author')),
    )
  ).json()
  expect(author.replies).toHaveLength(1)
  expect(author.replies[0].reply.body).toBe('Fixed in the next release')
})

it('merges notes into one issue and closes it with every note kept', async () => {
  const workspaceId = await workspace('Authoring issues')
  const one = await sendNote(workspaceId, 'unit-7')
  const two = await sendNote(workspaceId, 'unit-7', 'Same problem, the example stops early')
  const issue = { unitId: 'unit-7', kind: 'unclear', edition: '2026-autumn' }

  const merged = await H.authoring.POST(
    req(path(workspaceId, ''), 'POST', {
      action: 'issue.merge',
      courseId: 'course-1',
      ...issue,
      noteIds: [one.id, two.id],
    }),
  )
  expect(merged.status).toBe(200)
  expect((await merged.json()).issue).toMatchObject({
    unitId: 'unit-7',
    noteIds: [one.id, two.id],
    state: 'open',
  })

  const closed = await H.authoring.POST(
    req(path(workspaceId, ''), 'POST', {
      action: 'issue.close',
      courseId: 'course-1',
      ...issue,
      reason: 'The example now runs to the end',
      noteIds: [one.id, two.id],
    }),
  )
  expect(closed.status).toBe(200)
  const result = await closed.json()
  expect(result.kept).toBe(2)
  expect(result.issue.state).toBe('closed')
  expect(result.issue.reason).toBe('The example now runs to the end')

  const author = await (
    await H.authoring.GET(
      req(path(workspaceId, '&courseId=course-1&edition=2026-autumn&view=author')),
    )
  ).json()
  expect(author.issues).toHaveLength(1)
  expect(author.issues[0].state).toBe('closed')
})

it('takes a report on a wrong answer, records the correction, and tells the learner once', async () => {
  const workspaceId = await workspace('Authoring reports')
  const sent = await H.authoring.POST(
    req(path(workspaceId, ''), 'POST', {
      action: 'itemReport.send',
      itemId: 'bank-item-9',
      answer: 'B',
    }),
  )
  expect(sent.status).toBe(201)
  const report = (await sent.json()).report
  expect(report).toMatchObject({ itemId: 'bank-item-9', answer: 'B', state: 'sent' })

  const accepted = await H.authoring.POST(
    req(path(workspaceId, ''), 'POST', {
      action: 'itemReport.accept',
      id: report.id,
      correct: 'C',
      releasedRemarks: 2,
    }),
  )
  expect(accepted.status).toBe(200)
  const outcome = await accepted.json()
  expect(outcome.report.state).toBe('accepted')
  expect(outcome.correction).toMatchObject({ itemId: 'bank-item-9', correct: 'C' })
  expect(outcome.remarks).toBe(2)

  const learner = await (await H.authoring.GET(req(path(workspaceId, '&view=learner')))).json()
  expect(learner.outcomes).toHaveLength(1)
  expect(learner.outcomes[0].message).toBe(
    'Thank you. We checked this item and corrected its marked answer.',
  )

  const seen = await H.authoring.POST(
    req(path(workspaceId, ''), 'POST', { action: 'itemReport.seen', id: report.id }),
  )
  expect(seen.status).toBe(200)

  const after = await (await H.authoring.GET(req(path(workspaceId, '&view=learner')))).json()
  expect(after.outcomes).toEqual([])
})

it('declines a report and says so once, without recording a correction', async () => {
  const workspaceId = await workspace('Authoring declines')
  const sent = await H.authoring.POST(
    req(path(workspaceId, ''), 'POST', {
      action: 'itemReport.send',
      itemId: 'bank-item-4',
      answer: 'A',
    }),
  )
  const report = (await sent.json()).report

  const declined = await H.authoring.POST(
    req(path(workspaceId, ''), 'POST', { action: 'itemReport.decline', id: report.id }),
  )
  expect(declined.status).toBe(200)
  expect((await declined.json()).report.state).toBe('declined')

  const learner = await (await H.authoring.GET(req(path(workspaceId, '&view=learner')))).json()
  expect(learner.outcomes).toHaveLength(1)

  const missing = await H.authoring.POST(
    req(path(workspaceId, ''), 'POST', { action: 'itemReport.seen', id: 'no-such-report' }),
  )
  expect(missing.status).toBe(404)
})

it('lists the courses the caller authors when no course is named', async () => {
  const workspaceId = await workspace('Authoring courses')
  const listed = await (await H.authoring.GET(req(path(workspaceId, '&view=author')))).json()
  expect(Array.isArray(listed.courses)).toBe(true)
})

it('lets a member take the learner actions, and only those', async () => {
  const workspaceId = await workspace('Authoring members')
  const member = memberHeaders(MEMBER, workspaceId)
  seatMemberIn(workspaceId, MEMBER)

  // The learner's side of the route: a note on a unit, and the outcomes they have not been told.
  const sent = await H.authoring.POST(
    req(
      path(workspaceId, ''),
      'POST',
      {
        action: 'feedback.send',
        courseId: 'course-1',
        unitId: 'unit-1',
        edition: '2026-autumn',
        kind: 'unclear',
        body: 'The worked example stops early',
      },
      'en',
      member,
    ),
  )
  expect(sent.status).toBe(201)

  const learner = await H.authoring.GET(
    req(path(workspaceId, '&view=learner'), 'GET', undefined, 'en', member),
  )
  expect(learner.status).toBe(200)
  expect((await learner.json()).notes).toMatchObject([{ body: 'The worked example stops early' }])

  // A report on a wrong marked answer, and the one outcome the learner may mark as told.
  const reported = await H.authoring.POST(
    req(
      path(workspaceId, ''),
      'POST',
      { action: 'itemReport.send', itemId: 'bank-item-9', answer: 'B' },
      'en',
      member,
    ),
  )
  expect(reported.status).toBe(201)
  const mine = (await reported.json()).report.id
  const seen = await H.authoring.POST(
    req(path(workspaceId, ''), 'POST', { action: 'itemReport.seen', id: mine }, 'en', member),
  )
  expect(seen.status).toBe(200)
  const told = await (
    await H.authoring.GET(req(path(workspaceId, '&view=learner'), 'GET', undefined, 'en', member))
  ).json()
  expect(told.outcomes).toEqual([])

  // Another learner's report is not theirs to silence: the outcome is the reporter's to hear.
  const theirs = await H.authoring.POST(
    req(path(workspaceId, ''), 'POST', {
      action: 'itemReport.send',
      itemId: 'bank-item-9',
      answer: 'C',
    }),
  )
  const otherReport = (await theirs.json()).report.id
  const silence = await H.authoring.POST(
    req(
      path(workspaceId, ''),
      'POST',
      { action: 'itemReport.seen', id: otherReport },
      'en',
      member,
    ),
  )
  expect(silence.status).toBe(403)
  expect(await silence.json()).toMatchObject({ code: 'not_report_learner' })

  // The author's actions are still the owner's alone, refused at the gate before the switch runs.
  const authorOnly = [
    { action: 'feedback.reply', courseId: 'course-1', noteId: 'note-1', body: 'Fixed' },
    {
      action: 'issue.merge',
      courseId: 'course-1',
      unitId: 'unit-1',
      kind: 'unclear',
      edition: '2026-autumn',
      noteIds: ['note-1'],
    },
    { action: 'itemReport.accept', id: otherReport, correct: 'B' },
    { action: 'itemReport.decline', id: otherReport },
  ]
  for (const body of authorOnly) {
    const refused = await H.authoring.POST(req(path(workspaceId, ''), 'POST', body, 'en', member))
    expect(refused.status).toBe(403)
    expect(await refused.json()).toMatchObject({ code: 'not_owner' })
  }
  const author = await H.authoring.GET(
    req(
      path(workspaceId, '&courseId=course-1&edition=2026-autumn&view=author'),
      'GET',
      undefined,
      'en',
      member,
    ),
  )
  expect(author.status).toBe(403)
})

it('refuses a member with no seat here, even for a learner action', async () => {
  const workspaceId = await workspace('Authoring outsiders')
  const outsider = memberHeaders('actor-authoring-outsider', null)
  const refused = await H.authoring.POST(
    req(
      path(workspaceId, ''),
      'POST',
      {
        action: 'feedback.send',
        courseId: 'course-1',
        unitId: 'unit-1',
        edition: '2026-autumn',
        kind: 'unclear',
        body: 'Not mine to file',
      },
      'en',
      outsider,
    ),
  )
  expect(refused.status).toBe(403)
  expect(await refused.json()).toMatchObject({ code: 'wrong_workspace' })
})
