/**
 * LMS-070 — a course as a folder: one manifest and one Markdown file per lesson.
 *
 * The single-document import (`parseCurriculum`) takes one pasted document. A bundle is the other
 * shape authors actually have on disk: a `manifest.json` naming the course, its units in order and
 * the lesson file for each unit, plus one Markdown file per lesson. This module reads that folder
 * and never writes anything: the caller previews the result, and only a confirmed commit imports.
 *
 * Rules the reader enforces (spec 20.6, LMS-070):
 *  - 1. The manifest is `manifest.json`: `{ course: {...}, units: [{ title, lessons: [file…] }] }`.
 *       Unit order and lesson order are the manifest's order, never the filesystem's.
 *  - 2. The preview lists every unit and lesson with counts; nothing is written here at all.
 *  - 3. A file the manifest names but the bundle does not contain stops the read and is named.
 *  - 4. A file the manifest does not name is ignored and listed as skipped.
 *  - 5. Imported lessons arrive as drafts — the route never publishes, whatever the bundle says.
 *  - 6. One course document comes out of the read, so the caller's import is one transaction.
 *  - 7. The cap is 500 lessons and 20 MB; a larger bundle is refused with the cap named.
 *  - 8. Lesson front matter may set a title and a duration; every other key is ignored and listed.
 *
 * The output is a validated LHCF course, through the same `validateLhcf` the single-document
 * import uses, so a bundle can never produce a course the editor could not have produced.
 */
import { z } from 'zod'
import { parseYamlSafe } from './markdown'
import { slugify, uniqueSlugger } from './slug'
import { validateLhcf, type Issue } from './validate'
import type { Fix } from './normalize'
import type { LhcfCourse } from './schema'

/** The one file name a bundle must contain. */
export const BUNDLE_MANIFEST_NAME = 'manifest.json'
/** Hard caps (spec values, proposal): 500 lessons and 20 MB of bundle text. */
export const BUNDLE_MAX_LESSONS = 500
export const BUNDLE_MAX_BYTES = 20 * 1024 * 1024
/** Theory bodies are chunked to the LHCF section limit rather than refused. */
const THEORY_CHUNK_CHARS = 18_000
const THEORY_MAX_SECTIONS = 30
/** The "Objective: …" line the Markdown convention already uses (see `markdown.ts`). */
const OBJECTIVE_LINE =
  /^\s*(?:>\s*)?(?:\*\*|__)?(?:objective|goal|learning objective)(?:\*\*|__)?\s*:\s*(?:\*\*|__)?\s*(.+)$/im

/** One file of the bundle, as the caller read it. `name` is the path inside the bundle. */
export interface BundleFile {
  name: string
  text: string
}

/** One lesson as the preview lists it. */
export interface BundleLessonPreview {
  file: string
  slug: string
  title: string
  estMinutes: number | null
  /** Front-matter keys this lesson carries that the reader ignored (rule 8). */
  ignoredFrontMatter: string[]
}

/** One unit as the preview lists it. */
export interface BundleUnitPreview {
  title: string
  lessons: BundleLessonPreview[]
}

/** What the author sees before anything is created (rule 2). */
export interface CourseBundlePreview {
  manifestName: string
  slug: string
  title: string
  unitCount: number
  lessonCount: number
  /** UTF-8 bytes of the whole bundle, the figure the cap is checked against. */
  bytes: number
  units: BundleUnitPreview[]
  /** Files the bundle carries that the manifest does not name (rule 4). */
  skippedFiles: string[]
  /** Union of the ignored front-matter keys, sorted, so the author sees the whole picture. */
  ignoredFrontMatter: string[]
}

/** An error with the file it came from, when the problem is one file's. */
export interface BundleIssue extends Issue {
  file?: string
}

export type BundleParseResult =
  | { ok: true; course: LhcfCourse; preview: CourseBundlePreview; warnings: Issue[]; fixes: Fix[] }
  | { ok: false; errors: BundleIssue[]; warnings: Issue[]; fixes: Fix[] }

