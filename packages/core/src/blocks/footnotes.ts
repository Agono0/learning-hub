/**
 * Footnote references and definitions for the live preview (PR-A, lane IDE).
 *
 * Obsidian/CommonMark-flavoured footnotes, presentation only: the model keeps the
 * literal Markdown (`[^label]` inline, `[^label]: body` at a line start), and the
 * live preview numbers and renders them. Nothing here migrates stored text.
 *
 * Rules:
 *  - A label is any run of characters without whitespace or `]` (Arabic included).
 *  - A definition starts a line: `[^label]: body` with up to three leading spaces.
 *  - A reference is `[^label]` anywhere else, but never inside a fenced code block
 *    and never when the `[` is escaped by an odd run of backslashes.
 *  - Numbers follow the order of first reference; definitions nobody references
 *    are appended in document order (Obsidian renders them too).
 */
export interface FootnoteRef {
  label: string
  /** UTF-16 offset of the `[` in the scanned text. */
  index: number
}

export interface FootnoteDefinition {
  label: string
  body: string
  /** Zero-based line the definition starts on. */
  line: number
}

export interface FootnoteEntry {
  label: string
  /** 1-based display number. */
  n: number
  /** How many times the label is referenced. */
  refCount: number
  /** Definition body, or null when the label is referenced but never defined. */
  body: string | null
  /** Line of the definition, or null when undefined. */
  defLine: number | null
}

const DEF_RE = /^ {0,3}\[\^([^\]\s]+)\]:[ \t]?(.*)$/
const REF_RE = /\[\^([^\]\s]+)\]/g

/** Parse one line as a footnote definition. Returns null for any other line. */
export function parseFootnoteDefinitionLine(
  line: string,
): { label: string; body: string } | null {
  const m = DEF_RE.exec(line)
  return m ? { label: m[1], body: m[2] } : null
}

function isEscaped(text: string, index: number): boolean {
  let backslashes = 0
  for (let i = index - 1; i >= 0 && text[i] === '\\'; i--) backslashes++
  return backslashes % 2 === 1
}

/**
 * Find footnote references in a text fragment. Fragments are single blocks, so
 * definition lines and fences are the caller's concern; escaping is honored here.
 */
export function findFootnoteRefs(text: string): FootnoteRef[] {
  const out: FootnoteRef[] = []
  REF_RE.lastIndex = 0
  let m: RegExpExecArray | null
  while ((m = REF_RE.exec(text)) !== null) {
    if (isEscaped(text, m.index)) continue
    out.push({ label: m[1], index: m.index })
  }
  return out
}

/**
 * Scan a whole Markdown document: collect definitions (line starts, outside fences)
 * and references (anywhere else, outside fences), then number them.
 */
export function collectFootnotes(doc: string): FootnoteEntry[] {
  const defs: FootnoteDefinition[] = []
  const refs: FootnoteRef[] = []
  let inFence = false
  let fenceMarker = ''
  const lines = doc.replace(/\r\n?/g, '\n').split('\n')
  let offset = 0
  for (let lineNo = 0; lineNo < lines.length; lineNo++) {
    const line = lines[lineNo]
    const fence = /^\s*(`{3,}|~{3,})/.exec(line)
    if (fence) {
      if (!inFence) {
        inFence = true
        fenceMarker = fence[1][0]
      } else if (fence[1][0] === fenceMarker) {
        inFence = false
      }
      offset += line.length + 1
      continue
    }
    if (!inFence) {
      const def = parseFootnoteDefinitionLine(line)
      if (def) {
        defs.push({ label: def.label, body: def.body, line: lineNo })
      } else {
        for (const ref of findFootnoteRefs(line)) {
          refs.push({ label: ref.label, index: offset + ref.index })
        }
      }
    }
    offset += line.length + 1
  }

  const order: string[] = []
  const refCount = new Map<string, number>()
  for (const ref of refs) {
    refCount.set(ref.label, (refCount.get(ref.label) ?? 0) + 1)
    if (!order.includes(ref.label)) order.push(ref.label)
  }
  // Unreferenced definitions keep rendering, after the referenced ones, in doc order.
  for (const def of defs) {
    if (!order.includes(def.label)) order.push(def.label)
  }
  const defByLabel = new Map<string, FootnoteDefinition>()
  for (const def of defs) {
    // First definition wins; later duplicates are inert, like most Markdown flavors.
    if (!defByLabel.has(def.label)) defByLabel.set(def.label, def)
  }
  return order.map((label, i) => ({
    label,
    n: i + 1,
    refCount: refCount.get(label) ?? 0,
    body: defByLabel.get(label)?.body ?? null,
    defLine: defByLabel.get(label)?.line ?? null,
  }))
}
