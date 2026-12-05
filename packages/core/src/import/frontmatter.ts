/**
 * YAML frontmatter for imported Markdown files, flattened to page properties.
 *
 * Obsidian and most Markdown tools put a page's properties in a `---` block at
 * the top of the file. Our notes table has one typed field for that:
 * `notes.fields`, a flat `Record<string, string>` (the same shape the supertag
 * templates use). So the job here is: parse YAML safely, then flatten every
 * value into a string WITHOUT losing information:
 * - scalars become their string form (`true`, `3`, a date as ISO);
 * - arrays become a comma-separated list (`tags: [a, b]` -> `"a, b"`);
 * - nested objects become compact JSON, so nothing is silently dropped.
 *
 * A malformed frontmatter block is reported and the body is kept intact: the
 * file still imports, the user just sees one warning line about it.
 */
import { parse as parseYaml } from 'yaml'
import { issue, type ImportIssue } from './types'

export interface ParsedFrontmatter {
  /** Flat page properties. Empty when there is no frontmatter. */
  properties: Record<string, string>
  /** The body with the frontmatter block removed. */
  body: string
  /** True when the file started with a `---` block. */
  hadFrontmatter: boolean
  /** Keys whose value was an object and therefore became JSON text. */
  structuredKeys: string[]
  /** Set when the YAML could not be parsed; the body is then the whole file. */
  error?: string
}

/** True when the first non-empty line is a `---` fence. */
function startsWithFence(text: string): boolean {
  const firstLine = text.replace(/^\uFEFF/, '').split(/\r?\n/, 1)[0] ?? ''
  return firstLine.trim() === '---'
}

/**
 * Parse a Markdown file's frontmatter.
 *
 * Only a block that opens on the FIRST line counts, matching Obsidian: a `---`
 * later in the file is a horizontal rule or a table, never frontmatter.
 */
export function parseFrontmatter(text: string): ParsedFrontmatter {
  const normalized = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n')
  if (!startsWithFence(normalized)) {
    return { properties: {}, body: text, hadFrontmatter: false, structuredKeys: [] }
  }
  const lines = normalized.split('\n')
  // Find the closing fence. It must be a line that is exactly `---` (or `...`).
  let end = -1
  for (let i = 1; i < lines.length; i += 1) {
    const line = (lines[i] ?? '').trimEnd()
    if (line === '---' || line === '...') {
      end = i
      break
    }
  }
  if (end === -1) {
    return {
      properties: {},
      body: text,
      hadFrontmatter: true,
      structuredKeys: [],
      error: 'frontmatter opens with --- but never closes; treated as body text',
    }
  }
  const yamlText = lines.slice(1, end).join('\n')
  let parsed: unknown
  try {
    parsed = yamlText.trim() === '' ? {} : parseYaml(yamlText)
  } catch (error) {
    return {
      properties: {},
      body: normalized
        .split('\n')
        .slice(end + 1)
        .join('\n')
        .replace(/^\n/, ''),
      hadFrontmatter: true,
      structuredKeys: [],
      error: `frontmatter is not valid YAML: ${error instanceof Error ? error.message : String(error)}`,
    }
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      properties: {},
      body: normalized
        .split('\n')
        .slice(end + 1)
        .join('\n')
        .replace(/^\n/, ''),
      hadFrontmatter: true,
      structuredKeys: [],
      error: 'frontmatter is not a key/value mapping; ignored',
    }
  }
  const properties: Record<string, string> = {}
  const structuredKeys: string[] = []
  for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
    if (value === null || value === undefined) {
      properties[key] = ''
      continue
    }
    if (typeof value === 'string') {
      properties[key] = value
    } else if (typeof value === 'number' || typeof value === 'boolean') {
      properties[key] = String(value)
    } else if (value instanceof Date) {
      properties[key] = value.toISOString()
    } else if (Array.isArray(value)) {
      properties[key] = value
        .map((item) => (typeof item === 'object' ? JSON.stringify(item) : String(item)))
        .join(', ')
    } else {
      properties[key] = JSON.stringify(value)
      structuredKeys.push(key)
    }
  }
  const body = lines
    .slice(end + 1)
    .join('\n')
    .replace(/^\n/, '')
  return { properties, body, hadFrontmatter: true, structuredKeys }
}

/** Report a frontmatter problem in the shape the dry run collects. */
export function frontmatterIssue(location: string, parsed: ParsedFrontmatter): ImportIssue | null {
  if (!parsed.error) return null
  return issue('warning', 'frontmatter', location, parsed.error)
}
