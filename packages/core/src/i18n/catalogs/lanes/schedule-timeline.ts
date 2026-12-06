/**
 * Message keys for the schedule timeline (apps/web/app/schedule/page.tsx): the words the 30-day
 * timeline itself paints. Add this file's keys here, in both locales, and nowhere else.
 *
 * `{day}` arrives already written in the reader's language (`dayLabelIn` in the page), so the
 * weekday named inside the sentence and the language of the sentence agree.
 *
 * Left English on purpose: the tray's copy and the row text (they are the page's visible words and
 * move here when the page's copy does, not with this lane).
 */
export const en: Record<string, string> = {
  'scheduleTimeline.dropHint':
    '{day} — drop or press Enter on a selected task to schedule it here',
}
