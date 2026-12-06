/**
 * Task templates for repeated study work (spec 19.6, PLN-151).
 *
 * A template is a task skeleton a learner applies by hand: a title pattern with at most three
 * `{{placeholder}}` tokens, an optional estimate, a checklist of up to twenty lines, and an
 * optional project and tag set. Applying one fills the placeholders and returns the task fields
 * plus the checklist as subtask titles; the caller creates the rows. Nothing here writes,
 * schedules or repeats: a template never makes a task on its own (rule 3), which is why this
 * module has no clock and no I/O.
 *
 * Rules this file enforces, numbered as the spec numbers them:
 * 1. At most three placeholders, at most twenty checklist items, a title of at most 500 characters.
 * 2. An unfilled placeholder blocks the apply and the message names the placeholder.
 * 4. Checklist lines become subtasks, not note text, so they can be ticked.
 * 5. A template is copied into a task when it is applied, so editing a template changes no task
 *    that already exists.
 * 6. Export and import are one small JSON file (`TASK_TEMPLATE_FILE_VERSION`) so a study system can
 *    be shared without sharing an account.
 * 7. An import with a field this version does not know is refused with the field named, never
 *    silently dropped.
 *
 * Placeholder names are letters in any script, then letters, digits or underscores, up to 24
 * characters, so `{{topic}}` and `{{الموضوع}}` are both names and a translated title keeps working.
 * The delimiters are plain text, so a title pattern can be translated without touching them.
 */
import { z } from 'zod'

/**
 * The limits a template is held to. They are product decisions (spec PLN-151 rule 1 and the
 * estimate cap), not values copied from another product, and every one of them is enforced here
 * rather than only in the form that happens to call this module.
 */
export const TASK_TEMPLATE_LIMITS = {
  /** Longest title pattern, in characters (the task title cap in `tasks/shared.ts`). */
  titlePattern: 500,
  /** Placeholders a pattern may carry. */
  maxPlaceholders: 3,
  /** Longest placeholder name, in characters. */
  placeholderName: 24,
  /** Checklist lines a template may carry. */
  maxChecklistItems: 20,
  /** Longest checklist line, in characters. */
  checklistItem: 200,
  /** Tags a template may carry. */
  maxTags: 10,
  /** Longest tag name, in characters (the task tag cap). */
  tagName: 60,
  /** Longest project title a template may name. */
  projectTitle: 120,
  /** Largest estimate a template may carry: 12 hours. A study task is not a 40 hour one. */
  maxEstimateMs: 12 * 60 * 60 * 1000,
} as const

/** One `{{name}}` token in a title or checklist line. Unicode letters, so Arabic names work. */
const PLACEHOLDER = /\{\{\s*([\p{L}][\p{L}\p{N}_]{0,23})\s*\}\}/gu

/** A template's editable fields, without the row id or the last-used stamp. */
export interface TaskTemplateShape {
  /** The title pattern, with `{{name}}` tokens for the parts a person fills in. */
  titlePattern: string
  /** The task estimate in milliseconds, or null when the template carries none. */
  estimateMs: number | null
  /** Checklist lines; each becomes one subtask title when the template is applied. */
  checklist: string[]
  /** The project the new task lands in, by title (portable across accounts), or null for the inbox. */
  projectTitle: string | null
  /** Tag names the new task gets; a name that does not exist is created when the template is applied. */
  tags: string[]
}

/** A stored template: its shape plus the row identity the list shows. */
export interface TaskTemplateRecord extends TaskTemplateShape {
  /** Row id. */
  id: number
  /** ISO timestamp of the last apply, or null when it has never been used. */
  lastUsedAt: string | null
  /** ISO timestamp the template was created. */
  createdAt: string
  /** ISO timestamp of the last edit. */
  updatedAt: string
}

/**
 * The template shape at every boundary that accepts one (HTTP body, import file). Strict on
 * purpose: an unknown field is a mistake in the caller, and rule 7 says it is refused rather than
 * dropped, because a dropped `estimatMs` would silently save a template without its estimate.
 */
export const taskTemplateShapeSchema = z.strictObject({
  titlePattern: z
    .string()
    .trim()
    .min(1, 'A template needs a title pattern')
    .max(TASK_TEMPLATE_LIMITS.titlePattern),
  estimateMs: z
    .number()
    .int()
    .min(0, 'An estimate cannot be negative')
    .max(TASK_TEMPLATE_LIMITS.maxEstimateMs, 'An estimate is capped at 12 hours')
    .nullable(),
  checklist: z
    .array(
      z
        .string()
        .trim()
        .min(1, 'A checklist line cannot be empty')
        .max(TASK_TEMPLATE_LIMITS.checklistItem),
    )
    .max(TASK_TEMPLATE_LIMITS.maxChecklistItems),
  projectTitle: z.string().trim().min(1).max(TASK_TEMPLATE_LIMITS.projectTitle).nullable(),
  tags: z
    .array(z.string().trim().min(1, 'A tag name cannot be empty').max(TASK_TEMPLATE_LIMITS.tagName))
    .max(TASK_TEMPLATE_LIMITS.maxTags),
})

