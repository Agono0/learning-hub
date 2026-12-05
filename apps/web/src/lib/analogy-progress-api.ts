/**
 * Client side of /api/analogy-progress (spec 39 file 08, APT-801).
 *
 * The studios call these to restore a suite snapshot on mount and to save it
 * as the learner works. Same-origin cookies carry the owner; nothing here ever
 * sends an owner, actorId or learnerId, because the route takes identity from
 * the session only.
 */
export interface AnalogyProgressSnapshot {
  suiteId: string
  surface: 'analogy' | 'apprenticeship'
  stage: number
  traceId: string | null
  principleIds: string[]
  answers: Record<string, string>
  analogyScore: number | null
  apprenticeshipScore: number | null
  updatedAt: string
}

export interface AnalogyProgressSave {
  suiteId: string
  surface: 'analogy' | 'apprenticeship'
  stage?: number
  traceId?: string | null
  principleIds?: string[]
  answers?: Record<string, string>
  analogyScore?: number | null
  apprenticeshipScore?: number | null
}

export async function loadAnalogyProgress(
  suiteId: string,
): Promise<AnalogyProgressSnapshot | null> {
  const res = await fetch(`/api/analogy-progress?suiteId=${encodeURIComponent(suiteId)}`, {
    credentials: 'same-origin',
    headers: { accept: 'application/json' },
  })
  if (!res.ok) return null
  const body = (await res.json()) as { progress?: AnalogyProgressSnapshot | null }
  return body.progress ?? null
}

export async function saveAnalogyProgress(
  snapshot: AnalogyProgressSave,
): Promise<AnalogyProgressSnapshot | null> {
  const res = await fetch('/api/analogy-progress', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(snapshot),
  })
  if (!res.ok) return null
  const body = (await res.json()) as { progress?: AnalogyProgressSnapshot | null }
  return body.progress ?? null
}
