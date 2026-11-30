/**
 * Turning one page body into vault Markdown.
 *
 * `exportMarkdown` (blocks/markdown.ts) already writes the block tree as Markdown.
 * Two things in a page body point outside the page and need a vault-specific form:
 *
 *   1. Page mentions. Inside the app a mention may hold a page id. The vault form
 *      is `[[Title]]`, which Obsidian resolves by name. When two pages share a
 *      title, `[[Title]]` would be ambiguous, so the link is written with the full
 *      path instead: `[[Projects/Alpha|Alpha]]`.
 *   2. Attachments. An image block holds `lh-file:<id>`; the vault form is a link
 *      to the file inside `attachments/`.
 *
 * No second Markdown writer is introduced: mentions are rewritten on the block
 * runs BEFORE `exportMarkdown` runs, and attachment sources are rewritten on the
 * block props. The Markdown text itself always comes from `exportMarkdown`.
 */
import type { BlockRegistry } from '../blocks/registry'
import { exportMarkdown } from '../blocks/markdown'
import { normalizeRuns, type Run } from '../blocks/text'
import type { Block } from '../blocks/tree'
import { normalizePageTarget } from '../pages/links'
import { FILE_SRC_SCHEME } from './types'
import { encodePathForLink } from './paths'

export interface BodyTarget {
  id: string
  title: string
  /** Archive path with `.md`. */
  path: string
}

export interface BodyContext {
  /** Pages that are part of the export, by id. */
  pages: ReadonlyMap<string, BodyTarget>
  /** Titles shared by more than one page (normalized), which need path links. */
  ambiguousTitles: ReadonlySet<string>
  /** Attachment id -> archive path. */
  filePaths: ReadonlyMap<string, string>
}

/** Titles and aliases that more than one page claims, for `BodyContext.ambiguousTitles`. */
export function findAmbiguousTitles(
  pages: readonly { id: string; title: string; aliases?: readonly string[] }[],
): Set<string> {
  const owners = new Map<string, Set<string>>()
  for (const p of pages) {
    for (const name of [p.title, ...(p.aliases ?? [])]) {
      const key = normalizePageTarget(name)
      if (!key) continue
      const set = owners.get(key) ?? new Set()
      set.add(p.id)
      owners.set(key, set)
    }
  }
  const out = new Set<string>()
  for (const [key, set] of owners) if (set.size > 1) out.add(key)
  return out
}

/** The path inside `[[...]]`: no extension, as Obsidian writes it. */
export function linkPathOf(path: string): string {
  return path.replace(/\.md$/i, '')
}

const UNSAFE_IN_WIKILINK = /[|\][\n#^]/

function mentionRun(run: Run, ctx: BodyContext): Run {
  const ref = run.ref
  if (!ref || ref.kind !== 'page') return run
  const target = ref.pageId ? ctx.pages.get(ref.pageId) : undefined
  // A mention without an id is already a plain `[[Title]]` and stays as it is.
  if (!ref.pageId) return run
  if (!target) {
    // The page is gone (trashed or outside a partial export): keep the words, drop the link.
    return { t: ref.alias ?? ref.title ?? 'Missing page' }
  }
  const alias = ref.alias && !UNSAFE_IN_WIKILINK.test(ref.alias) ? ref.alias : undefined
  const ambiguous =
    ctx.ambiguousTitles.has(normalizePageTarget(target.title)) ||
    UNSAFE_IN_WIKILINK.test(target.title)
  if (ambiguous) {
    const shown = UNSAFE_IN_WIKILINK.test(target.title) ? undefined : target.title
    return { ...run, ref: { kind: 'page', title: linkPathOf(target.path), alias: alias ?? shown } }
  }
  return { ...run, ref: { kind: 'page', title: target.title, alias } }
}

/** Rewrite blocks so `exportMarkdown` writes vault links. Input blocks are not mutated. */
export function prepareBlocksForVault(blocks: readonly Block[], ctx: BodyContext): Block[] {
  return blocks.map((block) => {
    let next = block
    if (block.text.some((r) => r.ref?.kind === 'page' && r.ref.pageId)) {
      next = { ...next, text: normalizeRuns(block.text.map((r) => mentionRun(r, ctx))) }
    }
    if (block.type === 'image' && typeof block.props.src === 'string') {
      const src = block.props.src
      if (src.startsWith(FILE_SRC_SCHEME)) {
        const path = ctx.filePaths.get(src.slice(FILE_SRC_SCHEME.length))
        next = {
          ...next,
          // The path is written percent-encoded by the Markdown writer's link rules; keep it raw
          // here and let `vaultAttachmentLinks` choose the final embed form.
          props: { ...next.props, src: path ? `${FILE_SRC_SCHEME}${path}` : '' },
        }
      }
    }
    return next
  })
}

/**
 * Convert the `lh-file:<path>` image placeholders written above into the final vault
 * form. `![[attachments/a.png]]` is the Obsidian embed; when the image has an alt text
 * that differs from the file name, the standard `![alt](path)` form is kept instead so
 * the alt text survives (an Obsidian embed has nowhere to put it).
 */
export function vaultAttachmentLinks(markdown: string): string {
  return markdown.replace(
    /^(\s*(?:<!--lh:block [^\n]*?-->)?)!\[((?:\\.|[^\]\\])*)\]\(lh-file:([^)\n]*)\)/gm,
    (_all, lead: string, alt: string, path: string) => {
      const decoded = path.replace(/%28/g, '(').replace(/%29/g, ')')
      let raw = decoded
      try {
        raw = decodeURIComponent(decoded)
      } catch {
        raw = decoded
      }
      const name = raw.slice(raw.lastIndexOf('/') + 1)
      const plainAlt = alt.replace(/\\(.)/g, '$1')
      if (plainAlt === '' || plainAlt === name) return `${lead}![[${raw}]]`
      return `${lead}![${alt}](${encodePathForLink(raw)})`
    },
  )
}

/** Full conversion of one page body. */
export function blocksToVaultMarkdown(
  registry: BlockRegistry,
  blocks: readonly Block[],
  ctx: BodyContext,
): string {
  const prepared = prepareBlocksForVault(blocks, ctx)
  const map = new Map(prepared.map((b) => [b.id, b]))
  return vaultAttachmentLinks(exportMarkdown(registry, map))
}
