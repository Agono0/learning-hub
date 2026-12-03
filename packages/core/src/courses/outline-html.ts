/**
 * A printable syllabus (spec 20/21, LMS-208). Pure logic: no I/O, no clock, no access decision.
 * The same outline the page and the Markdown export read becomes a single standalone document, so
 * what an author prints or sends is what the course actually says. Every piece of course text is
 * escaped: a lesson title is data, never markup.
 */

import type { CourseOutline, OutlineFinding } from './outline'

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`

/**
 * Renders the outline as one HTML document with its styles inline, so it prints from any browser
 * and needs no network. Findings are included when they are passed in, labelled by severity.
 */
export function outlineToHtml(outline: CourseOutline, findings: OutlineFinding[] = []): string {
  const modules = outline.modules
    .map((module) => {
      const lessons = module.lessons
        .map((lesson) => {
          const meta = [
            plural(lesson.cardCount, 'card'),
            lesson.estMinutes ? `about ${lesson.estMinutes} min` : null,
            lesson.locked ? 'not open yet' : null,
          ]
            .filter(Boolean)
            .join(' · ')
          return `        <li class="lesson"><span class="num">${lesson.position}.</span> <span class="title">${escapeHtml(lesson.title)}</span> <span class="meta">${escapeHtml(meta)}</span></li>`
        })
        .join('\n')
      return `    <section class="module">
      <h2>${module.position}. ${escapeHtml(module.title)}</h2>
      <p class="module-meta">${escapeHtml(
        `${plural(module.lessonCount, 'lesson')} · ${plural(module.cardCount, 'card')} · about ${module.estMinutes} min`,
      )}</p>
      <ol class="lessons">
${lessons}
      </ol>
    </section>`
    })
    .join('\n')

  const checks =
    findings.length === 0
      ? ''
      : `
    <section class="checks">
      <h2>Outline checks</h2>
      <ul>
${findings
  .map(
    (finding) =>
      `        <li class="${escapeHtml(finding.severity)}">${escapeHtml(finding.severity)}: ${escapeHtml(finding.message)}</li>`,
  )
  .join('\n')}
      </ul>
    </section>`

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(outline.title)}</title>
    <style>
      :root { color-scheme: light; }
      body { font: 15px/1.5 system-ui, sans-serif; margin: 2rem auto; max-width: 46rem; padding: 0 1rem; color: #1a1a1a; }
      h1 { font-size: 1.6rem; margin: 0 0 .25rem; }
      h2 { font-size: 1.05rem; margin: 1.5rem 0 .25rem; }
      .summary, .module-meta { color: #555; font-size: .9rem; margin: 0; }
      ol.lessons { margin: .25rem 0 0; padding-inline-start: 1.25rem; }
      li.lesson { margin: .15rem 0; }
      .num { color: #777; }
      .meta { color: #666; font-size: .85rem; }
      .checks ul { padding-inline-start: 1.25rem; }
      .checks .blocking { color: #a30000; }
      .checks .warning { color: #8a5a00; }
      .checks .note { color: #555; }
      @media print { body { margin: 0; max-width: none; } }
    </style>
  </head>
  <body>
    <header>
      <h1>${escapeHtml(outline.title)}</h1>
      <p class="summary">${escapeHtml(
        `${plural(outline.moduleCount, 'module')} · ${plural(outline.lessonCount, 'lesson')} · ${plural(outline.cardCount, 'card')} · about ${outline.estMinutes} min`,
      )}</p>
    </header>
${modules}${checks}
  </body>
</html>
`
}
