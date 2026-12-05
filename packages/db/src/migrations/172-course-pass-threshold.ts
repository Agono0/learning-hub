import type { Migration } from './runner'

/**
 * Slot 172 (lane L9 block 166 to 185). A mark that feeds completion (LMS-156): the course scale
 * gains a pass threshold, which is one of its band edges. No threshold means no mark-based
 * completion, and a passed mark feeds the audit without writing a certificate.
 */
export const coursePassThresholdMigration: Migration = {
  id: 172,
  name: 'course-pass-threshold',
  up(ctx) {
    ctx.addColumn('course_scales', 'pass_threshold', 'INTEGER')
  },
}
