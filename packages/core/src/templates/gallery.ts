/**
 * Template gallery (spec 04 PGS-124, and PGS-006 rules 2 and 4).
 *
 * A template carries one category field, written comma separated so a template can belong to more
 * than one. The gallery lists the fixed categories plus the personal one, filters by a category and
 * a search, and ranks a personal template above a built in one at equal score. Search folds Arabic
 * the same way note search does, so a query without marks finds text written with them.
 *
 * A preview shows the body as written with its placeholders visible: `{{name}}` stays `{{name}}`,
 * because the gallery must not fill in anything the reader has not chosen.
 */
import { foldForSearch } from '../note-system/search'
import type { TemplateVariable, TemplateVariableType } from './variables'

/** The fixed gallery categories (PGS-006 rule 2), in the order the chips show them. */
export const TEMPLATE_CATEGORIES = [
  'study',
  'courses',
  'exam-prep',
  'projects',
  'journals',
  'reading',
  'planning',
] as const
export type TemplateCategory = (typeof TEMPLATE_CATEGORIES)[number]

/** The category of a template the user saved, and the fallback for one with no category. */
export const PERSONAL_CATEGORY = 'personal'

/** Every category a chip can name, the fixed ones first. */
export function templateCategoryKeys(): string[] {
  return [...TEMPLATE_CATEGORIES, PERSONAL_CATEGORY]
}

/** The categories of one template: its comma separated field, split, lower cased, deduplicated. */
export function templateCategories(category: string | undefined): string[] {
  const parts = (category ?? '')
    .split(',')
    .map((part) => part.trim().toLowerCase())
    .filter((part) => part.length > 0)
  return parts.length > 0 ? [...new Set(parts)] : [PERSONAL_CATEGORY]
}

/** A template as the gallery reads it. */
export interface GalleryTemplate {
  id: string
  title: string
  description?: string
  /** The stored category field, comma separated when the template belongs to more than one. */
  category?: string
  body: string
  /** The declared variables, so the create form can be built from the record itself. */
  variables?: TemplateVariable[]
  builtIn?: boolean
  /** Set when the template came from a pack that failed validation: the use action is disabled. */
  broken?: string | null
}

/** One card of the gallery grid. */
export interface TemplateCard {
  id: string
  title: string
  description: string
  categories: string[]
  builtIn: boolean
  /** The first lines of the body, placeholders left visible. */
  preview: string
  /** Why the use action is disabled, or null when it can be used. */
  disabledReason: string | null
}

export const PREVIEW_LINES = 6
export const PREVIEW_WIDTH = 96

/**
 * The first screen of a body, as written. Blank lines are skipped, a long line is cut with three
 * dots, and at most `lines` lines come back so a card stays one size in the grid.
 */
export function templatePreview(
  body: string,
  opts: { lines?: number; width?: number } = {},
): string {
  const lines = opts.lines ?? PREVIEW_LINES
  const width = opts.width ?? PREVIEW_WIDTH
  const kept: string[] = []
  for (const raw of body.split('\n')) {
    const line = raw.trimEnd()
    if (line.trim().length === 0) continue
    kept.push(line.length > width ? `${line.slice(0, width - 3)}...` : line)
    if (kept.length === lines) break
  }
  return kept.join('\n')
}

/** One template as a card. */
export function templateCard(template: GalleryTemplate): TemplateCard {
  return {
    id: template.id,
    title: template.title,
    description: template.description ?? '',
    categories: templateCategories(template.category),
    builtIn: template.builtIn === true,
    preview: templatePreview(template.body),
    disabledReason: template.broken ? template.broken : null,
  }
}

/**
 * How well a template answers a folded query: 3 when the title starts with it, 2 when the title
 * contains it, 1 when the description or a category does, 0 when it does not match at all.
 */
function matchScore(template: GalleryTemplate, folded: string): number {
  if (folded.length === 0) return 1
  const title = foldForSearch(template.title)
  if (title.startsWith(folded)) return 3
  if (title.includes(folded)) return 2
  const rest = [template.description ?? '', ...templateCategories(template.category)]
  return rest.some((text) => foldForSearch(text).includes(folded)) ? 1 : 0
}