const courseMetaSchema = z.object({
  title: z.string().trim().min(1).max(200),
  slug: z.string().trim().max(80).optional(),
  subtitle: z.string().trim().max(300).optional(),
  description: z.string().trim().max(8000).optional(),
  emoji: z.string().trim().max(8).optional(),
  level: z.enum(['beginner', 'intermediate', 'advanced']).optional(),
  language: z.string().trim().max(20).optional(),
  track: z.string().trim().min(1).max(120).optional(),
  estHours: z.number().min(0).max(2000).optional(),
  author: z.string().trim().max(200).optional(),
  version: z.string().trim().max(40).optional(),
  generatedBy: z.string().trim().max(200).optional(),
  outcomes: z.array(z.string().trim().min(1).max(300)).max(20).optional(),
  prerequisites: z.array(z.string().trim().min(1).max(300)).max(20).optional(),
  audience: z.string().trim().max(500).optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
})

const manifestSchema = z.object({
  course: courseMetaSchema,
  units: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(200),
        slug: z.string().trim().max(80).optional(),
        description: z.string().trim().max(4000).optional(),
        lessons: z.array(z.string().trim().min(1).max(260)).min(1).max(60),
      }),
    )
    .min(1)
    .max(50),
})

const FRONT_MATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/

/** Bundle paths are compared without a leading `./` and with one separator. */
function normalizeName(name: string): string {
  return name.replace(/\\/g, '/').replace(/^\.\//, '').trim()
}

function byteLength(text: string): number {
  return new TextEncoder().encode(text).length
}

/** The lesson title a file falls back to: `03-what-is-a-variable.md` → `what is a variable`. */
function titleFromFileName(file: string): string {
  const base = file.split('/').pop() ?? file
  const stem = base.replace(/\.(md|markdown|mdx)$/i, '').replace(/^[\d._-]+/, '')
  const words = stem.replace(/[-_]+/g, ' ').trim()
  return words || base
}

/** Split a lesson body into theory sections the LHCF schema accepts. */
function theorySections(body: string): { heading?: string; body: string }[] {
  const sections: { heading?: string; body: string }[] = []
  let rest = body.trim()
  while (rest.length > THEORY_CHUNK_CHARS) {
    const cut = rest.lastIndexOf('\n\n', THEORY_CHUNK_CHARS)
    const at = cut > 0 ? cut : THEORY_CHUNK_CHARS
    sections.push({ body: rest.slice(0, at).trim() })
    rest = rest.slice(at).trim()
  }
  if (rest) sections.push({ body: rest })
  return sections
}

/** Front matter: title and duration are honoured, everything else is reported (rule 8). */
function readLessonFile(
  file: string,
  text: string,
  slugFor: (wanted: string) => string,
): { lesson: Record<string, unknown>; ignored: string[] } | { error: BundleIssue } {
  let data: Record<string, unknown> = {}
  let body = text
  const fm = FRONT_MATTER.exec(text)
  if (fm) {
    let parsed: unknown
    try {
      parsed = parseYamlSafe(fm[1] ?? '')
    } catch (err) {
      const message = err instanceof Error ? err.message.split('\n')[0]! : String(err)
      return { error: { file, path: '', message: `front matter is not valid YAML: ${message}` } }
    }
    if (parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)) {
      data = parsed as Record<string, unknown>
    } else if (parsed !== null && parsed !== undefined) {
      return { error: { file, path: '', message: 'front matter must be a set of keys and values' } }
    }
    body = text.slice(fm[0].length)
  }

  const ignored = Object.keys(data)
    .filter((key) => !['title', 'estMinutes', 'duration', 'minutes'].includes(key))
    .sort()

  const rawTitle = typeof data.title === 'string' ? data.title.trim() : ''
  const heading = /^#\s+(.+)$/m.exec(body)?.[1]?.trim()
  const title = rawTitle || heading || titleFromFileName(file)

  const rawMinutes = data.estMinutes ?? data.duration ?? data.minutes
  let estMinutes: number | undefined
  if (rawMinutes !== undefined && rawMinutes !== null) {
    const n = typeof rawMinutes === 'string' ? Number(rawMinutes.trim()) : rawMinutes
    if (typeof n !== 'number' || !Number.isFinite(n) || n <= 0 || n > 600) {
      return {
        error: {
          file,
          path: '',
          message: 'duration must be a whole number of minutes between 1 and 600',
        },
      }
    }
    estMinutes = Math.round(n)
  }

  const sections = theorySections(body)
  if (!sections.length) {
    return { error: { file, path: '', message: 'the lesson file has no content' } }
  }
  if (sections.length > THEORY_MAX_SECTIONS) {
    return {
      error: {
        file,
        path: '',
        message: `the lesson file is too long: split it into at most ${THEORY_MAX_SECTIONS} sections`,
      },
    }
  }

  const objective = OBJECTIVE_LINE.exec(body)?.[1]
    ?.replace(/(\*\*|__)\s*$/, '')
    .trim()

  return {
    lesson: {
      slug: slugFor(title),
      title,
      ...(objective ? { objective } : {}),
      ...(estMinutes ? { estMinutes } : {}),
      theory: sections,
    },
    ignored,
  }
}