/** A template field problem, named by the field it belongs to so a form can point at it. */
export interface TaskTemplateIssue {
  /** The field the problem belongs to: `titlePattern`, `checklist`, `tags`, `estimateMs`, … */
  field: string
  /** A stable code a caller can branch on without reading the message. */
  code:
    | 'title-empty'
    | 'title-too-long'
    | 'too-many-placeholders'
    | 'too-many-checklist-items'
    | 'checklist-item-too-long'
    | 'too-many-tags'
    | 'tag-too-long'
    | 'estimate-too-large'
    | 'project-too-long'
    | 'unknown-field'
    | 'invalid-shape'
  /** A sentence a person reads; it names the field and the limit. */
  message: string
}

/** The result of checking a template: the parsed shape, or the issues that block saving. */
export type TaskTemplateCheck =
  { ok: true; template: TaskTemplateShape } | { ok: false; issues: TaskTemplateIssue[] }

/** Every `{{name}}` in `text`, in the order they first appear, without repeats. */
export function templatePlaceholders(text: string): string[] {
  const seen = new Set<string>()
  for (const match of text.matchAll(PLACEHOLDER)) {
    const name = match[1]
    if (name !== undefined) seen.add(name)
  }
  return [...seen]
}

/** True when `name` is a usable placeholder name (used by the form's own validation). */
export function isPlaceholderName(name: string): boolean {
  return new RegExp(
    `^[\\p{L}][\\p{L}\\p{N}_]{0,${TASK_TEMPLATE_LIMITS.placeholderName - 1}}$`,
    'u',
  ).test(name)
}

/** Turn a zod issue into the field-and-code pair a form can render. */
function issueFromZod(issue: z.ZodIssue): TaskTemplateIssue {
  if (issue.code === 'unrecognized_keys') {
    const keys = (issue as z.ZodIssue & { keys?: string[] }).keys ?? []
    return {
      field: keys.join(', ') || 'template',
      code: 'unknown-field',
      message: `Unknown field: ${keys.join(', ')}. A template takes titlePattern, estimateMs, checklist, projectTitle and tags.`,
    }
  }
  const field = issue.path.map(String).join('.') || 'template'
  if (field === 'titlePattern') {
    return issue.code === 'too_big'
      ? {
          field,
          code: 'title-too-long',
          message: `The title pattern is longer than ${TASK_TEMPLATE_LIMITS.titlePattern} characters.`,
        }
      : { field, code: 'title-empty', message: 'A template needs a title pattern.' }
  }
  if (field.startsWith('checklist')) {
    return issue.code === 'too_big'
      ? {
          field: 'checklist',
          code: 'too-many-checklist-items',
          message: `A template carries at most ${TASK_TEMPLATE_LIMITS.maxChecklistItems} checklist lines.`,
        }
      : {
          field: 'checklist',
          code: 'checklist-item-too-long',
          message: `A checklist line is at most ${TASK_TEMPLATE_LIMITS.checklistItem} characters.`,
        }
  }
  if (field.startsWith('tags')) {
    return issue.code === 'too_big'
      ? {
          field: 'tags',
          code: 'too-many-tags',
          message: `A template carries at most ${TASK_TEMPLATE_LIMITS.maxTags} tags.`,
        }
      : {
          field: 'tags',
          code: 'tag-too-long',
          message: `A tag name is at most ${TASK_TEMPLATE_LIMITS.tagName} characters.`,
        }
  }
  if (field === 'estimateMs') {
    return {
      field,
      code: 'estimate-too-large',
      message: `An estimate is at most ${TASK_TEMPLATE_LIMITS.maxEstimateMs / 3_600_000} hours.`,
    }
  }
  if (field === 'projectTitle') {
    return {
      field,
      code: 'project-too-long',
      message: `A project title is at most ${TASK_TEMPLATE_LIMITS.projectTitle} characters.`,
    }
  }
  return { field, code: 'invalid-shape', message: issue.message }
}

/**
 * Check a template before it is saved. The schema checks the shape; the rule this adds on top is
 * the placeholder count, which depends on the title and the checklist together, because a pattern
 * with four placeholders cannot be filled from a form that shows three.
 */
export function validateTaskTemplate(input: unknown): TaskTemplateCheck {
  const parsed = taskTemplateShapeSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, issues: parsed.error.issues.map(issueFromZod) }
  }
  const template = parsed.data
  const names = templatePlaceholders(template.titlePattern)
  const checklistNames = template.checklist.flatMap((line) => templatePlaceholders(line))
  const all = [...new Set([...names, ...checklistNames])]
  if (all.length > TASK_TEMPLATE_LIMITS.maxPlaceholders) {
    return {
      ok: false,
      issues: [
        {
          field: 'titlePattern',
          code: 'too-many-placeholders',
          message: `A template carries at most ${TASK_TEMPLATE_LIMITS.maxPlaceholders} placeholders; this one has ${all.length}: ${all.join(', ')}.`,
        },
      ],
    }
  }
  return { ok: true, template }
}

