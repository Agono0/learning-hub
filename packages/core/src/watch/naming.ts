/**
 * WFD-003: naming, titles and destination. The item's own metadata title wins over the filename, a
 * prefix can add a tag, a per file rule can override the destination, a leading date is parsed only
 * when it is unambiguous, and the original filename stays visible (spec 17.12).
 */
export interface TagRule {
  prefix: string
  tag: string
}

export interface NamingInput {
  fileName: string
  metadataTitle: string | null
  tagRules: readonly TagRule[]
  destinationId: string
  fileDestinationId: string | null
  now: number
}

export interface NamedItem {
  title: string
  tags: string[]
  destinationId: string
  itemDate: number | null
  originalFileName: string
  usedMetadataTitle: boolean
}

/** Rule 1: metadata first, then the filename without its extension. */
export function baseTitle(fileName: string, metadataTitle: string | null): string {
  if (metadataTitle !== null && metadataTitle.trim() !== '') return metadataTitle.trim()
  const name = fileName.split('/').pop() ?? fileName
  const dot = name.lastIndexOf('.')
  return dot > 0 ? name.slice(0, dot) : name
}

/** Rule 2: a prefix adds its tag and is removed from the title. */
export function applyTagRules(
  title: string,
  rules: readonly TagRule[],
): { title: string; tags: string[] } {
  let working = title
  const tags: string[] = []
  for (const rule of rules) {
    const prefix = `${rule.prefix}`
    if (prefix !== '' && working.toLowerCase().startsWith(prefix.toLowerCase())) {
      working = working.slice(prefix.length).replace(/^[-_ ]+/, '')
      if (!tags.includes(rule.tag)) tags.push(rule.tag)
    }
  }
  return { title: working.trim(), tags }
}

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})[-_ ]/

/** Rule 6: a leading date is taken only when the pattern is unambiguous. */
export function dateFromName(fileName: string): { date: number | null; rest: string } {
  const name = fileName.split('/').pop() ?? fileName
  const match = ISO_DATE.exec(name)
  if (match === null) return { date: null, rest: name }
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (month < 1 || month > 12 || day < 1 || day > 31) return { date: null, rest: name }
  const date = Date.UTC(year, month - 1, day)
  return { date, rest: name.slice(match[0].length) }
}

/** Rules 3, 5 and 7: the destination override, no unique title rule, and the filename kept. */
export function nameItem(input: NamingInput): NamedItem {
  const { date, rest } = dateFromName(input.fileName)
  const titled = applyTagRules(baseTitle(rest, input.metadataTitle), input.tagRules)
  return {
    title: titled.title,
    tags: titled.tags,
    destinationId: input.fileDestinationId ?? input.destinationId,
    itemDate: date,
    originalFileName: input.fileName.split('/').pop() ?? input.fileName,
    usedMetadataTitle: input.metadataTitle !== null && input.metadataTitle.trim() !== '',
  }
}

/** Rule 4: the preview shows exactly what import will do. */
export function previewName(input: NamingInput): {
  title: string
  tags: string[]
  matchesImport: true
} {
  const named = nameItem(input)
  return { title: named.title, tags: named.tags, matchesImport: true }
}