/**
 * The gallery grid: templates that match the category and the query, best first. At equal score a
 * personal template comes before a built in one, then titles sort by their folded form so an Arabic
 * title sorts the way a reader expects. No category means every category, which is the "all" chip.
 */
export function searchTemplates(
  templates: readonly GalleryTemplate[],
  opts: { query?: string; category?: string; limit?: number } = {},
): TemplateCard[] {
  const folded = foldForSearch((opts.query ?? '').trim())
  const category = opts.category && opts.category.length > 0 ? opts.category.toLowerCase() : null
  const rows: { card: TemplateCard; score: number; title: string }[] = []
  for (const template of templates) {
    const card = templateCard(template)
    if (category && !card.categories.includes(category)) continue
    const score = matchScore(template, folded)
    if (score === 0) continue
    rows.push({ card, score, title: foldForSearch(template.title) })
  }
  rows.sort(
    (a, b) =>
      b.score - a.score ||
      Number(a.card.builtIn) - Number(b.card.builtIn) ||
      a.title.localeCompare(b.title) ||
      a.card.id.localeCompare(b.card.id),
  )
  const limit = opts.limit ?? rows.length
  return rows.slice(0, limit).map((row) => row.card)
}

/** How many templates sit in each category, so a chip can show a count. */
export function categoryCounts(templates: readonly GalleryTemplate[]): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const key of templateCategoryKeys()) counts[key] = 0
  for (const template of templates) {
    for (const category of templateCategories(template.category)) {
      counts[category] = (counts[category] ?? 0) + 1
    }
  }
  return counts
}

// ---------------------------------------------------------------------------
// The variable form at creation (PGS-123 rules 1, 3 and 5, PGS-873)
// ---------------------------------------------------------------------------

/** The editor a variable type asks for. */
export type VariableEditor = 'text' | 'date' | 'number' | 'person' | 'page'

const EDITOR_FOR: Record<TemplateVariableType, VariableEditor> = {
  text: 'text',
  date: 'date',
  number: 'number',
  person: 'person',
  page: 'page',
}

/** One field of the form that creates a page from a template. */
export interface VariableField {
  name: string
  /** What the field is called: the declared prompt, or the name itself. */
  label: string
  type: TemplateVariableType
  editor: VariableEditor
  /** The value the field starts with: a remembered one, then the default. */
  value: string
  required: boolean
}

/**
 * The fields the form shows, in the order `templateFormVariables` gives them. A remembered value is
 * used only when it is still usable: a page value pointing at a deleted page, or a person value for
 * someone who left, is dropped and the default is used instead.
 */
export function variableFields(
  variables: readonly TemplateVariable[],
  remembered: Readonly<Record<string, string>> = {},
  usable?: (variable: TemplateVariable, value: string) => boolean,
): VariableField[] {
  return variables.map((variable) => {
    const kept = remembered[variable.name]
    const rememberedOk =
      kept !== undefined && kept !== '' && (usable ? usable(variable, kept) : true)
    return {
      name: variable.name,
      label: variable.prompt && variable.prompt.length > 0 ? variable.prompt : variable.name,
      type: variable.type,
      editor: EDITOR_FOR[variable.type],
      value: rememberedOk ? kept : (variable.default ?? ''),
      required: variable.required === true,
    }
  })
}

/** True when every required field has a value, so the create action can run. */
export function formComplete(fields: readonly VariableField[]): boolean {
  return fields.every((field) => !field.required || field.value.trim().length > 0)
}

/** The names of the required fields still empty, for a field level message. */
export function emptyRequiredFields(fields: readonly VariableField[]): string[] {
  return fields
    .filter((field) => field.required && field.value.trim().length === 0)
    .map((field) => field.name)
}

/** The values record the create endpoint takes, from the current field values. */
export function formValues(fields: readonly VariableField[]): Record<string, string> {
  const values: Record<string, string> = {}
  for (const field of fields) values[field.name] = field.value
  return values
}
