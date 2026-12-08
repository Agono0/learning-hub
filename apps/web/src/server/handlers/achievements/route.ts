import { eventBus } from '@learning-hub/core/events'
import { evaluateAndUnlockAchievements } from '@learning-hub/db/repos/quests'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

/** GET /api/achievements — catalog with live unlock check from real aggregates. */
export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const workspaceId = writeScope(principal).workspaceId
  // The mastery figure is the caller's own (#7072), never the workspace's blended rows on an install
  // where several people have graded.
  const { catalog, stats, newlyUnlocked } = evaluateAndUnlockAchievements({
    workspaceId,
    learnerId: principal.actorId,
  })

  for (const key of newlyUnlocked) {
    // Fact after the write: the badge is unlocked (listeners: plugins, sounds…).
    eventBus.emit('achievement.unlocked', { achievementId: key })
  }

  return Response.json({ catalog, stats, newlyUnlocked })
})
