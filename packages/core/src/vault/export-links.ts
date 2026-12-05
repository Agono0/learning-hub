/**
 * Link style for exported notes.
 *
 * The default vault form is `[[wikilinks]]` and `![[embeds]]`, which Obsidian reads best.
 * Other tools (static site generators, GitHub, editors) only know standard Markdown links,
 * so the export can write them instead: `[shown text](Folder/Other%20Note.md#Heading)` and
 * `![name](attachments/a.png)`. Paths are from the vault root and percent-encoded, which is
 * what Obsidian writes when "Use [[Wikilinks]]" is off, and what the importer resolves.
 *
 * This runs on the finished page Markdown through `rewriteLinks`, the same scanner the
 * importer uses, so code is never touched and import and export agree on what a link is.
 * A link that does not point at an exported note or file is left as a wikilink: a broken
 * Markdown link would be worse than one Obsidian can still show as unresolved.
 */
import { normalizePageTarget } from '../pages/links'
import { encodePathForLink } from './paths'
import { rewriteLinks, embedWidth, type WikiLink } from './wikilinks'

export type LinkStyle = 'wikilink' | 'markdown'

export interface LinkTargets {
  /** Exported note paths, with `.md`. */
  pagePaths: readonly string[]
  /** Exported attachment paths, e.g. `attachments/a.png`. */
  filePaths: readonly string[]
}

/** Escape the characters that would end Markdown link text. */
const linkText = (s: string) => s.replace(/[\\[\]]/g, (c) => `\\${c}`)

export function wikilinksToMarkdownLinks(markdown: string, targets: LinkTargets): string {
  if (!markdown.includes('[[')) return markdown
  const byPath = new Map<string, string>()
  const byTitle = new Map<string, string[]>()
  for (const p of targets.pagePaths) {
    const noExt = p.replace(/\.md$/i, '')
    byPath.set(noExt.toLowerCase(), p)
    const title = normalizePageTarget(noExt.slice(noExt.lastIndexOf('/') + 1))
    byTitle.set(title, [...(byTitle.get(title) ?? []), p])
  }
  const files = new Map(targets.filePaths.map((p) => [p.toLowerCase(), p]))
  const findNote = (target: string): string | null => {
    const hit = byPath.get(target.toLowerCase())
    if (hit) return hit
    if (target.includes('/')) return null
    const same = byTitle.get(normalizePageTarget(target)) ?? []
    return same.length === 1 ? (same[0] as string) : null
  }
  return rewriteLinks(markdown, (link: WikiLink) => {
    if (link.target === '') return null // [[#Heading]]: stays a wikilink
    if (link.kind === 'embed') {
      const file = files.get(link.target.toLowerCase())
      if (!file) return null
      const name = file.slice(file.lastIndexOf('/') + 1)
      const alt = embedWidth(link.alias) === null && link.alias ? link.alias : name
      return `![${linkText(alt)}](${encodePathForLink(file)})`
    }
    if (link.kind !== 'wikilink') return null
    const note = findNote(link.target)
    if (!note) return null
    const hash =
      link.anchor && !link.anchor.startsWith('^') ? `#${encodeURIComponent(link.anchor)}` : ''
    const shown = link.alias || link.target.slice(link.target.lastIndexOf('/') + 1)
    return `[${linkText(shown)}](${encodePathForLink(note)}${hash})`
  })
}
