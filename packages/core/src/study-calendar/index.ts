/**
 * The study calendar: what one day holds, in the learner's own day.
 *
 * The pieces are pure and composed in one place so a surface cannot show a day
 * that disagrees with itself:
 * - `days` answers "which day is this?" in a named zone with a day-start hour.
 * - `blocks` turns a task that carries a time into a session and finds the pairs
 *   that collide.
 * - `status` says whether a session is done, running, missed or still to come.
 * - `calendar` composes the three with the cards due on each day.
 *
 * The caller passes the instant, the zone and the day-start hour; nothing here
 * reads a clock or a stored setting.
 */
export * from './days'
export * from './blocks'
export * from './status'
export * from './calendar'
export * from './move'
export * from './backlog'
