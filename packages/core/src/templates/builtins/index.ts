/**
 * Built-in starter templates: lookup, localization and rendering (spec 04 PGS-124 rule 1 and 2).
 *
 * Three callers share this module and none of them keeps its own copy of the list:
 *
 * - `GET /api/templates` merges the starters into the gallery, so the gallery a new workspace opens
 *   is not empty.
 * - `POST /api/templates { action: 'create-page' }` creates a page from a starter when the gallery's
 *   use action names one.
 * - `POST /api/pages { starterId }` is the new page flow: one action from an empty workspace to a
 *   page with sections, checklists and a dated review log instead of a title with no body.
 *
 * A starter is never stored, so it cannot be edited, versioned or deleted, and its id is prefixed
 * `builtin:` so it can never be mistaken for a `page_templates` row.
 */
import type { GalleryTemplate } from '../gallery'
import {
  renderTemplate,
  todayForTemplate,
  type TemplateRender,
  type TemplateVariable,
} from '../variables'
import { BUILT_IN_TEMPLATES, type BuiltInTemplate } from './catalog'

export { BUILT_IN_TEMPLATES } from './catalog'
export type { BuiltInTemplate, BuiltInTemplateText } from './catalog'

/** The prefix every starter id carries, so a stored id and a starter id can never collide. */
export const BUILT_IN_PREFIX = 'builtin:'

/** True when an id names a starter rather than a stored template. */
export function isBuiltInTemplateId(id: string): boolean {
  return id.startsWith(BUILT_IN_PREFIX)
}

/** The starter an id names, or null. */
export function builtInTemplate(id: string): BuiltInTemplate | null {
  return BUILT_IN_TEMPLATES.find((template) => template.id === id) ?? null
}

/**
 * The language a starter is shown in: Arabic for an Arabic interface, English otherwise. A locale
 * that is neither (or missing) reads as English rather than guessing.
 */
export function builtInLocale(locale: string | undefined | null): 'en' | 'ar' {
  return (locale ?? '').toLowerCase().startsWith('ar') ? 'ar' : 'en'
}

/** The starters as gallery cards, so the gallery's search, categories and previews work on them. */
export function builtInGalleryTemplates(locale: string | undefined | null): GalleryTemplate[] {
  const lang = builtInLocale(locale)
  return BUILT_IN_TEMPLATES.map((template) => ({
    id: template.id,
    title: template[lang].title,
    description: template[lang].description,
    category: template.category,
    body: template[lang].body,
    variables: template.variables,
    builtIn: true,
  }))
}

/**
 * The values a starter fills without asking: a date variable takes today's local date, because a
 * dated review log is the point of the dated starters and nobody wants to type today's date into a
 * page they just asked the app to make. Every other variable stays empty, so its placeholder shows.
 */
export function starterValues(
  variables: readonly TemplateVariable[],
  now: number,
  timeZone?: string,
): Record<string, string> {
  const values: Record<string, string> = {}
  for (const variable of variables) {
    if (variable.type === 'date' && (variable.default ?? '') === '')
      values[variable.name] = todayForTemplate(now, timeZone)
  }
  return values
}

export interface RenderedBuiltIn {
  template: BuiltInTemplate
  /** The page title: the starter's own name, never the body's first heading. */
  title: string
  render: TemplateRender
}

/**
 * Render a starter for creation. Null when the id names no starter. Explicit values win over the
 * dates filled here, so a caller that asks for a different date gets it.
 */
export function renderBuiltInTemplate(
  id: string,
  opts: {
    locale?: string | null
    values?: Readonly<Record<string, string>>
    now?: number
    timeZone?: string
  } = {},
): RenderedBuiltIn | null {
  const template = builtInTemplate(id)
  if (!template) return null
  const lang = builtInLocale(opts.locale)
  const values = {
    ...starterValues(template.variables, opts.now ?? Date.now(), opts.timeZone),
    ...(opts.values ?? {}),
  }
  return {
    template,
    title: template[lang].title,
    render: renderTemplate(template[lang].body, template.variables, values),
  }
}
