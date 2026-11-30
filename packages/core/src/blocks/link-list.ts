/**
 * A block that holds a list of links (DSG-14000..14004).
 *
 * Rows of a name the person typed and an address they typed, kept in the order they wrote them. The
 * app never asks a service what a page is called, never fetches an address, never shows a preview,
 * never checks whether an address still works and never counts presses. An address is kept exactly
 * as typed and never rewritten into a guessed one: a row with a name and no usable web address is
 * shown as text and never opened, and a row the person finished typing but did not complete shows
 * one short line under it until they fix it. A row with no name shows its address instead, on the
 * page and on paper.
 */
export const LINKS_LABEL_KEY = 'designer.links.label'

export const LINKS_NAME_KEY = 'designer.links.name'

export const LINKS_ADDRESS_KEY = 'designer.links.address'

export const LINKS_INCOMPLETE_KEY = 'designer.links.incomplete'

export const LINKS_ADD_KEY = 'designer.links.add'

export const LINKS_DONE_KEY = 'designer.links.done'

export const LINKS_EDIT_KEY = 'designer.links.edit'

export const LINKS_HELP_KEY = 'designer.links.help'

/** One row: a name the person typed and an address they typed, both as they typed them. */
export interface LinkRow {
  name: string
  address: string
  /** The person has left the row, so a line about an incomplete address may show (DSG-14002.7). */
  touched?: boolean
}

/** DSG-14000.1: a new list holds one empty row, never ten. */
export function newLinkList(): LinkRow[] {
  return [{ name: '', address: '' }]
}

/** A row is added at the end and the rows above keep their places (DSG-14000.2). */
export function addLinkRow(rows: readonly LinkRow[]): LinkRow[] {
  return [...rows, { name: '', address: '' }]
}

/** One row is changed in place; no row is moved. */
export function updateLinkRow(
  rows: readonly LinkRow[],
  index: number,
  patch: Partial<LinkRow>,
): LinkRow[] {
  if (index < 0 || index >= rows.length) return [...rows]
  return rows.map((row, at) => (at === index ? { ...row, ...patch } : row))
}

/** The address is kept as typed, so nothing is trimmed away or completed. */
export function linkAddress(address: string): string {
  return address
}

/** The name a row shows: the person's own, or its address when they wrote none (DSG-14000.5). */
export function rowLabel(row: LinkRow): string {
  const name = row.name.trim()
  return name.length > 0 ? row.name : row.address.trim()
}

/** True when the address is a web address the app may open. Nothing else is opened (DSG-14001.5). */
export function isWebAddress(address: string): boolean {
  const trimmed = address.trim()
  if (!/^https?:\/\//i.test(trimmed)) return false
  try {
    const url = new URL(trimmed)
    return url.hostname.includes('.') && url.hostname.length > 1
  } catch {
    return false
  }
}

/** The address the app opens on a press, or null when it must stay text. */
export function linkHref(address: string): string | null {
  return isWebAddress(address) ? address.trim() : null
}

/** What a row's own state is: untouched, incomplete, or a usable web address. */
export function addressState(row: LinkRow): 'untouched' | 'incomplete' | 'ok' {
  const address = row.address.trim()
  if (address.length === 0) return 'untouched'
  return isWebAddress(address) ? 'ok' : 'incomplete'
}

/** The one short line under a row, shown only once the person has left a row with a bad address. */
export function rowNotice(row: LinkRow): string | null {
  return row.touched === true && addressState(row) === 'incomplete' ? LINKS_INCOMPLETE_KEY : null
}

/** DSG-14003: each printed or copied row keeps its name and its address, or its address alone. */
export function listLines(rows: readonly LinkRow[]): string[] {
  return rows
    .filter((row) => row.name.trim().length > 0 || row.address.trim().length > 0)
    .map((row) => {
      const name = row.name.trim()
      const address = row.address.trim()
      return name.length > 0 ? `${name} ${address}` : address
    })
}

export interface LinkRowView {
  /** What the row shows: its name, or its address when the person wrote no name. */
  label: string
  /** The address as typed, drawn in its own direction inside an Arabic page. */
  address: string
  /** The address is opened only on a press, and only when it is a web address. */
  href: string | null
  /** One short line about an incomplete address, or null. */
  notice: string | null
  state: 'untouched' | 'incomplete' | 'ok'
}

export interface LinkListView {
  rows: LinkRowView[]
  /** The list is never counted anywhere the person sees (DSG-14003.6). */
  counted: false
  /** No preview of a linked page, ever (DSG-14004.1). */
  preview: null
  /** No address is checked for a title or for being alive. */
  checks: false
  /** The app says nothing about a list with one row (DSG-14000.7). */
  notice: null
}

/** DSG-14000 to DSG-14004: what a page draws for a list of links. */
export function linkListView(rows: readonly LinkRow[]): LinkListView {
  return {
    rows: rows.map((row) => ({
      label: rowLabel(row),
      address: linkAddress(row.address),
      href: linkHref(row.address),
      notice: rowNotice(row),
      state: addressState(row),
    })),
    counted: false,
    preview: null,
    checks: false,
    notice: null,
  }
}
