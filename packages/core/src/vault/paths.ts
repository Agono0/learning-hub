/**
 * Archive paths for a vault.
 *
 * Obsidian (and every file system a user might unzip onto) has rules the page
 * tree does not: file names cannot contain `/ \ : * ? " < > |`, cannot end with a
 * dot or space, cannot be a Windows device name, and two siblings may differ only
 * by case on macOS and Windows. Titles are free text, so this module turns a title
 * into a safe, unique file name deterministically, and lays a page tree out as
 * folders.
 *
 * Layout (the "folder note" shape):
 *
 *   Projects.md              the page "Projects"
 *   Projects/Alpha.md        a child page of "Projects"
 *   Projects/Alpha/Spec.md   a grandchild
 *
 * A page with children is a file AND a folder with the same base name. That keeps
 * the page's own text, which a plain "folder = page" layout would have to drop.
 */

const FORBIDDEN = /[\\/:*?"<>|\[\]#^\u0000-\u001f\u007f]/g
const WINDOWS_DEVICE = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i
/** Leaves room for a ` (12)` suffix and the extension inside the common 255 byte limit. */
export const MAX_NAME_CHARS = 120

/** Make one path segment safe. Never returns an empty string. */
export function safeSegment(raw: string, fallback = 'Untitled'): string {
  let name = raw.normalize('NFC').replace(FORBIDDEN, ' ').replace(/\s+/g, ' ').trim()
  // A leading dot hides the file in Obsidian and Unix; a trailing dot or space breaks Windows.
  name = name
    .replace(/^\.+/, '')
    .replace(/[. ]+$/, '')
    .trim()
  if (name.length > MAX_NAME_CHARS) name = Array.from(name).slice(0, MAX_NAME_CHARS).join('').trim()
  if (name === '') return fallback
  if (WINDOWS_DEVICE.test(name)) return `${name}_`
  return name
}

/**
 * Hands out unique names. Uniqueness is case-insensitive and scoped to one folder,
 * so `Notes.md` and `notes.md` never collide when the archive is unzipped on a
 * case-insensitive file system. The second page called "Plan" becomes "Plan (2)".
 */
export class NameAllocator {
  private readonly taken = new Map<string, Set<string>>()

  /** Reserve a name in `folder` (`''` for the root) and return the exact name to use. */
  claim(folder: string, base: string, ext: string): string {
    const key = folder.toLowerCase()
    let used = this.taken.get(key)
    if (!used) {
      used = new Set()
      this.taken.set(key, used)
    }
    let n = 1
    let candidate = `${base}${ext}`
    while (used.has(candidate.toLowerCase())) {
      n += 1
      candidate = `${base} (${n})${ext}`
    }
    used.add(candidate.toLowerCase())
    return candidate
  }

  /** True when the name is already taken (used to reserve a folder name that matches a file). */
  has(folder: string, name: string): boolean {
    return this.taken.get(folder.toLowerCase())?.has(name.toLowerCase()) ?? false
  }
}

export interface TreePage {
  id: string
  parentId: string | null
  title: string
  position: string
}

/**
 * Lay a page tree out as archive paths.
 *
 * Returns `pageId -> path` (with `.md`). Siblings are visited in tree order (by
 * position, then id) so the same tree always produces the same paths, which keeps
 * exports reproducible and diff-friendly. A page whose parent is missing from the
 * set (for example the parent was trashed) is treated as a root page.
 *
 * `flat: true` puts every page in the root folder (names stay unique), the way many
 * Obsidian vaults are kept. The hierarchy is then written to frontmatter by the exporter.
 */
export function layoutPagePaths(
  pages: readonly TreePage[],
  options: { flat?: boolean } = {},
): Map<string, string> {
  const byParent = new Map<string | null, TreePage[]>()
  const ids = new Set(pages.map((p) => p.id))
  for (const page of pages) {
    const parent = page.parentId !== null && ids.has(page.parentId) ? page.parentId : null
    const list = byParent.get(parent) ?? []
    list.push(page)
    byParent.set(parent, list)
  }
  for (const list of byParent.values())
    list.sort((a, b) =>
      a.position < b.position ? -1 : a.position > b.position ? 1 : a.id < b.id ? -1 : 1,
    )
  const alloc = new NameAllocator()
  const out = new Map<string, string>()
  const walk = (parent: string | null, folder: string, seen: Set<string>) => {
    for (const page of byParent.get(parent) ?? []) {
      // A cycle in corrupt data must not loop forever.
      if (seen.has(page.id)) continue
      const base = safeSegment(page.title)
      const file = alloc.claim(folder, base, '.md')
      out.set(page.id, folder ? `${folder}/${file}` : file)
      const children = byParent.get(page.id)
      if (options.flat) {
        // Flat layout: every page sits in the root folder, children follow their parent in
        // tree order. The tree itself travels in the `lh-parent` frontmatter key.
        if (children && children.length > 0) walk(page.id, folder, new Set(seen).add(page.id))
      } else if (children && children.length > 0) {
        const stem = file.slice(0, -'.md'.length)
        // Reserve the folder name so a sibling file or folder cannot take it.
        alloc.claim(folder, stem, '')
        const next = new Set(seen).add(page.id)
        walk(page.id, folder ? `${folder}/${stem}` : stem, next)
      }
    }
  }
  walk(null, '', new Set())
  return out
}

/** Split `a/b/c.md` into `['a/b', 'c.md']`. */
export function splitPath(path: string): [string, string] {
  const slash = path.lastIndexOf('/')
  return slash === -1 ? ['', path] : [path.slice(0, slash), path.slice(slash + 1)]
}

/** The lower-cased extension without the dot, or `''`. */
export function extensionOf(path: string): string {
  const [, name] = splitPath(path)
  const dot = name.lastIndexOf('.')
  return dot <= 0 ? '' : name.slice(dot + 1).toLowerCase()
}

/** File name without its extension. */
export function stemOf(path: string): string {
  const [, name] = splitPath(path)
  const dot = name.lastIndexOf('.')
  return dot <= 0 ? name : name.slice(0, dot)
}

/**
 * Resolve a relative link target against the folder of the file that holds it,
 * the way a Markdown `![](../img/a.png)` is read. Returns null when the target
 * climbs above the archive root.
 */
export function resolveRelative(fromPath: string, target: string): string | null {
  const [folder] = splitPath(fromPath)
  const parts = target.startsWith('/') ? [] : folder === '' ? [] : folder.split('/')
  for (const part of target.replace(/\\/g, '/').split('/')) {
    if (part === '' || part === '.') continue
    if (part === '..') {
      if (parts.length === 0) return null
      parts.pop()
    } else parts.push(part)
  }
  return parts.length === 0 ? null : parts.join('/')
}

/** Percent-encode a path for use inside a Markdown link destination, keeping `/`. */
export function encodePathForLink(path: string): string {
  return path
    .split('/')
    .map((s) => encodeURIComponent(s).replace(/[()]/g, (c) => (c === '(' ? '%28' : '%29')))
    .join('/')
}

/** Decode a link destination written by `encodePathForLink` (or by hand). Never throws. */
export function decodePathFromLink(target: string): string {
  try {
    return decodeURIComponent(target)
  } catch {
    return target
  }
}
