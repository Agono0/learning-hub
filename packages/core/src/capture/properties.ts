/**
 * Tags and properties set at clip time (spec 17.01, CLP-004).
 *
 * The popup shows only the properties the destination supports and never invents a field
 * (rule 2). Tags autocomplete from the existing ones and a new tag is created only on an explicit
 * confirm (rule 1). A select property offers its options and a number property validates on blur
 * (rule 3). The last tag set for a site is offered as one tap on a repeat clip (rule 4). A slash
 * makes a nested tag only when nested tags are enabled (rule 5). Clearing a tag before save
 * touches the pending clip only (rule 6).
 *
 * Pure: the popup keeps the pending clip, and every function here returns a new value.
 */

import type { PropertyType } from './database-target'
import type { DestinationKind } from './destinations'

export interface ClipProperty {
  id: string
  name: string
  type: PropertyType
  /** The options of a select or multi-select property. */
  options?: readonly string[]
}

/** CLP-004 rule 2: the property types each destination can hold. */
const SUPPORTED: Readonly<Record<DestinationKind, readonly PropertyType[]>> = {
  page: ['text', 'url', 'date', 'number', 'select', 'multi-select', 'person', 'checkbox'],
  database: ['text', 'url', 'date', 'number', 'select', 'multi-select', 'person', 'checkbox'],
  inbox: ['text', 'date', 'select', 'multi-select'],
}

/** CLP-004 rule 2: unsupported properties are absent, never shown greyed. */
export function visibleProperties(
  kind: DestinationKind,
  properties: readonly ClipProperty[],
): readonly ClipProperty[] {
  const allowed = SUPPORTED[kind]
  return properties.filter((property) => allowed.includes(property.type))
}

export type TagResolution =
  | { kind: 'existing'; tag: string }
  | { kind: 'new-needs-confirm'; tag: string }
  | { kind: 'nested-blocked'; tag: string }

/** CLP-004 rules 1 and 5: an exact match is reused, a new tag waits for a confirm, and a slash
 * only nests when the setting allows it. */
export function resolveTag(
  input: string,
  existingTags: readonly string[],
  nestedEnabled: boolean,
): TagResolution | null {
  const tag = input.trim()
  if (tag === '') return null
  const existing = existingTags.find((candidate) => candidate.toLowerCase() === tag.toLowerCase())
  if (existing) return { kind: 'existing', tag: existing }
  if (tag.includes('/') && !nestedEnabled) return { kind: 'nested-blocked', tag }
  return { kind: 'new-needs-confirm', tag }
}

/** CLP-004 rule 3: a select property offers its own options and nothing else. */
export function selectOptions(property: ClipProperty, input: string): readonly string[] {
  const options = property.options ?? []
  const q = input.trim().toLowerCase()
  if (q === '') return options
  return options.filter((option) => option.toLowerCase().includes(q))
}

/** CLP-004 rule 3: a number property validates on blur, and an empty value is allowed. */
export function numberIsValid(input: string): boolean {
  const value = input.trim()
  if (value === '') return true
  return Number.isFinite(Number(value.replace(/,/g, '')))
}

/** CLP-004 rule 4: the last tag set for a site, offered as one tap on a repeat clip. */
export interface SiteTagMemory {
  bySite: Readonly<Record<string, readonly string[]>>
}

export function offeredTags(memory: SiteTagMemory, site: string): readonly string[] {
  return memory.bySite[site] ?? []
}

/**
 * CLP-004 rule 6: clearing a tag before save changes the pending clip only. The stored tags are
 * passed in and returned untouched, which is what makes the rule checkable.
 */
export function clearPendingTag(
  pendingTags: readonly string[],
  tag: string,
  storedTags: readonly string[],
): { pending: readonly string[]; stored: readonly string[] } {
  const wanted = tag.trim().toLowerCase()
  return {
    pending: pendingTags.filter((candidate) => candidate.toLowerCase() !== wanted),
    stored: [...storedTags],
  }
}