/** The result of filling a template: the task fields, or the placeholders still missing. */
export type TaskTemplateFill =
  | {
      ok: true
      /** The title with every placeholder replaced and trimmed. */
      title: string
      /** Checklist lines with placeholders replaced; each becomes one subtask. */
      subtasks: string[]
      /** The placeholders that were used, in order. */
      used: string[]
    }
  | {
      ok: false
      /** The placeholders with no value, in the order they appear. */
      missing: string[]
      /** A sentence naming the missing placeholder (rule 2). */
      message: string
    }

/**
 * Fill a template's placeholders from `values`. A placeholder counts as filled only when its value
 * is non-empty after trimming, so a form that submits `{topic: '   '}` is told the field is
 * missing rather than getting a task called "Review ".
 */
export function fillTaskTemplate(
  template: TaskTemplateShape,
  values: Readonly<Record<string, string>>,
): TaskTemplateFill {
  const names = [
    ...new Set([
      ...templatePlaceholders(template.titlePattern),
      ...template.checklist.flatMap((line) => templatePlaceholders(line)),
    ]),
  ]
  const missing = names.filter((name) => (values[name] ?? '').trim().length === 0)
  if (missing.length > 0) {
    const named = missing.map((name) => `{{${name}}}`).join(', ')
    return {
      ok: false,
      missing,
      message: `Fill ${named} before saving the task.`,
    }
  }
  const substitute = (text: string): string =>
    text.replace(PLACEHOLDER, (_match, name: string) => (values[name] ?? '').trim())
  const title = substitute(template.titlePattern).replace(/\s+/g, ' ').trim()
  if (title.length === 0) {
    return { ok: false, missing: [], message: 'The filled title is empty.' }
  }
  if (title.length > TASK_TEMPLATE_LIMITS.titlePattern) {
    return {
      ok: false,
      missing: [],
      message: `The filled title is ${title.length} characters; the limit is ${TASK_TEMPLATE_LIMITS.titlePattern}.`,
    }
  }
  return { ok: true, title, subtasks: template.checklist.map(substitute), used: names }
}

/** The version of the export file. A file with another version is refused, not guessed at. */
export const TASK_TEMPLATE_FILE_VERSION = 1

/**
 * The JSON a template exports to. `version` is first so a person opening the file sees what it is,
 * and the fields are the shape's own names, so an import is the same object the API takes.
 */
export interface TaskTemplateFile extends TaskTemplateShape {
  /** The export format version. */
  version: typeof TASK_TEMPLATE_FILE_VERSION
}

/** Build the export file for a template (rule 6). Pure: no row identity leaks into the file. */
export function templateFile(template: TaskTemplateShape): TaskTemplateFile {
  return {
    version: TASK_TEMPLATE_FILE_VERSION,
    titlePattern: template.titlePattern,
    estimateMs: template.estimateMs,
    checklist: [...template.checklist],
    projectTitle: template.projectTitle,
    tags: [...template.tags],
  }
}

/** The result of reading an imported file: the template, or the fields that block the import. */
export type TaskTemplateImport =
  { ok: true; template: TaskTemplateShape } | { ok: false; issues: TaskTemplateIssue[] }

/**
 * Read an exported template back (rule 7). The version is checked first: a version this build does
 * not know is refused with `version` named, because guessing at a newer file's meaning is how a
 * template silently loses a field.
 */
export function parseTaskTemplateFile(raw: unknown): TaskTemplateImport {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return {
      ok: false,
      issues: [
        {
          field: 'template',
          code: 'invalid-shape',
          message: 'A template file is a JSON object.',
        },
      ],
    }
  }
  const version = (raw as { version?: unknown }).version
  if (version !== TASK_TEMPLATE_FILE_VERSION) {
    return {
      ok: false,
      issues: [
        {
          field: 'version',
          code: 'invalid-shape',
          message: `This build reads template files at version ${TASK_TEMPLATE_FILE_VERSION}; the file says ${String(version)}.`,
        },
      ],
    }
  }
  const { version: _version, ...shape } = raw as TaskTemplateFile
  return validateTaskTemplate(shape)
}

/**
 * The order a picker shows templates in: the last one used first, then never-used ones, each group
 * by title. A template used once should be one tap away next time (rule 8), and a stable title
 * order inside each group keeps the list from moving under a finger between renders.
 */
export function sortTemplatesForPicker<
  T extends { lastUsedAt: string | null; titlePattern: string },
>(templates: readonly T[]): T[] {
  return [...templates].sort((a, b) => {
    const aUsed = a.lastUsedAt ?? ''
    const bUsed = b.lastUsedAt ?? ''
    if (aUsed !== bUsed) {
      if (aUsed === '') return 1
      if (bUsed === '') return -1
      return aUsed < bUsed ? 1 : -1
    }
    return a.titlePattern.localeCompare(b.titlePattern)
  })
}
