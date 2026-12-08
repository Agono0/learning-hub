/**
 * Seed the rows the render harness shoots, into the database the app itself uses.
 *
 * The harness renders pages without a server, so every page it shoots has to read real rows.
 * The repo's own `db:seed` makes no track, no course and no lesson, which is why a shot of
 * /courses/lesson on a seeded database is a shot of the empty state.
 *
 * This script fills that gap and nothing else. It writes one track, one published course with a
 * deck, one unit, five lessons, three review cards (one of them a leech), two skills with mastery
 * and a prerequisite edge, and one upcoming exam date. Then it calls the same functions the routes
 * call - `getLessonView` for the lesson page - and writes their output as JSON for the entries to
 * import. So a frame shows a payload the server code produced from rows, not a hand-written object.
 *
 * Idempotent: every row is written with an explicit id and upserted, so a second run against the
 * same database updates the same rows instead of adding more. A row already sitting at one of
 * these ids with a different slug is someone else's data; the script stops and says so rather
 * than overwriting it, and `--base` moves the whole block out of the way.
 *
 *   npx tsx apps/web/render-preview/seed-harness-data.ts [--base 9001]
 *
 * Prints every id it wrote, so a workflow can pass them to the harness instead of assuming id 1.
 */
import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { getDb } from '@learning-hub/db'
import { getLessonView } from '../../../packages/db/src/repos/learning'
import { getOwnerActorId } from '../../../packages/db/src/repos/owner-auth'

const here = dirname(fileURLToPath(import.meta.url))

const baseArg = process.argv.indexOf('--base')
const base =
  baseArg > -1 ? Number(process.argv[baseArg + 1]) : Number(process.env.HARNESS_BASE_ID ?? 9001)
if (!Number.isInteger(base) || base < 1)
  throw new Error(
    `--base must be a positive integer, got ${baseArg > -1 ? process.argv[baseArg + 1] : process.env.HARNESS_BASE_ID}`,
  )

const ids = {
  track: base,
  course: base,
  unit: base,
  deck: base,
  examDate: base,
  lesson: [base, base + 1, base + 2, base + 3, base + 4],
  card: [base, base + 1, base + 2],
  skill: [base, base + 1],
}

const db = getDb()
const raw = (db as unknown as { $client: { prepare: (s: string) => any } }).$client
const now = new Date().toISOString()

type RunResult = { changes: number }
const run = (sql: string, ...args: unknown[]): RunResult =>
  raw.prepare(sql).run(...args) as RunResult
const one = <T>(sql: string, ...args: unknown[]): T | undefined =>
  raw.prepare(sql).get(...args) as T | undefined

/** Fail loudly rather than overwrite a row that belongs to something else. */
function claim(table: string, id: number, slug: string, slugColumn = 'slug') {
  const existing = one<Record<string, unknown>>(
    `select ${slugColumn} as s from ${table} where id = ?`,
    id,
  )
  if (existing && existing.s !== slug) {
    throw new Error(
      `${table} ${id} already holds "${String(existing.s)}", not "${slug}". Pass --base to seed somewhere else.`,
    )
  }
}

const written: string[] = []
const note = (label: string, id: number, verb: 'created' | 'updated') => {
  written.push(`${label} ${id} (${verb})`)
}

// ─── Track ────────────────────────────────────────────────────────────────────
claim('tracks', ids.track, 'harness-track')
run(
  `insert into tracks (id, slug, title, description, emoji, created_at) values (?, ?, ?, ?, ?, ?)
   on conflict(id) do update set title = excluded.title, description = excluded.description, emoji = excluded.emoji`,
  ids.track,
  'harness-track',
  'Learning science',
  'How memory works, and what to do about it.',
  '🧠',
  now,
)
note('track', ids.track, 'upserted')

// ─── Deck and cards (the review side the curriculum radar reads) ──────────────
claim('decks', ids.deck, 'harness-deck', 'name')
run(
  `insert into decks (id, name, description, emoji, created_at) values (?, ?, ?, ?, ?)
   on conflict(id) do update set name = excluded.name, description = excluded.description`,
  ids.deck,
  'harness-deck',
  'Learning science cards',
  '📚',
  now,
)

