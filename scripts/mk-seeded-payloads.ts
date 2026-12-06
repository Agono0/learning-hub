/**
 * Write the payloads the render harness serves, from the rows in the database.
 *
 * The harness renders pages without a server, so each page is handed its GET responses from a
 * fetch stub. This script produces those responses out of real rows: it calls the same functions
 * the handlers call (`listCourses`, `getCourseOverview`, `getLessonView`), and where a handler
 * builds its body inline it repeats that handler's own query, named at the call site. A frame shot
 * from these files is a picture of what the server code made of the rows, not of a fixture object.
 *
 * WHAT IT NEEDS TO RUN
 *   - a database with the seeded rows in it: run the seeding script first
 *     (`npx tsx apps/web/render-preview/seed-harness-data.ts`), or point LEARNING_HUB_DB at any
 *     database that has a course, a unit, five lessons, two skills and an exam date
 *   - `npx tsx scripts/mk-seeded-payloads.ts [--out DIR]` (tsx is already a dev dependency)
 *   - the ids it reads are the seeding script's defaults: course 9001, lesson 9003
 *
 * Writes into apps/web/render-preview (or --out):
 *   courses.json       /api/curriculum/courses            listCourses
 *   course.json        /api/curriculum/courses/9001       getCourseOverview
 *   curriculum.json    /api/curriculum                    the handler's three selects
 *   skills.json        /api/curriculum/skills             the handler's own logic
 *   exam.json          /api/curriculum/exam               the handler's own logic
 *
 * `lesson-seeded.json` (the lesson view) is written by the seeding script, not here.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { desc, eq, gte, sql } from 'drizzle-orm'
import {
  cards,
  courses as coursesTable,
  db,
  examDates,
  lessons as lessonsTable,
  mastery,
  revlog,
  skillEdges,
  skills as skillsTable,
  tracks,
  units as unitsTable,
} from '@learning-hub/db'
import {
  LEECH_LAPSE_THRESHOLD,
  cardPreviewText,
  masteryLevel,
  recommendNextSkills,
  unlockedSkills,
  weaknessRadar,
  type MasteryInput,
} from '@learning-hub/core'
import { examCountdownPlan } from '@learning-hub/core'
import { getCourseOverview, listCourses } from '../packages/db/src/repos/learning'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const outArg = process.argv.indexOf('--out')
const outDir = outArg > -1 ? process.argv[outArg + 1]! : join(root, 'apps/web/render-preview')
mkdirSync(outDir, { recursive: true })
const learner = 'harness-learner'
const courseId = 9001

const write = (name: string, body: unknown) =>
  writeFileSync(join(outDir, name), JSON.stringify(body, null, 2) + '\n')

async function main() {
  // ─── /api/curriculum/courses ─────────────────────────────────────────────────
  const catalog = listCourses(learner)
  write('courses.json', { courses: catalog })

  // ─── /api/curriculum/courses/9001 ────────────────────────────────────────────
  const overview = getCourseOverview(courseId, learner)
  if (!overview) throw new Error(`getCourseOverview returned null for course ${courseId}`)
  write('course.json', overview)

  // ─── /api/curriculum ─────────────────────────────────────────────────────────
  // The handler's own query (src/server/handlers/curriculum/route.ts, GET): every row, grouped.
  const trackRows = await db.select().from(tracks).orderBy(desc(tracks.createdAt))
  const courseRows = await db.select().from(coursesTable)
  const unitRows = await db.select().from(unitsTable).orderBy(unitsTable.order)
  const lessonRows = await db.select().from(lessonsTable).orderBy(lessonsTable.order)
  write('curriculum.json', {
    tracks: trackRows.map((t) => ({
      ...t,
      courses: courseRows
        .filter((c) => c.trackId === t.id)
        .map((c) => ({
          ...c,
          units: unitRows
            .filter((u) => u.courseId === c.id)
            .map((u) => ({ ...u, lessons: lessonRows.filter((l) => l.unitId === u.id) })),
        })),
    })),
  })

  // ─── /api/curriculum/skills ──────────────────────────────────────────────────
  // The handler's own logic (src/server/handlers/curriculum/skills/route.ts, GET).
  const WEEK_MS = 7 * 86_400_000
  const skillRows = await db.select().from(skillsTable)
  const edgeRows = await db.select().from(skillEdges)
  const masteryRows = await db.select().from(mastery)
  const masteryInputs = masteryRows.map((m): MasteryInput => ({
    skillId: m.skillId,
    pKnown: m.pKnown,
    attempts: m.attempts,
  }))
  const pBySkill = new Map(masteryRows.map((m) => [m.skillId, m]))
  const unlocked = unlockedSkills(skillRows, edgeRows, masteryInputs)
  const skillOut = skillRows.map((s) => {
    const m = pBySkill.get(s.id)
    const level = masteryLevel(m?.pKnown ?? 0.1, m?.attempts ?? 0)
    return {
      id: s.id,
      name: s.name,
      description: s.description,
      trackId: s.trackId,
      pKnown: m?.pKnown ?? 0.1,
      attempts: m?.attempts ?? 0,
      correct: m?.correct ?? 0,
      elo: m?.elo ?? 1000,
      masteryLevel: level.level,
      masteryLabel: level.label,
      unlocked: unlocked.has(s.id),
      prerequisites: edgeRows.filter((e) => e.toSkillId === s.id).map((e) => e.fromSkillId),
      dependants: edgeRows.filter((e) => e.fromSkillId === s.id).map((e) => e.toSkillId),
    }
  })
  const leechRows = await db
    .select({ id: cards.id, lapses: cards.lapses, type: cards.type, content: cards.content })
    .from(cards)
    .where(gte(cards.lapses, LEECH_LAPSE_THRESHOLD))
    .limit(10)
  const [overconfident] = await db
    .select({ n: sql<number>`count(distinct ${revlog.cardId})` })
    .from(revlog)
    .where(
      sql`${revlog.confidence} = 1 and ${revlog.rating} = 1 and ${revlog.reviewedAt} >= ${new Date(
        Date.now() - 4 * WEEK_MS,
      ).toISOString()}`,
    )
  const radar = weaknessRadar({
    skills: skillOut.map((s) => ({
      skillId: s.id,
      name: s.name,
      pKnown: s.pKnown,
      attempts: s.attempts,
      elo: s.elo,
    })),
    leeches: leechRows.map((c) => ({
      cardId: c.id,
      lapses: c.lapses,
      preview: cardPreviewText(c.type, c.content),
    })),
    overconfidentCards: Number(overconfident?.n ?? 0),
  })
  write('skills.json', {
    skills: skillOut,
    edges: edgeRows,
    radar,
    recommendations: recommendNextSkills(skillRows, edgeRows, masteryInputs),
  })

  // ─── /api/curriculum/exam ────────────────────────────────────────────────────
  // The handler's own logic (src/server/handlers/curriculum/exam/route.ts, GET).
  const [exam] = await db.select().from(examDates).orderBy(desc(examDates.date)).limit(1)
  let plan: unknown = null
  if (exam) {
    const rows = await db
      .select({
        skillId: skillsTable.id,
        name: skillsTable.name,
        pKnown: mastery.pKnown,
        attempts: mastery.attempts,
      })
      .from(skillsTable)
      .leftJoin(mastery, eq(mastery.skillId, skillsTable.id))
    plan = {
      examTitle: exam.title,
      ...examCountdownPlan(
        exam.date,
        rows.map((r) => ({
          skillId: r.skillId,
          name: r.name,
          pKnown: r.pKnown ?? 0.1,
          attempts: r.attempts ?? 0,
        })),
      ),
    }
  }
  write('exam.json', { exam: exam ?? null, plan })

  console.log(
    [
      `courses: ${catalog.length}`,
      `curriculum: ${trackRows.length} tracks, ${courseRows.length} courses, ${lessonRows.length} lessons`,
      `skills: ${skillOut.length}, leeches ${leechRows.length}`,
      `exam: ${exam ? `${exam.title} on ${exam.date}` : 'none'}`,
    ].join('\n'),
  )
}

void main()
