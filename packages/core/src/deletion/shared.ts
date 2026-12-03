/**
 * A deletion that touches other people's records (spec 22.17, REL-1904).
 *
 * Content the person shared to a group stays in the group and is attributed to a replaced identifier
 * (rule 1). A course with co-authors transfers to the earliest co-author, and a course with no
 * co-author is unpublished rather than deleted while learners are enrolled (rule 2). A group the
 * person leads transfers to a co-leader, and a group with no co-leader closes with a stated notice
 * (rule 3). Messages are deleted and their replies show a deleted marker (rule 4). A plan share is
 * withdrawn while a viewer's own copy stays theirs (rule 5). A certificate stays with its snapshot as
 * it was at issue (rule 6). Every one of these is a line on the request screen before confirmation
 * (rule 7).
 */

export interface CourseOwnership {
  readonly courseId: string
  readonly ownerId: string
  /** Co-authors in the order they joined; the earliest one takes the course. */
  readonly coAuthors: readonly string[]
  readonly learnersEnrolled: number
}

export interface CourseOutcome {
  readonly courseId: string
  readonly action: 'transfer' | 'unpublish' | 'delete'
  readonly newOwnerId?: string
  readonly line: string
}

/** Rule 2: transfer to the earliest co-author, or unpublish while learners are enrolled. */
export function courseAfterDeletion(course: CourseOwnership, ownerId: string): CourseOutcome {
  if (course.ownerId !== ownerId) {
    return { courseId: course.courseId, action: 'delete', line: 'Not owned by this account.' }
  }
  const next = course.coAuthors[0]
  if (next) {
    return {
      courseId: course.courseId,
      action: 'transfer',
      newOwnerId: next,
      line: 'The course stays published and moves to its earliest co-author.',
    }
  }
  if (course.learnersEnrolled > 0) {
    return {
      courseId: course.courseId,
      action: 'unpublish',
      line: 'The course is unpublished rather than deleted, because learners are enrolled.',
    }
  }
  return { courseId: course.courseId, action: 'delete', line: 'The course is deleted.' }
}

export interface GroupOwnership {
  readonly groupId: string
  readonly leaderId: string
  readonly coLeaders: readonly string[]
  readonly memberCount: number
}

export interface GroupOutcome {
  readonly groupId: string
  readonly action: 'transfer' | 'close'
  readonly newLeaderId?: string
  readonly notice?: string
}

/** Rule 3: transfer leadership, or close with a notice to members. */
export function groupAfterDeletion(group: GroupOwnership, ownerId: string): GroupOutcome {
  if (group.leaderId !== ownerId) return { groupId: group.groupId, action: 'close' }
  const next = group.coLeaders[0]
  if (next) return { groupId: group.groupId, action: 'transfer', newLeaderId: next }
  return {
    groupId: group.groupId,
    action: 'close',
    notice: `This group is closing because its leader deleted their account. ${group.memberCount} members were told.`,
  }
}

export interface SharedThingsInput {
  readonly sharedContentCount: number
  readonly courses: readonly CourseOwnership[]
  readonly groups: readonly GroupOwnership[]
  readonly planShareCount: number
  readonly certificateCount: number
}

/** Rule 7: the lines the request screen shows before confirmation. */
export function sharedThingsLines(input: SharedThingsInput, ownerId: string): readonly string[] {
  const lines: string[] = []
  if (input.sharedContentCount > 0) {
    lines.push(
      `${input.sharedContentCount} items you shared stay in their group under a replaced identifier.`,
    )
  }
  for (const course of input.courses) lines.push(courseAfterDeletion(course, ownerId).line)
  for (const group of input.groups) {
    const outcome = groupAfterDeletion(group, ownerId)
    lines.push(
      outcome.action === 'transfer'
        ? 'A group you lead moves to its co-leader.'
        : (outcome.notice ?? 'A group you lead closes.'),
    )
  }
  if (input.planShareCount > 0) {
    lines.push(
      `${input.planShareCount} plan shares are withdrawn; a viewer's own copy stays theirs.`,
    )
  }
  if (input.certificateCount > 0) {
    lines.push(
      `${input.certificateCount} certificates stay with their course, keeping your name as it was at issue.`,
    )
  }
  return lines
}
