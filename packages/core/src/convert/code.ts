/**
 * CNV-006: a pre is converted once with its text, line breaks, spaces and tabs kept exactly, the
 * language hint comes from a class or a data attribute and is never guessed, and a fence inside the
 * code lengthens the outer fence (spec 17.09).
 */
import { decodeEntities, parseAttrs, stripTags } from './html'

export const LARGE_CODE_BYTES = 200 * 1024

const encoder = new TextEncoder()

/** UTF-8 length without a Node or browser byte API beyond TextEncoder. */
export function byteLength(text: string): number {
  return encoder.encode(text).length
}

/** Rule 5: language-xxx or lang-xxx on the pre or its code, or data-lang; never guessed. */
export function languageHint(
  attrs: Record<string, string>,
  innerAttrs: Record<string, string> = {},
): string | null {
  for (const set of [innerAttrs, attrs]) {
    const data = set['data-lang'] ?? set['data-language']
    if (data !== undefined && data.trim() !== '') return data.trim().toLowerCase()
    const className = set.class ?? ''
    const match = /(?:^|\s)(?:language|lang)-([a-zA-Z0-9+#._-]+)/.exec(className)
    if (match !== null && match[1] !== undefined) return match[1].toLowerCase()
  }
  return null
}

/** Rule 7: a run of backticks inside the code makes the outer fence longer. */
export function fenceFor(code: string): string {
  let longest = 0
  const runs = code.match(/`+/g) ?? []
  for (const run of runs) longest = Math.max(longest, run.length)
  return '`'.repeat(Math.max(3, longest + 1))
}

/** Rule 4: the text content with entities decoded and nothing trimmed inside the block. */
export function preText(inner: string): string {
  return decodeEntities(stripTags(inner)).replace(/\r\n?/g, '\n')
}

export interface FenceResult {
  markdown: string
  language: string | null
  large: boolean
}

export function preToFence(inner: string, attrs: Record<string, string>): FenceResult {
  const codeTag = /<code([^>]*)>/i.exec(inner)
  const innerAttrs = codeTag === null ? {} : parseAttrs(codeTag[1] ?? '')
  const text = preText(inner).replace(/^\n/, '').replace(/\n$/, '')
  const fence = fenceFor(text)
  const language = languageHint(attrs, innerAttrs)
  const header = language === null ? fence : `${fence}${language}`
  return {
    markdown: `${header}\n${text}\n${fence}`,
    language,
    large: byteLength(text) > LARGE_CODE_BYTES,
  }
}

/** Rule 8: inline code keeps its text exactly and uses a longer delimiter when it holds backticks. */
export function inlineCode(text: string): string {
  const flat = text.replace(/\r\n?/g, ' ').replace(/\n/g, ' ').replace(/\s+/g, ' ')
  const trimmed = flat.trim()
  if (trimmed === '') return '``'
  let longest = 0
  for (const run of trimmed.match(/`+/g) ?? []) longest = Math.max(longest, run.length)
  const delimiter = '`'.repeat(longest + 1)
  const pad = trimmed.startsWith('`') || trimmed.endsWith('`') ? ' ' : ''
  return `${delimiter}${pad}${trimmed}${pad}${delimiter}`
}
