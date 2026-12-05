/**
 * One export of everything a learner has (spec LMS-203, LMS-204, LMS-202 rule 5). A copy, not a
 * transfer: the learner's records stay where they are. The file is Markdown, readable in any text
 * editor without the app, and it states inside itself what it holds and what it leaves out and why.
 * The renderer is pure. It takes records the caller already read for the signed-in learner, so no
 * function here takes another person's id.
 */

export interface ExportSubmission {
  assignmentTitle: string
  reference: string
  versionNo: number
  submittedAt: number
  text: string | null
  files: { name: string; bytes: number }[]
  removedFromCourse: boolean
  feedback: { total: number | null; overallNote: string; releasedAt: number } | null
  corrections: { previousTotal: number; newTotal: number; reason: string; at: number }[]
}

export interface ExportCourse {
  courseTitle: string
  enrolment: 'active' | 'left' | 'requested' | 'none'
  /** A course whose retention window is over: only the fact is listed, no work. */
  expired: boolean
  submissions: ExportSubmission[]
  certificate: { code: string; issuedAt: string } | null
}

export interface LearnerExportInput {
  generatedAt: number
  courses: ExportCourse[]
}

/** What the file leaves out, and the reason, as written inside the file (LMS-203 rule 3). */
export const EXPORT_EXCLUSIONS: { what: string; why: string }[] = [
  {
    what: "A classmate's submissions and work",
    why: 'Shared work stays with the person who made it.',
  },
  { what: "A teacher's private notes", why: 'They belong to the teacher, not to your record.' },
  {
    what: 'Discussion posts written by other people',
    why: 'They belong to their authors. Your own posts are not part of this release.',
  },
  {
    what: 'Feedback and marks not yet released to you',
    why: 'A teacher has not shared them with you yet.',
  },
  {
    what: 'Course lessons and media',
    why: 'Lesson text is not in this file, and media is never embedded. Use the course export for lessons.',
  },
  {
    what: 'Work from courses whose record window is over',
    why: 'The window ended, so the work is no longer kept. The course is listed so you know.',
  },
]

export const EXPORT_FORMAT_NOTE =
  'A Markdown text file (.md). It opens in any text editor and needs no app.'

export const EXPORT_COPY_NOTE =
  'This is a copy. Your account keeps everything after you export it, and nothing is transferred or removed.'

const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10)

/** A safe file name for the download, with no path or control characters. */
export function exportFileName(generatedAt: number): string {
  return `learning-hub-my-record-${iso(generatedAt)}.md`
}

function fence(text: string): string {
  // A block that cannot be closed early by a line of backticks inside the learner's own text.
  const longest = Math.max(0, ...(text.match(/`+/g) ?? []).map((m) => m.length))
  const f = '`'.repeat(Math.max(3, longest + 1))
  return `${f}text\n${text}\n${f}`
}

export function renderLearnerExport(input: LearnerExportInput): string {
  const out: string[] = []
  out.push('# My record', '')
  out.push(`Made on ${iso(input.generatedAt)}.`, '')
  out.push(EXPORT_COPY_NOTE, '')
  out.push(`Format: ${EXPORT_FORMAT_NOTE}`, '')
  out.push(
    'Language: each piece of your own work is kept in the language you wrote it in. Section headings are in English.',
    '',
  )
  out.push('## What this file leaves out, and why', '')
  for (const e of EXPORT_EXCLUSIONS) out.push(`- ${e.what}: ${e.why}`)
  out.push('')
  out.push('## Courses', '')
  if (input.courses.length === 0) out.push('You have no courses on record.', '')
  for (const c of input.courses) {
    out.push(`### ${c.courseTitle}`, '')
    out.push(`- Enrolment: ${c.enrolment}`)
    if (c.expired) {
      out.push('- The record window for this course is over, so your work is not kept or listed.')
      out.push('')
      continue
    }
    out.push(
      c.certificate
        ? `- Certificate: ${c.certificate.code}, issued ${iso(Date.parse(c.certificate.issuedAt))}`
        : '- Certificate: none',
    )
    out.push(`- Submissions: ${c.submissions.length}`, '')
    for (const s of c.submissions) {
      out.push(`#### ${s.assignmentTitle} (version ${s.versionNo}, ${s.reference})`, '')
      out.push(`Submitted ${iso(s.submittedAt)}.`)
      if (s.removedFromCourse) {
        out.push('A teacher removed this from the course view. Your copy is kept here.')
      }
      out.push('')
      if (s.text) out.push(fence(s.text), '')
      if (s.files.length) {
        out.push('Files, named only. The file contents are not embedded:')
        for (const f of s.files) out.push(`- ${f.name} (${f.bytes} bytes)`)
        out.push('')
      }
      if (s.feedback) {
        out.push(
          `Released feedback (${iso(s.feedback.releasedAt)}): mark ${s.feedback.total ?? 'none given'}.`,
        )
        if (s.feedback.overallNote) out.push('', fence(s.feedback.overallNote))
        out.push('')
        for (const k of s.corrections) {
          out.push(
            `- Mark changed from ${k.previousTotal} to ${k.newTotal} on ${iso(k.at)}: ${k.reason}`,
          )
        }
        if (s.corrections.length) out.push('')
      } else {
        out.push('No feedback has been released for this submission.', '')
      }
    }
  }
  return `${out
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trimEnd()}\n`
}