/**
 * Read a bundle folder into one validated course, or say exactly what is wrong.
 *
 * Never throws and never writes: a missing manifest, a named-but-absent file, bad front matter and
 * a bundle over the caps all come back as `ok: false` with the file named.
 */
export function parseCourseBundle(files: readonly BundleFile[]): BundleParseResult {
  const byName = new Map<string, BundleFile>()
  let bytes = 0
  for (const file of files) {
    const name = normalizeName(file.name)
    if (!name) continue
    byName.set(name, { name, text: file.text })
    bytes += byteLength(file.text)
  }

  if (bytes > BUNDLE_MAX_BYTES) {
    return {
      ok: false,
      errors: [
        {
          path: '',
          message: `the bundle is ${Math.round(bytes / (1024 * 1024))} MB, over the ${BUNDLE_MAX_BYTES / (1024 * 1024)} MB cap`,
        },
      ],
      warnings: [],
      fixes: [],
    }
  }

  const manifestFile =
    byName.get(BUNDLE_MANIFEST_NAME) ??
    [...byName.values()].find((f) => f.name.toLowerCase() === BUNDLE_MANIFEST_NAME)
  if (!manifestFile) {
    return {
      ok: false,
      errors: [
        {
          file: BUNDLE_MANIFEST_NAME,
          path: '',
          message: `the bundle has no ${BUNDLE_MANIFEST_NAME}: it names the course, its units and the lesson files`,
        },
      ],
      warnings: [],
      fixes: [],
    }
  }

  let rawManifest: unknown
  try {
    rawManifest = JSON.parse(manifestFile.text)
  } catch (err) {
    const message = err instanceof Error ? err.message.split('\n')[0]! : String(err)
    return {
      ok: false,
      errors: [
        {
          file: manifestFile.name,
          path: '',
          message: `${BUNDLE_MANIFEST_NAME} is not valid JSON: ${message}`,
        },
      ],
      warnings: [],
      fixes: [],
    }
  }

  const manifest = manifestSchema.safeParse(rawManifest)
  if (!manifest.success) {
    return {
      ok: false,
      errors: manifest.error.issues.map((issue) => ({
        file: manifestFile.name,
        path: issue.path.map(String).join('.'),
        message: issue.message,
      })),
      warnings: [],
      fixes: [],
    }
  }

  const lessonTotal = manifest.data.units.reduce((n, u) => n + u.lessons.length, 0)
  if (lessonTotal > BUNDLE_MAX_LESSONS) {
    return {
      ok: false,
      errors: [
        {
          file: manifestFile.name,
          path: 'units',
          message: `the bundle has ${lessonTotal} lessons, over the cap of ${BUNDLE_MAX_LESSONS}`,
        },
      ],
      warnings: [],
      fixes: [],
    }
  }

  // Rule 3: every file the manifest names must exist, and all of the missing ones are named at once.
  const named = new Set<string>()
  const missing: BundleIssue[] = []
  manifest.data.units.forEach((unit, u) => {
    unit.lessons.forEach((file, l) => {
      const name = normalizeName(file)
      named.add(name)
      if (!byName.has(name)) {
        missing.push({
          file: name,
          path: `units[${u}].lessons[${l}]`,
          message: `"${name}" is named in ${BUNDLE_MANIFEST_NAME} but is not in the bundle`,
        })
      }
    })
  })
  if (missing.length) return { ok: false, errors: missing, warnings: [], fixes: [] }

  // Rule 4: files the manifest does not name are skipped, not imported.
  const skippedFiles = [...byName.keys()]
    .filter((name) => name !== manifestFile.name && !named.has(name))
    .sort()

  const moduleSlugger = uniqueSlugger()
  const lessonSlugger = uniqueSlugger()
  const ignoredKeys = new Set<string>()
  const modules: Record<string, unknown>[] = []
  const previewUnits: BundleUnitPreview[] = []
  const errors: BundleIssue[] = []

  manifest.data.units.forEach((unit, u) => {
    const lessons: Record<string, unknown>[] = []
    const previewLessons: BundleLessonPreview[] = []
    unit.lessons.forEach((file, l) => {
      const name = normalizeName(file)
      const read = readLessonFile(name, byName.get(name)!.text, lessonSlugger)
      if ('error' in read) {
        errors.push({ ...read.error, path: `units[${u}].lessons[${l}]` })
        return
      }
      for (const key of read.ignored) ignoredKeys.add(key)
      lessons.push(read.lesson)
      previewLessons.push({
        file: name,
        slug: String(read.lesson.slug),
        title: String(read.lesson.title),
        estMinutes: (read.lesson.estMinutes as number | undefined) ?? null,
        ignoredFrontMatter: read.ignored,
      })
    })
    modules.push({
      slug: moduleSlugger(unit.slug ? slugify(unit.slug) : slugify(unit.title)),
      title: unit.title,
      ...(unit.description ? { description: unit.description } : {}),
      lessons,
    })
    previewUnits.push({ title: unit.title, lessons: previewLessons })
  })

  if (errors.length) return { ok: false, errors, warnings: [], fixes: [] }

  const meta = manifest.data.course
  const raw: Record<string, unknown> = {
    lhcf: 1,
    slug: meta.slug ? slugify(meta.slug) : slugify(meta.title),
    title: meta.title,
    ...(meta.subtitle ? { subtitle: meta.subtitle } : {}),
    ...(meta.description ? { description: meta.description } : {}),
    ...(meta.emoji ? { emoji: meta.emoji } : {}),
    ...(meta.level ? { level: meta.level } : {}),
    ...(meta.language ? { language: meta.language } : {}),
    ...(meta.track ? { track: meta.track } : {}),
    ...(meta.estHours !== undefined ? { estHours: meta.estHours } : {}),
    ...(meta.author ? { author: meta.author } : {}),
    ...(meta.version ? { version: meta.version } : {}),
    ...(meta.generatedBy ? { generatedBy: meta.generatedBy } : {}),
    ...(meta.outcomes ? { outcomes: meta.outcomes } : {}),
    ...(meta.prerequisites ? { prerequisites: meta.prerequisites } : {}),
    ...(meta.audience ? { audience: meta.audience } : {}),
    ...(meta.tags ? { tags: meta.tags } : {}),
    modules,
  }

  const validated = validateLhcf(raw)
  if (!validated.ok) {
    // Point a lesson-level problem at the file it came from, so the author can fix that file.
    const fileFor = (path: string): string | undefined => {
      const m = /^modules\[(\d+)\]\.lessons\[(\d+)\]/.exec(path)
      if (!m) return undefined
      return previewUnits[Number(m[1])]?.lessons[Number(m[2])]?.file
    }
    return {
      ok: false,
      errors: validated.errors.map((issue) => ({ ...issue, file: fileFor(issue.path) })),
      warnings: validated.warnings,
      fixes: validated.fixes,
    }
  }

  const course = validated.course
  const preview: CourseBundlePreview = {
    manifestName: manifestFile.name,
    slug: course.slug,
    title: course.title,
    unitCount: course.modules.length,
    lessonCount: course.modules.reduce((n, m) => n + m.lessons.length, 0),
    bytes,
    units: previewUnits,
    skippedFiles,
    ignoredFrontMatter: [...ignoredKeys].sort(),
  }
  return { ok: true, course, preview, warnings: validated.warnings, fixes: validated.fixes }
}
