/**
 * Every relative link in `docs/` against the tree it points at.
 *
 * The reason this is a check and not a one-time sweep: a broken link is invisible until a reader
 * clicks it, and the two ways a tree this size breaks one are boring - a file that moved, and a
 * heading that was renamed under a link to its old slug.
 *
 * The first version of this scan reported 29 broken links. Twenty-eight of them were links inside
 * fenced code blocks and inline code spans - `[url](url)` in a Markdown-mapping doc, `[src](src)` in a
 * sample - which a reader never renders as a link. Stripping code before scanning is the difference
 * between a check people leave on and one they switch off in a week, so the stripping is part of the
 * contract here and has its own fixtures.
 *
 * Pure text work: the caller supplies the documents and a path-exists function, so a fixture is
 * checked exactly the way the real tree is.
 */

export interface DocsLinkDoc {
  /** Path relative to the repository root, e.g. `docs/tasks.md`. */
  readonly path: string
  readonly text: string
}

export interface DocsLinkProblem {
  readonly kind: 'broken-relative-link' | 'unresolved-anchor'
  readonly severity: 'block' | 'warn'
  readonly path: string
  readonly line: number
  readonly target: string
}

export interface DocsLinkCounts {
  readonly docs: number
  readonly relativeLinks: number
  readonly anchorLinks: number
  readonly brokenRelativeLinks: number
  readonly unresolvedAnchors: number
}

export interface DocsLinkAnalysis {
  readonly counts: DocsLinkCounts
  readonly problems: DocsLinkProblem[]
}

export interface DocsLinkInput {
  readonly docs: readonly DocsLinkDoc[]
  /** Whether a repository-relative path exists. The caller owns the filesystem. */
  readonly exists: (repoPath: string) => boolean
}

const FENCED = /^ {0,3}(```|~~~).*?^ {0,3}\1[^\n]*$/gms
const INLINE_CODE = /(`+)[^`\n]*?\1/g
const LINK = /(?<!!)\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g
const HEADING = /^ {0,3}(#{1,6})[ \t]+(.*)$/gm

/** Blank out a span, keeping its newlines so reported line numbers stay true. */
function blank(match: string): string {
  return match.replace(/[^\n]/g, ' ')
}

/** Fenced code blocks removed, inline code kept: a heading may carry a code span and keep its text. */
function withoutFences(text: string): string {
  return text.replace(FENCED, blank)
}

/** The document as a reader sees it: fenced code blocks and inline code spans removed. */
export function withoutCode(text: string): string {
  return withoutFences(text).replace(INLINE_CODE, blank)
}

/**
 * GitHub's heading anchor for one heading's text: lowercase, inline code and link syntax stripped,
 * punctuation dropped, spaces to hyphens. Em dashes go with the punctuation, which is why an
 * "Appendix I — handler inventory (143 files, verified)" heading anchors to
 * `appendix-i--handler-inventory-143-files-verified` with the doubled hyphen.
 */
export function headingAnchor(heading: string): string {
  return heading
    .replace(/`+/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}\-_ ]/gu, '')
    .replace(/ /g, '-')
}

/** Every anchor a document defines, from its headings, ignoring headings inside code. */
export function documentAnchors(text: string): Set<string> {
  const anchors = new Set<string>()
  for (const match of withoutFences(text).matchAll(HEADING))
    anchors.add(headingAnchor(match[2] ?? ''))
  return anchors
}

function dirname(path: string): string {
  const cut = path.lastIndexOf('/')
  return cut === -1 ? '' : path.slice(0, cut)
}

/** Resolve a link target against the document that carries it, as `docs/`-relative path segments. */
export function resolveDocPath(fromPath: string, target: string): string {
  const segments = dirname(fromPath).split('/').filter(Boolean)
  for (const part of target.split('/')) {
    if (part === '' || part === '.') continue
    if (part === '..') segments.pop()
    else segments.push(part)
  }
  return segments.join('/')
}

/** A target that is an example rather than a path: `assets/<assetId>-<safeName>`, `{{ page }}`. */
function isPlaceholder(target: string): boolean {
  return target.includes('<') || target.includes('{{') || target.includes('${')
}

export function checkDocsLinks(input: DocsLinkInput): DocsLinkAnalysis {
  const anchors = new Map<string, Set<string>>()
  for (const doc of input.docs) anchors.set(doc.path, documentAnchors(doc.text))

  const problems: DocsLinkProblem[] = []
  let relativeLinks = 0
  let anchorLinks = 0

  for (const doc of input.docs) {
    const scan = withoutCode(doc.text)
    for (const match of scan.matchAll(LINK)) {
      const target = (match[2] ?? '').trim()
      if (!target || isPlaceholder(target)) continue
      if (/^[a-z][a-z0-9+.-]*:/i.test(target)) continue

      const line = doc.text.slice(0, match.index ?? 0).split('\n').length

      // A link to a heading in the same document: nothing to resolve, but the anchor still has to exist.
      if (target.startsWith('#')) {
        anchorLinks += 1
        if (!anchors.get(doc.path)?.has(target.slice(1).toLowerCase())) {
          problems.push({
            kind: 'unresolved-anchor',
            severity: 'warn',
            path: doc.path,
            line,
            target,
          })
        }
        continue
      }

      const [rawPath, fragment] = target.split('#')
      const path = (rawPath ?? '').replace(/%20/g, ' ')
      const resolved = path ? resolveDocPath(doc.path, path) : doc.path

      relativeLinks += 1
      if (!input.exists(resolved)) {
        problems.push({
          kind: 'broken-relative-link',
          severity: 'block',
          path: doc.path,
          line,
          target,
        })
        continue
      }

      if (!fragment) continue
      anchorLinks += 1
      const defined = anchors.get(resolved)
      // Only a document we were given can be checked for headings; a link out of `docs/` is not ours.
      if (!defined) continue
      if (!defined.has(fragment.toLowerCase())) {
        problems.push({ kind: 'unresolved-anchor', severity: 'warn', path: doc.path, line, target })
      }
    }
  }

  const counts: DocsLinkCounts = {
    docs: input.docs.length,
    relativeLinks,
    anchorLinks,
    brokenRelativeLinks: problems.filter((problem) => problem.kind === 'broken-relative-link')
      .length,
    unresolvedAnchors: problems.filter((problem) => problem.kind === 'unresolved-anchor').length,
  }
  return { counts, problems }
}
