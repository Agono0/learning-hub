/**
 * Supervisor tools for adult owners in young members mode (COL-902).
 * Owners see reports first, can remove comments, and never read private study records.
 */

export interface ReportedItem {
  id: string
  reportedAt: number
}

/** Reported items come first, then the rest, each in time order. */
export function ownerQueue<T extends { id: string }>(
  items: readonly T[],
  reportedIds: ReadonlySet<string>,
  timeOf: (item: T) => number,
): T[] {
  return [...items].sort((a, b) => {
    const ra = reportedIds.has(a.id) ? 0 : 1
    const rb = reportedIds.has(b.id) ? 0 : 1
    if (ra !== rb) return ra - rb
    return timeOf(a) - timeOf(b)
  })
}

export function canRemoveComment(actorRole: string): boolean {
  return actorRole === 'owner'
}

export interface StudyRecord {
  ownerId: string
  private: boolean
}

/** Private study records are visible to their learner only, even to owners. */
export function canReadStudyRecord(record: StudyRecord, viewer: { id: string }): boolean {
  if (!record.private) return false
  return record.ownerId === viewer.id
}

export interface QuietWindow {
  startHour: number
  endHour: number
}

export function validQuietWindow(w: QuietWindow): boolean {
  return Number.isInteger(w.startHour) && Number.isInteger(w.endHour) &&
    w.startHour >= 0 && w.startHour <= 23 && w.endHour >= 0 && w.endHour <= 23 &&
    w.startHour !== w.endHour
}

/** A quiet window may cross midnight, such as 21 to 7. */
export function inQuietWindow(hour: number, w: QuietWindow): boolean {
  if (w.startHour < w.endHour) return hour >= w.startHour && hour < w.endHour
  return hour >= w.startHour || hour < w.endHour
}

export interface OwnerActionEntry {
  actorId: string
  action: string
  at: number
}

/** Every owner action is recorded (HIS-220). */
export function recordOwnerAction(actorId: string, action: string, at: number): OwnerActionEntry {
  return { actorId, action, at }
}
