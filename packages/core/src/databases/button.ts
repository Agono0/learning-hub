/**
 * Button properties (DBS-190).
 *
 * A button is a per-row action, not a cell: it holds no value, it interpolates the row into a URL
 * template and opens it, or hands off to an automation or a row template. The property registry
 * owns the config shape and its validation; this module owns what happens when someone presses it.
 *
 * Nothing here writes. The run route resolves a press into a decision and the caller performs it,
 * so a button cannot become a way to mutate a database without going through the same handlers
 * every other write uses.
 */
import { safeHref } from '../blocks/links'
import { cellText } from './properties'
import { DatabaseError, type DatabaseProperty, type DatabaseRow, type PropertyType } from './types'

/** What a press resolved to. `refused` carries the reason when the action cannot run here. */
export interface ButtonRun {
  action: 'open_url' | 'run_automation' | 'create_row'
  label: string
  /** Present for `open_url`: the interpolated, safe address. */
  url?: string
  /** Present for `run_automation` and `create_row`: the target id. */
  targetId?: string
  /** Confirmation text the reader must accept first, when the config sets one. */
  confirm?: string
}

/** Contexts where a button does nothing (DBS-190 rule 4, DBS-071). */
export interface ButtonContext {
  readOnly?: boolean
  locked?: boolean
  exporting?: boolean
}

export type ButtonBlock = 'read_only' | 'locked' | 'export'

/**
 * Why a button cannot run here, or null when it can. Exports are blocked because a static file has
 * no handler to run and a live-looking button in a download is a lie.
 */
export function buttonBlocked(context: ButtonContext): ButtonBlock | null {
  if (context.exporting) return 'export'
  if (context.locked) return 'locked'
  if (context.readOnly) return 'read_only'
  return null
}

/** The spec's `{Name}` and `{Type:Name}` tokens, matched in one pass. */
const TOKEN = /\{([^{}]{1,100})\}/g

/** Type labels accepted in a `{Type:Name}` token, so a template can disambiguate a duplicate name. */
const TYPE_LABELS: Record<string, PropertyType> = {
  title: 'title',
  text: 'text',
  number: 'number',
  select: 'select',
  multiselect: 'multi_select',
  'multi-select': 'multi_select',
  multi_select: 'multi_select',
  date: 'date',
  checkbox: 'checkbox',
  formula: 'formula',
  relation: 'relation',
  rollup: 'rollup',
  uniqueid: 'unique_id',
  'unique-id': 'unique_id',
  unique_id: 'unique_id',
  autonumber: 'auto_number',
  'auto-number': 'auto_number',
  auto_number: 'auto_number',
  button: 'button',
}

function findProperty(
  properties: DatabaseProperty[],
  name: string,
  type?: PropertyType,
): DatabaseProperty | undefined {
  const wanted = name.trim().toLowerCase()
  const live = properties.filter((p) => p.deletedAt === null && (!type || p.type === type))
  return (
    live.find((p) => p.name.toLowerCase() === wanted) ??
    live.find((p) => p.name.trim().toLowerCase() === wanted)
  )
}

/**
 * Fills a URL template from a row (rule 2). A token that names nothing interpolates as empty text,
 * never as the literal placeholder: a URL that leaks `{Title}` into an address bar is worse than a
 * short one. Arabic values keep their own direction because the result is text, not markup.
 */
export function interpolateUrlTemplate(
  template: string,
  properties: DatabaseProperty[],
  row: DatabaseRow,
  locale = 'en',
): string {
  return template.replace(TOKEN, (_match, raw: string) => {
    const token = raw.trim()
    const colon = token.indexOf(':')
    if (colon > 0) {
      const type = TYPE_LABELS[token.slice(0, colon).trim().toLowerCase()]
      const property = findProperty(properties, token.slice(colon + 1), type)
      if (!property) return ''
      return encodeURIComponent(cellText(row, property, locale))
    }
    const property = findProperty(properties, token)
    if (!property) return ''
    return encodeURIComponent(cellText(row, property, locale))
  })
}

/**
 * Resolves a press into what should happen (rules 1 to 3 and 6). Throws a typed error when the
 * config cannot run here, so the route answers with a reason instead of an empty success.
 */
export function resolveButtonRun(
  property: DatabaseProperty,
  properties: DatabaseProperty[],
  row: DatabaseRow,
  context: ButtonContext = {},
  locale = 'en',
): ButtonRun {
  if (property.type !== 'button')
    throw new DatabaseError('invalid_property', 'This property is not a button')
  const blocked = buttonBlocked(context)
  if (blocked) throw new DatabaseError('button_blocked', `A button cannot run: ${blocked}`)
  const config = property.config
  const label =
    typeof config.label === 'string' && config.label.trim() ? config.label : property.name
  const base: ButtonRun = {
    action: config.action ?? 'open_url',
    label,
    ...(config.confirm ? { confirm: config.confirm } : {}),
  }
  if (config.action === 'open_url') {
    const filled = interpolateUrlTemplate(config.urlTemplate ?? '', properties, row, locale)
    const href = safeHref(filled)
    if (!href) throw new DatabaseError('unsafe_url', 'The button address is not a web address')
    return { ...base, url: href }
  }
  if (config.action === 'run_automation') return { ...base, targetId: config.automationId }
  if (config.action === 'create_row') return { ...base, targetId: config.templateId }
  throw new DatabaseError('invalid_property', 'A button needs a known action')
}