const cards = [
  {
    type: 'basic',
    content: {
      basic: {
        front: 'Why does guessing before you are taught help?',
        back: 'The attempt primes retrieval routes, so the answer lands on a path that already exists.',
      },
    },
    lapses: 0,
    reps: 4,
    state: 2,
  },
  {
    type: 'cloze',
    content: {
      cloze: {
        text: 'Reviews spread over {{days}} hold longer than the same reviews in one sitting.',
        answers: ['days'],
        mode: 'basic',
      },
    },
    lapses: 0,
    reps: 6,
    state: 2,
  },
  {
    type: 'basic',
    content: {
      basic: {
        front: 'What is interleaving for?',
        back: 'It forces you to choose a method, which is the skill the exam asks for.',
      },
    },
    lapses: 9,
    reps: 11,
    state: 3,
  },
]
for (const [i, card] of cards.entries()) {
  const id = ids.card[i]!
  const sourceKey = `harness:card/${i + 1}`
  claim('cards', id, sourceKey, 'source_key')
  run(
    `insert into cards (id, deck_id, type, content, tags, source, source_key, due, lapses, reps, state, created_at)
     values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     on conflict(id) do update set type = excluded.type, content = excluded.content,
       source_key = excluded.source_key, lapses = excluded.lapses, reps = excluded.reps, state = excluded.state`,
    id,
    ids.deck,
    card.type,
    JSON.stringify(card.content),
    JSON.stringify(['harness']),
    'harness',
    sourceKey,
    now,
    card.lapses,
    card.reps,
    card.state,
    now,
  )
  note('card', id, 'upserted')
}

// ─── Skills, mastery, prerequisite edge (the skill tree and radar) ────────────
const skills = [
  { name: 'Retrieval practice', description: 'Pulling an answer out instead of reading it again.' },
  { name: 'Spacing', description: 'Spreading reviews so each one lands on a fading memory.' },
]
for (const [i, skill] of skills.entries()) {
  const id = ids.skill[i]!
  claim('skills', id, skill.name, 'name')
  run(
    `insert into skills (id, name, description, track_id, created_at) values (?, ?, ?, ?, ?)
     on conflict(id) do update set name = excluded.name, description = excluded.description, track_id = excluded.track_id`,
    id,
    skill.name,
    skill.description,
    ids.track,
    now,
  )
  run(
    `insert into mastery (skill_id, p_known, attempts, correct, elo, updated_at) values (?, ?, ?, ?, ?, ?)
     on conflict(skill_id) do update set p_known = excluded.p_known, attempts = excluded.attempts,
       correct = excluded.correct, elo = excluded.elo, updated_at = excluded.updated_at`,
    id,
    i === 0 ? 0.62 : 0.31,
    i === 0 ? 24 : 9,
    i === 0 ? 18 : 4,
    i === 0 ? 1180 : 1010,
    now,
  )
  note('skill', id, 'upserted')
}
run(
  `insert into skill_edges (from_skill_id, to_skill_id) values (?, ?)
   on conflict(from_skill_id, to_skill_id) do nothing`,
  ids.skill[0]!,
  ids.skill[1]!,
)

// ─── Course, unit, lessons ───────────────────────────────────────────────────
claim('courses', ids.course, 'harness-learning-science')
run(
  `insert into courses (id, track_id, title, description, "order", slug, subtitle, emoji, level, language,
     est_hours, deck_id, published_at, created_at)
   values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
   on conflict(id) do update set title = excluded.title, description = excluded.description,
     subtitle = excluded.subtitle, published_at = excluded.published_at, deck_id = excluded.deck_id`,
  ids.course,
  ids.track,
  'Learning Science Essentials',
  'Five lessons on what actually moves knowledge into memory.',
  1,
  'harness-learning-science',
  'Evidence over study-habit folklore',
  '📘',
  'beginner',
  'en',
  2.5,
  ids.deck,
  Date.now(),
  now,
)
note('course', ids.course, 'upserted')

claim('units', ids.unit, 'harness-retrieval-and-testing')
run(
  `insert into units (id, course_id, title, "order", slug, description) values (?, ?, ?, ?, ?, ?)
   on conflict(id) do update set title = excluded.title, description = excluded.description`,
  ids.unit,
  ids.course,
  'Retrieval and testing',
  1,
  'harness-retrieval-and-testing',
  'What to do before, during and after a study session.',
)
note('unit', ids.unit, 'upserted')

