/**
 * A classroom session that works with no connection (spec 20.04 LMS-057).
 *
 * A teacher runs a lesson in a room with no network. The class pack holds the
 * lesson, its questions and the roster, and is downloaded before the session
 * with its size shown. Learners join by a code shown on the teacher's screen
 * and answers are attributed by roster id, never by a typed name. A learner who
 * is not on the roster joins as a guest and their answers are kept apart for
 * the teacher to assign later. Each answer is written as it arrives, so losing
 * power does not lose answers. On reconnect the answers and grades upload in
 * one batch, and a conflict with an already graded answer is shown rather than
 * overwritten. The pack expires after seven days so an old lesson is not run by
 * mistake, and the session records that it ran offline.
 *
 * Pure: the caller stores answers and performs the sync.
 */

/** A pack older than this is refused, so an old lesson is not run by mistake. */
export const PACK_TTL_MS = 7 * 24 * 60 * 60 * 1000

export interface ClassPack {
  cohortId: string
  lessonId: string
  roster: readonly { learnerId: string; name: string }[]
  bytes: number
  downloadedAt: number
}

/** The size is shown before the download, so a teacher knows what it costs. */
export function packStatement(pack: Pick<ClassPack, 'bytes'>): string {
  const mb = pack.bytes / (1024 * 1024)
  return `This class pack is ${mb.toFixed(1)} MB and is downloaded before the session.`
}

export function packUsable(
  pack: ClassPack,
  now: number,
): { ok: true } | { ok: false; refused: 'expired' } {
  return now - pack.downloadedAt > PACK_TTL_MS ? { ok: false, refused: 'expired' } : { ok: true }
}

export interface SessionAnswer {
  questionId: string
  learnerId: string
  /** Guest answers are stored apart until the teacher assigns them. */
  guest: boolean
  answer: string
  at: number
}

export interface Session {
  cohortId: string
  lessonId: string
  code: string
  startedAt: number
  offline: boolean
  answers: SessionAnswer[]
}

/** Answers are attributed by roster id; an unknown id is a guest, never a typed name. */
export function acceptAnswer(input: {
  session: Session
  roster: readonly { learnerId: string }[]
  learnerId: string
  questionId: string
  answer: string
  at: number
}): SessionAnswer {
  const onRoster = input.roster.some((m) => m.learnerId === input.learnerId)
  const record: SessionAnswer = {
    questionId: input.questionId,
    learnerId: input.learnerId,
    guest: !onRoster,
    answer: input.answer,
    at: input.at,
  }
  input.session.answers.push(record)
  return record
}

export interface SyncResult {
  uploaded: number
  conflicts: { questionId: string; learnerId: string; kept: string; incoming: string }[]
  guests: number
}

/** A conflict is shown with both answers; the graded answer is never overwritten. */
export function planSync(input: {
  answers: readonly SessionAnswer[]
  graded: readonly { questionId: string; learnerId: string; answer: string }[]
}): SyncResult {
  const gradedKey = new Map(input.graded.map((g) => [`${g.learnerId}:${g.questionId}`, g.answer]))
  const conflicts: SyncResult['conflicts'] = []
  let uploaded = 0
  let guests = 0
  for (const answer of input.answers) {
    if (answer.guest) {
      guests += 1
      continue
    }
    const kept = gradedKey.get(`${answer.learnerId}:${answer.questionId}`)
    if (kept !== undefined && kept !== answer.answer) {
      conflicts.push({
        questionId: answer.questionId,
        learnerId: answer.learnerId,
        kept,
        incoming: answer.answer,
      })
      continue
    }
    uploaded += 1
  }
  return { uploaded, conflicts, guests }
}
