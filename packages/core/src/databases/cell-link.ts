import { checkLinkValue, type LinkWarning } from './link-values'
import { cellValue } from './properties'
import type { DatabaseProperty, DatabaseRow } from './types'

/**
 * What a URL or email cell shows (DBS-016). `href` is set only when the stored value passes the
 * link rules, so a screen can render an anchor from it and never build its own target. `warning`
 * is set when a non-empty value failed the rules and is shown as plain text. Any other property
 * type has no link.
 */
export interface CellLink {
  href: string | null
  warning: LinkWarning | null
}

export function cellLink(row: DatabaseRow, property: DatabaseProperty): CellLink {
  if (property.type !== 'url' && property.type !== 'email') return { href: null, warning: null }
  const value = cellValue(row, property)
  // A cell nobody wrote is null, which is empty and not a bad value.
  if (value === null || value === undefined) return { href: null, warning: null }
  const check = checkLinkValue(property.type, value)
  if (check.status === 'link') return { href: check.href, warning: null }
  return { href: null, warning: check.status === 'text' ? check.warning : null }
}
