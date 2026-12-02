/**
 * What each copy action puts on the clipboard (spec 04.40 PGS-512). Pure text builders so the web
 * menu, the tests and any other surface agree. Copy link is the bare address, the page link is a
 * typed wikilink that pastes as a chip inside the app, Markdown has front matter off by default and
 * plain text drops formatting and links.
 */
export const COPY_ACTIONS = ['link', 'page-link', 'markdown', 'plain-text'] as const
export type CopyAction = (typeof COPY_ACTIONS)[number]

/** The toast key per action, so each toast names what was copied (rule 6). */
export function copyToastKey(action: CopyAction): string {
  return `copy.toast.${action}`
}

/** The address only (rule 1). The id keeps it stable across renames (rule 5). */
export function copyLinkText(origin: string, pageId: string): string {
  return `${origin.replace(/\/+$/, '')}/p?pageId=${encodeURIComponent(pageId)}`
}

/** A wikilink by title, with the id kept in the label form so it survives a rename. */
export function copyPageLinkText(title: string): string {
  return `[[${title.replace(/[\[\]|]/g, ' ').trim()}]]`
}

/** The page as Markdown; the title is front matter only when asked (rule 3). */
export function copyMarkdownText(input: {
  title: string
  markdown: string
  frontMatter?: boolean
}): string {
  if (!input.frontMatter) return input.markdown
  const title = input.title.replace(/"/g, '\\"')
  return `---\ntitle: "${title}"\n---\n\n${input.markdown}`
}

/** Plain text: no heading marks, emphasis, list markers, code fences or links (rule 4). */
export function copyPlainText(markdown: string): string {
  return markdown
    .replace(/^```.*$/gm, '')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(
      /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g,
      (_m, target: string, label?: string) => label ?? target,
    )
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}[ \t]+/gm, '')
    .replace(/^[ \t]*>[ \t]?/gm, '')
    .replace(/^[ \t]*(?:[-*+]|\d+[.)])[ \t]+(?:\[[ xX]\][ \t]+)?/gm, '')
    .replace(/(\*\*|__)(.*?)\1/g, '$2')
    .replace(/(\*|_)(.*?)\1/g, '$2')
    .replace(/~~(.*?)~~/g, '$1')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}