const lessons = [
  {
    slug: 'pretesting',
    title: 'The Pretesting Effect',
    objective: 'Explain why guessing before reading improves later recall.',
    bloomVerb: 'explain',
    summary:
      'Trying to answer a question before you are taught the answer improves how much you remember of it.',
    reflection: ['Where did you guess before you knew, in the last week?'],
    minutes: 12,
  },
  {
    slug: 'spacing',
    title: 'Spacing',
    objective: 'Schedule reviews so each one lands on a fading memory.',
    bloomVerb: 'schedule',
    summary: 'Reviews spread over days hold longer than the same reviews in one sitting.',
    reflection: ['Which of your reviews are bunched?'],
    minutes: 9,
  },
  {
    slug: 'interleaving',
    title: 'Interleaving',
    objective: 'Mix problem types instead of practising them in blocks.',
    bloomVerb: 'mix',
    summary: 'Mixing forces you to choose a method, which is the skill the exam asks for.',
    reflection: ['What do you practise in blocks today?'],
    minutes: 11,
  },
  {
    slug: 'retrieval-practice',
    title: 'Retrieval practice',
    objective: 'Pull an answer out of memory instead of reading it again.',
    bloomVerb: 'recall',
    summary: 'Recall is the act that strengthens memory; rereading feels productive and is not.',
    reflection: ['What could you close the page on?'],
    minutes: 10,
  },
  {
    slug: 'elaboration',
    title: 'Elaboration',
    objective: 'Explain why an answer is true, in your own words.',
    bloomVerb: 'explain',
    summary:
      'Explaining ties a fact to what you already know, which gives you more ways back to it.',
    reflection: ['Which fact could you explain to a friend?'],
    minutes: 8,
  },
]
for (const [i, l] of lessons.entries()) {
  const id = ids.lesson[i]!
  claim('lessons', id, l.slug)
  run(
    `insert into lessons (id, unit_id, title, type, objective, bloom_verb, content, "order", est_minutes, slug, created_at)
     values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     on conflict(id) do update set title = excluded.title, objective = excluded.objective,
       bloom_verb = excluded.bloom_verb, content = excluded.content, est_minutes = excluded.est_minutes`,
    id,
    ids.unit,
    l.title,
    'concept',
    l.objective,
    l.bloomVerb,
    JSON.stringify({ body: '', summary: l.summary, reflection: l.reflection }),
    i + 1,
    l.minutes,
    l.slug,
    now,
  )
  note('lesson', id, 'upserted')
}

// ─── The continue state, so the courses hero does not depend on shot order ───
// The hero picks the course with completed lessons, and a lesson shot writes progress for the
// learner, so whichever route the run shot first decided the frame: courses before lesson showed the
// start state, courses after it showed "Continue learning". Writing the progress here makes the
// frame the same one in either order, and it makes the lesson the hero names the same middle lesson
// the lesson route is shot with.
//
// The learner is the paired owner, because that is who the shot session is: the workflow pairs one
// before it seeds. With no owner paired there is nobody to write progress for, and the frame falls
// back to the start state - said out loud rather than written silently.
const learner = getOwnerActorId({ db })
if (learner) {
  for (const id of [ids.lesson[0]!, ids.lesson[1]!]) {
    const existing = one<{ id: number }>(
      'select id from lesson_progress where user_id = ? and lesson_id = ?',
      learner,
      id,
    )
    run(
      `insert into lesson_progress (user_id, lesson_id, status, started_at, completed_at, updated_at)
       values (?, ?, 'completed', ?, ?, ?)
       on conflict(user_id, lesson_id) do update set status = 'completed',
         completed_at = excluded.completed_at, updated_at = excluded.updated_at`,
      learner,
      id,
      now,
      now,
      now,
    )
    note('lesson progress', id, existing ? 'updated' : 'created')
  }
} else {
  console.warn(
    'seed-harness-data: no owner is paired, so no lesson progress was written and the courses hero will show the start state',
  )
}

// ─── Exam date (the curriculum countdown) ────────────────────────────────────
const examDay = new Date(Date.now() + 21 * 86_400_000).toISOString().slice(0, 10)
claim('exam_dates', ids.examDate, 'Harness mock exam', 'title')
run(
  `insert into exam_dates (id, course_id, title, date, notes, created_at) values (?, ?, ?, ?, ?, ?)
   on conflict(id) do update set course_id = excluded.course_id, title = excluded.title, date = excluded.date`,
  ids.examDate,
  ids.course,
  'Harness mock exam',
  examDay,
  'Seeded for the render harness.',
  now,
)
note('exam date', ids.examDate, 'upserted')

// ─── Payloads the entries import ─────────────────────────────────────────────
const lessonId = ids.lesson[2]! // the middle lesson, so prev and next both exist
const view = getLessonView({ workspaceId: null }, lessonId, 'harness-learner')
if (!view)
  throw new Error(
    `getLessonView returned null for lesson ${lessonId}, which this script just wrote`,
  )
writeFileSync(join(here, 'lesson-seeded.json'), JSON.stringify(view, null, 2) + '\n')

writeFileSync(
  join(here, 'harness-seeded.json'),
  JSON.stringify(
    {
      base,
      trackId: ids.track,
      courseId: ids.course,
      unitId: ids.unit,
      deckId: ids.deck,
      examDateId: ids.examDate,
      lessonIds: ids.lesson,
      cardIds: ids.card,
      skillIds: ids.skill,
      lessonId,
      lessonTitle: view.lesson.title,
    },
    null,
    2,
  ) + '\n',
)

console.log(written.join('\n'))
console.log(
  `\nlesson ${lessonId}: "${view.lesson.title}", position ${view.position.index} of ${view.position.total}`,
)
console.log(`exam date ${ids.examDate}: ${examDay}`)
console.log('wrote lesson-seeded.json and harness-seeded.json')
