/**
 * The syllabus as plain text (spec 20/21, LMS-208). Pure logic: no I/O, no clock, no access
 * decision. For places that take text and no markup: a message, a terminal, a reader that should
 * not be handed table layout.
 */

import type { CourseOutline, OutlineFinding } from './outline'

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`

export function outlineToPlainText(
  outline: CourseOutline,
  findings: OutlineFinding[] = [],
): string {
  const lines: string[] = [
    outline.title,
    `${plural(outline.moduleCount, 'module')}, ${plural(outline.lessonCount, 'lesson')}, ${plural(outline.cardCount, 'card')}, about ${outline.estMinutes} minutes.`,
    '',
  ]
  for (const module of outline.modules) {
    lines.push(`${module.position}. ${module.title}`)
    for (const lesson of module.lessons) {
      const bits = [`${plural(lesson.cardCount, 'card')}`]
      if (lesson.estMinutes) bits.push(`about ${lesson.estMinutes} min`)
      if (lesson.locked) bits.push('not open yet')
      lines.push(`   ${lesson.position}. ${lesson.title} (${bits.join(', ')})`)
    }
    lines.push('')
  }
  if (findings.length > 0) {
    lines.push('Checks')
    for (const finding of findings) lines.push(`   ${finding.severity}: ${finding.message}`)
  }
  return lines.join('\n')
}
