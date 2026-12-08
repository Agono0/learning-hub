/**
 * /api/curriculum/skills — GET the skill tree with mastery + DAG unlock states,
 * plus the weakness radar and learning-path recommendations.
 */
import { and, eq, gte, sql } from 'drizzle-orm'
import { db } from '@learning-hub/db/client'
import { LEECH_LAPSE_THRESHOLD } from '@learning-hub/core/doctor'
import { cardPreviewText } from '@learning-hub/core/cards'
import {
  masteryLevel,
  recommendNextSkills,
  unlockedSkills,
  type MasteryInput,
} from '@learning-hub/core/curriculum/pedagogy'
import { weaknessRadar } from '@learning-hub/core/weakness'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'
import { inCurriculumWorkspace } from '@learning-hub/db/repos/curriculum-scope'
import { masteryForLearner } from '@learning-hub/db/repos/mastery-scope'
import { notUndoneReview } from '@learning-hub/db/repos/cards'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

const WEEK_MS = 7 * 86_400_000

export const GET = withRoute(async (req: Request) => {
  // The catalog, the prereq edges and the mastery table are the caller's own: each read carries the
  // workspace the principal is working in, so a second workspace's skills stay out of this page.
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const workspaceId = writeScope(principal).workspaceId
  const { cards, revlog } = await import('@learning-hub/db/schema/01-content')
  const { skills, skillEdges } = await import('@learning-hub/db/schema/04-curriculum')
  // Two independent reads, started together, each carrying only the columns this page renders.
  const [skillRows, edgeRows] = await Promise.all([
    db
      .select({
        id: skills.id,
        name: skills.name,
        description: skills.description,
        trackId: skills.trackId,
      })
      .from(skills)
      .where(inCurriculumWorkspace(skills.workspaceId, workspaceId)),
    db
      .select({ fromSkillId: skillEdges.fromSkillId, toSkillId: skillEdges.toSkillId })
      .from(skillEdges)
      .where(inCurriculumWorkspace(skillEdges.workspaceId, workspaceId)),
  ])
  // The mastery on this page is the caller's own (#7072): a row that names nobody is the blended one
  // written before the column existed, and it is read only on an install that holds one seat, where
  // it is that person's own history. Reading every row in the workspace would put one member's
  // competence on another member's skills page, and a Map keyed on the skill keeps whichever came last.
  const masteryRows = [...masteryForLearner(db, workspaceId, principal.actorId).values()]
  const masteryInputs = masteryRows.map((m): MasteryInput => ({
    skillId: m.skillId,
    pKnown: m.pKnown,
    attempts: m.attempts,
  }))
  const pBySkill = new Map(masteryRows.map((m) => [m.skillId, m]))
  const unlocked = unlockedSkills(skillRows, edgeRows, masteryInputs)
  const out = skillRows.map((s) => {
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

  // weakness radar: weakest skills + leeches + confident-wrong count
  // #8234: the two card numbers carry the same scopes the weakness-history snapshot records - the
  // leeches are the workspace's cards, the confident-wrong count is this caller's own reviews. Both
  // were the whole install's here, so a member's radar read every workspace's leeches and every
  // seat's misses as their own weakness, and the snapshot beside it then recorded those numbers.
  const leechRows = await db
    .select({ id: cards.id, lapses: cards.lapses, type: cards.type, content: cards.content })
    .from(cards)
    // One leech threshold for every surface (spec 46.06 MTC-605): the same constant weakness-v2 uses.
    .where(
      and(
        gte(cards.lapses, LEECH_LAPSE_THRESHOLD),
        inCurriculumWorkspace(cards.workspaceId, workspaceId),
      ),
    )
    .limit(10)
  const [overconfident] = await db
    .select({ n: sql<number>`count(distinct ${revlog.cardId})` })
    .from(revlog)
    .where(
      and(
        eq(revlog.confidence, 1),
        eq(revlog.rating, 1),
        eq(revlog.actorId, principal.actorId),
        inCurriculumWorkspace(revlog.workspaceId, workspaceId),
        gte(revlog.reviewedAt, new Date(Date.now() - 4 * WEEK_MS).toISOString()),
        notUndoneReview(revlog.id),
      ),
    )
  const radar = weaknessRadar({
    skills: out.map((s) => ({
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

  // learning-path recommendations: unlocked, unmastered, most-downstream first
  const recommendations = recommendNextSkills(skillRows, edgeRows, masteryInputs)

  return Response.json({ skills: out, edges: edgeRows, radar, recommendations })
})
