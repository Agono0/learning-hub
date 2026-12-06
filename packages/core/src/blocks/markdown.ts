/**
 * Block tree <-> Markdown (BLK-009, BLK-021).
 *
 * The goal is a lossless round trip for everything the model can hold, while the file
 * stays ordinary Markdown that other tools can read. The format:
 *
 *   - Nesting is two spaces of indent per level, for every block type.
 *   - Headings `#` to `###`, bullets `-`, numbers `1.`, tasks `- [ ]` / `- [x]`,
 *     quotes `> `, callouts `> [!kind] `, fences, `$$` equations, `---`, `![alt](src)`.
 *   - Anything Markdown cannot say (toggles, plugin types, unsupported blocks, extra
 *     props, image captions) is written with a carrier comment that holds the full
 *     props and, when the visible form cannot hold it, the text runs:
 *         <!--lh:block {"type":"toggle","props":{"open":true}}-->Toggle text
 *     For fences, equations and dividers the carrier sits on its own line just above.
 *     Another tool that ignores comments still sees the visible text.
 *   - Inline text uses `markdown-inline.ts`.
 *   - Blocks that are not list items are followed by a blank line, so two paragraphs
 *     never merge when read back. A paragraph with no text is a bare carrier.
 *
 * Import never throws. It reports what it had to change in `warnings`: nesting past the
 * depth cap is flattened to the cap, and an unreadable carrier is ignored (the visible
 * text is kept).
 */
import {
  DEFAULT_MAX_DEPTH,
  MIN_MAX_DEPTH,
  UNSUPPORTED_TYPE,
  type BlockProps,
  type BlockRegistry,
} from './registry'
import { calloutMarker, parseCalloutFirstLine } from './callouts'
import {
  escapeInline,
  markdownToRuns,
  parseDestination,
  runsToMarkdown,
  textToMarkdownLines,
  urlForLink,
} from './markdown-inline'
import { positionsBetween } from './order'
import { endsWithBlockIdToken, takeBlockIdToken } from './refs'
import { isBlockId } from './ids'
import { childrenOf, parseBlock, type Block, type BlockMap } from './tree'
import { textToRuns, toPlainText, type Runs } from './text'

const CARRIER = '<!--lh:block '
const LIST_TYPES = new Set(['bulleted_list_item', 'numbered_list_item', 'to_do'])

function jsonComment(value: unknown): string {
  // Keep the JSON from ending the comment (`--`, `>`) or the line.
  return JSON.stringify(value).replace(/-/g, '\\u002d').replace(/>/g, '\\u003e')
}

function stripVersion(props: BlockProps): BlockProps {
  const { _v: _ignored, ...rest } = props
  return rest
}

function sameJson(a: unknown, b: unknown): boolean {
  return JSON.stringify(sortKeys(a)) === JSON.stringify(sortKeys(b))
}

function sortKeys(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(sortKeys)
  if (v && typeof v === 'object') {
    return Object.fromEntries(
      Object.entries(v as Record<string, unknown>)
        .sort(([x], [y]) => (x < y ? -1 : x > y ? 1 : 0))
        .map(([k, val]) => [k, sortKeys(val)]),
    )
  }
  return v
}

export interface MarkdownExportOptions {
  /** Export only this block's subtree (a null root exports the whole page). */
  rootId?: string | null
  /** The page whose blocks to export when `blocks` holds several pages. */
  pageId?: string
  /**
   * Write `^ID` tokens (at the end of a block's last text line, or on its own line for blocks with
   * no text line). `true` writes one for every block, a set writes one for the listed block ids
   * only. Off by default: ids appear in the file only when something asks for them.
   */
  blockIds?: boolean | ReadonlySet<string>
}

/** Export live blocks as Markdown. Deleted blocks are skipped with their subtrees. */
export function exportMarkdown(
  registry: BlockRegistry,
  blocks: BlockMap,
  opts: MarkdownExportOptions = {},
): string {
  const out: string[] = []
  const visible = new Map(
    [...blocks].filter(([, b]) => opts.pageId === undefined || b.pageId === opts.pageId),
  )
  const walk = (parentId: string | null, depth: number) => {
    const siblings = childrenOf(visible, parentId)
    // Numbered items count within an unbroken run of numbered siblings, like Markdown readers do.
    let run = 0
    siblings.forEach((block) => {
      run = block.type === 'numbered_list_item' ? run + 1 : 0
      writeBlockWithToken(registry, block, depth, run, out, wantsToken(opts, block))
      walk(block.id, depth + 1)
    })
  }
  if (opts.rootId) {
    const root = visible.get(opts.rootId)
    if (root) {
      writeBlockWithToken(registry, root, 0, 1, out, wantsToken(opts, root))
      walk(root.id, 1)
    }
  } else walk(null, 0)
  return out.join('\n').replace(/\n+$/, '') + (out.length > 0 ? '\n' : '')
}

function wantsToken(opts: MarkdownExportOptions, block: Block): boolean {
  if (!isBlockId(block.id)) return false
  const want = opts.blockIds
  return want === true || (want instanceof Set && want.has(block.id))
}

const OWN_LINE_TYPES = new Set(['code', 'equation', 'divider', 'image'])

/**
 * Write one block, then add its `^ID` token when asked. A text that itself ends in something that
 * reads like a token gets its `^` escaped, so a plain export never invents an id on re-import.
 */
function writeBlockWithToken(
  registry: BlockRegistry,
  block: Block,
  depth: number,
  ordinal: number,
  out: string[],
  token: boolean,
): void {
  const start = out.length
  writeBlock(registry, block, depth, ordinal, out)
  let last = out.length - 1
  while (last > start && out[last] === '') last--
  const ownLine = OWN_LINE_TYPES.has(block.type) || block.text.length === 0
  if (!ownLine && last >= start && endsWithBlockIdToken(out[last])) {
    out[last] = out[last].replace(/(^|[ \t])\^(?=[0-9A-Za-z]{26}[ \t]*$)/, '$1\\^')
  }
  if (!token) return
  const id = block.id
  if (ownLine || last < start) {
    out.splice(last + 1, 0, `${'  '.repeat(depth)}^${id}`)
  } else {
    out[last] = `${out[last]} ^${id}`
  }
}

function writeBlock(
  registry: BlockRegistry,
  block: Block,
  depth: number,
  ordinal: number,
  out: string[],
): void {
  const indent = '  '.repeat(depth)
  const spec = registry.get(block.type)
  const isUnsupported = block.type === UNSUPPORTED_TYPE || !spec
  const props = stripVersion(block.props)

  // Decide whether a carrier is needed: types Markdown cannot say, or props the syntax does not carry.
  let carrier: Record<string, unknown> | null = null
  if (isUnsupported) {
    carrier = {
      type: block.props.originalType ?? '',
      props: block.props.originalProps ?? {},
      text: block.props.originalText ?? [],
    }
  } else if (spec.markdown?.carrierOnly) {
    carrier = { type: block.type, props }
  } else {
    const syntax = new Set(spec.markdown?.syntaxProps ?? [])
    const extra = Object.keys(props).filter(
      (k) => !syntax.has(k) && !sameJson(props[k], spec.defaultProps[k]),
    )
    if (extra.length > 0) carrier = { type: block.type, props }
  }
  const textLossy = block.type === 'image' && block.text.length > 0
  if (carrier && textLossy) carrier.text = block.text
  else if (textLossy) carrier = { type: block.type, props, text: block.text }
  const tag = carrier ? `${CARRIER}${jsonComment(carrier)}-->` : ''

  // Unsupported and carrier only blocks are written as a paragraph line holding the carrier and the visible text.
  if (isUnsupported || spec.markdown?.carrierOnly) {
    // A carrier only block keeps its words in props, so the plain text is what a reader sees here.
    const plain = !isUnsupported && block.text.length === 0 ? (spec.toPlainText?.(block) ?? '') : ''
    const lines = isUnsupported
      ? ['']
      : block.text.length > 0
        ? textToMarkdownLines(block.text)
        : [plain]
    pushLines(out, indent, '', tag, lines)
    if (!LIST_TYPES.has(block.type)) out.push('')
    return
  }

  switch (block.type) {
    case 'heading': {
      const level = Math.min(3, Math.max(1, Number(props.level) || 1))
      pushLines(out, indent, `${'#'.repeat(level)} `, tag, textToMarkdownLines(block.text))
      out.push('')
      return
    }
    case 'bulleted_list_item':
      pushLines(out, indent, '- ', tag, textToMarkdownLines(block.text))
      return
    case 'numbered_list_item':
      pushLines(out, indent, `${ordinal}. `, tag, textToMarkdownLines(block.text))
      return
    case 'to_do':
      pushLines(
        out,
        indent,
        props.checked ? '- [x] ' : '- [ ] ',
        tag,
        textToMarkdownLines(block.text),
      )
      return
    case 'quote':
      pushQuote(out, indent, '> ', tag, textToMarkdownLines(block.text))
      return
    case 'callout': {
      pushQuote(
        out,
        indent,
        `> ${calloutMarker(String(props.kind), props.fold)} `,
        tag,
        textToMarkdownLines(block.text),
      )
      return
    }
    case 'code': {
      const text = toPlainText(block.text)
      const longest = Math.max(2, ...(text.match(/`+/g) ?? []).map((r) => r.length))
      const fence = '`'.repeat(longest + 1)
      const lang = typeof props.language === 'string' ? props.language.replace(/[\s`]/g, '') : ''
      if (tag) out.push(`${indent}${tag}`)
      out.push(`${indent}${fence}${lang}`)
      if (text.length > 0)
        for (const l of text.split('\n')) out.push(l === '' ? '' : `${indent}${l}`)
      out.push(`${indent}${fence}`, '')
      return
    }
    case 'equation': {
      const tex = typeof props.tex === 'string' ? props.tex : ''
      // A line that is just `$$` would close the block early, so such a tex travels in the carrier.
      const needsCarrier = /^\s*\$\$\s*$/m.test(tex)
      const useTag = needsCarrier ? `${CARRIER}${jsonComment({ type: 'equation', props })}-->` : tag
      if (useTag) out.push(`${indent}${useTag}`)
      out.push(`${indent}$$`)
      if (!needsCarrier && tex.length > 0)
        for (const l of tex.split('\n')) out.push(l === '' ? '' : `${indent}${l}`)
      out.push(`${indent}$$`, '')
      return
    }
    case 'divider':
      if (tag) out.push(`${indent}${tag}`)
      out.push(`${indent}---`, '')
      return
    case 'image': {
      const alt = typeof props.alt === 'string' ? props.alt : ''
      const src = typeof props.src === 'string' ? props.src : ''
      out.push(`${indent}${tag}![${escapeInline(alt)}](${urlForLink(src)})`, '')
      return
    }
    default: {
      // paragraph and any registered type with a plain text body.
      const lines = textToMarkdownLines(block.text)
      const empty = block.text.length === 0
      const useTag =
        tag ||
        (empty && block.type === 'paragraph'
          ? `${CARRIER}${jsonComment({ type: 'paragraph', props })}-->`
          : '')
      if (block.type !== 'paragraph' && !tag) {
        pushLines(
          out,
          indent,
          '',
          `${CARRIER}${jsonComment({ type: block.type, props })}-->`,
          lines,
        )
      } else pushLines(out, indent, '', useTag, lines)
      out.push('')
    }
  }
}

function pushLines(
  out: string[],
  indent: string,
  marker: string,
  tag: string,
  lines: string[],
): void {
  lines.forEach((line, i) => {
    out.push(i === 0 ? `${indent}${marker}${tag}${line}` : `${indent}  ${line}`)
  })
}

function pushQuote(
  out: string[],
  indent: string,
  marker: string,
  tag: string,
  lines: string[],
): void {
  lines.forEach((line, i) =>
    out.push(i === 0 ? `${indent}${marker}${tag}${line}` : `${indent}> ${line}`),
  )
  out.push('')
}

// ─── Import ─────────────────────────────────────────────────────────────────

export interface MarkdownImportOptions {
  pageId: string
  /** Id factory, normally `newBlockId`. */
  newId: () => string
  now?: number
  maxDepth?: number
}

export interface MarkdownImportResult {
  blocks: Block[]
  warnings: string[]
}

interface Draft {
  depth: number
  refId: string | null
  raw: { type: string; props?: unknown; text?: Runs }
}

function parseCarrier(content: string): { carrier: Record<string, unknown> | null; rest: string } {
  if (!content.startsWith(CARRIER)) return { carrier: null, rest: content }
  const end = content.indexOf('-->')
  if (end < 0) return { carrier: null, rest: content }
  try {
    const value = JSON.parse(content.slice(CARRIER.length, end)) as unknown
    if (
      value &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      typeof (value as { type?: unknown }).type === 'string'
    ) {
      return { carrier: value as Record<string, unknown>, rest: content.slice(end + 3) }
    }
  } catch {
    // fall through: keep the visible text
  }
  return { carrier: null, rest: content.slice(end + 3) }
}

function endsWithOddBackslashes(s: string): boolean {
  let n = 0
  for (let i = s.length - 1; i >= 0 && s[i] === '\\'; i--) n++
  return n % 2 === 1
}

/** Read Markdown into blocks. Never throws. */
export function importMarkdown(
  registry: BlockRegistry,
  md: string,
  opts: MarkdownImportOptions,
): MarkdownImportResult {
  const warnings: string[] = []
  const cap = Math.max(
    MIN_MAX_DEPTH,
    Math.min(opts.maxDepth ?? DEFAULT_MAX_DEPTH, DEFAULT_MAX_DEPTH),
  )
  const lines = md.replace(/\r\n?/g, '\n').split('\n')
  const drafts: Draft[] = []
  let pendingCarrier: Record<string, unknown> | null = null
  let lastWasParagraph = false

  const add = (
    depth: number,
    type: string,
    props: Record<string, unknown>,
    text: Runs,
    carrier: Record<string, unknown> | null,
    refId: string | null = null,
  ) => {
    const useCarrier = carrier && typeof carrier.type === 'string'
    const raw = useCarrier
      ? {
          type: carrier.type as string,
          props: carrier.props ?? props,
          text: Array.isArray(carrier.text) ? (carrier.text as Runs) : text,
        }
      : { type, props, text }
    drafts.push({ depth, raw, refId })
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (line.trim() === '') {
      lastWasParagraph = false
      continue
    }
    const spaces = /^ */.exec(line)![0].length
    const depth = Math.floor(spaces / 2)
    let content = line.slice(spaces)

    // A carrier alone on a line applies to the next block when that block is a fence, an equation
    // or a divider (they have no room for it on their own line). Otherwise it is a block by itself:
    // an empty paragraph, or an unsupported block whose data lives entirely in the carrier.
    if (content.startsWith(CARRIER)) {
      const { carrier, rest } = parseCarrier(content)
      if (rest.trim() === '' && carrier) {
        const next = (lines[i + 1] ?? '').trim()
        if (/^`{3,}/.test(next) || next === '$$' || /^-{3,}$/.test(next)) {
          pendingCarrier = carrier
        } else {
          add(depth, 'paragraph', {}, [], carrier)
          lastWasParagraph = false
        }
        continue
      }
    }

    // A line that is only `^ID` names the block just above it (blocks with no text line, or by choice).
    const ownToken = /^\^([0-9A-Za-z]{26})\s*$/.exec(content)
    const ownId = ownToken ? takeBlockIdToken(content).id : null
    if (ownId && drafts.length > 0 && drafts[drafts.length - 1].refId === null) {
      drafts[drafts.length - 1].refId = ownId
      continue
    }

    // Fenced code.
    const fence = /^(`{3,})([^`\s]*)\s*$/.exec(content)
    if (fence) {
      const body: string[] = []
      let j = i + 1
      while (j < lines.length) {
        const l = lines[j]
        if (l.slice(spaces).trimEnd() === fence[1] || l.trim() === fence[1]) break
        body.push(l.startsWith(' '.repeat(spaces)) ? l.slice(spaces) : l.trimStart())
        j++
      }
      i = j
      add(
        depth,
        'code',
        { language: fence[2], wrap: false },
        body.length > 0 ? textToRuns(body.join('\n')) : [],
        pendingCarrier,
      )
      pendingCarrier = null
      lastWasParagraph = false
      continue
    }
    // Equation block.
    if (content.trim() === '$$') {
      const body: string[] = []
      let j = i + 1
      while (j < lines.length && lines[j].trim() !== '$$') {
        body.push(
          lines[j].startsWith(' '.repeat(spaces)) ? lines[j].slice(spaces) : lines[j].trimStart(),
        )
        j++
      }
      i = j
      add(depth, 'equation', { tex: body.join('\n') }, [], pendingCarrier)
      pendingCarrier = null
      lastWasParagraph = false
      continue
    }
    if (/^-{3,}\s*$/.test(content) || /^\*{3,}\s*$/.test(content)) {
      add(depth, 'divider', {}, [], pendingCarrier)
      pendingCarrier = null
      lastWasParagraph = false
      continue
    }

    // Quote and callout: a group of lines that start with ">".
    if (content.startsWith('>')) {
      const group: string[] = []
      let j = i
      while (j < lines.length && lines[j].slice(spaces).startsWith('>')) {
        group.push(lines[j].slice(spaces).replace(/^> ?/, ''))
        j++
      }
      i = j - 1
      const quoteTail = takeBlockIdToken(group[group.length - 1])
      group[group.length - 1] = quoteTail.text
      let first = group[0]
      const marker = parseCalloutFirstLine(first)
      const callout = marker?.known ? marker : null
      const { carrier, rest } = parseCarrier(callout ? callout.title : first)
      first = rest
      const text = markdownToRuns([first, ...group.slice(1)].join('\n'))
      if (callout) {
        const props = callout.fold
          ? { kind: callout.kind, fold: callout.fold }
          : { kind: callout.kind }
        add(depth, 'callout', props, text, carrier ?? pendingCarrier, quoteTail.id)
      } else add(depth, 'quote', {}, text, carrier ?? pendingCarrier, quoteTail.id)
      pendingCarrier = null
      lastWasParagraph = false
      continue
    }

    // Reading a logical line: lines ending in an odd run of backslashes continue on the next line.
    const readLogical = (first: string): string => {
      let text = first
      while (endsWithOddBackslashes(text) && i + 1 < lines.length) {
        i++
        text += `\n${lines[i].trimStart() === '' ? '' : lines[i].trimStart()}`
      }
      return text
    }

    const heading = /^(#{1,3}) (.*)$/.exec(content)
    const task = /^[-+*] \[( |x|X)\] (.*)$/.exec(content)
    const bullet = /^[-+*] (.*)$/.exec(content)
    const numbered = /^\d{1,9}[.)] (.*)$/.exec(content)

    if (heading) {
      const { carrier, rest } = parseCarrier(heading[2])
      const tk = takeBlockIdToken(readLogical(rest))
      add(
        depth,
        'heading',
        { level: heading[1].length },
        markdownToRuns(tk.text),
        carrier ?? pendingCarrier,
        tk.id,
      )
    } else if (task) {
      const { carrier, rest } = parseCarrier(task[2])
      const tk = takeBlockIdToken(readLogical(rest))
      add(
        depth,
        'to_do',
        { checked: task[1] !== ' ' },
        markdownToRuns(tk.text),
        carrier ?? pendingCarrier,
        tk.id,
      )
    } else if (bullet) {
      const { carrier, rest } = parseCarrier(bullet[1])
      const tk = takeBlockIdToken(readLogical(rest))
      add(
        depth,
        'bulleted_list_item',
        {},
        markdownToRuns(tk.text),
        carrier ?? pendingCarrier,
        tk.id,
      )
    } else if (numbered) {
      const { carrier, rest } = parseCarrier(numbered[1])
      const tk = takeBlockIdToken(readLogical(rest))
      add(
        depth,
        'numbered_list_item',
        {},
        markdownToRuns(tk.text),
        carrier ?? pendingCarrier,
        tk.id,
      )
    } else {
      const { carrier, rest } = parseCarrier(content)
      content = rest
      const m = /^!\[((?:\\.|[^\]\\])*)\]\(/.exec(content)
      const dest = m ? parseDestination(content, m[0].length) : null
      if (m && dest && dest.end === content.length) {
        const alt = markdownToRuns(m[1])
          .map((r) => r.t)
          .join('')
        add(depth, 'image', { src: dest.url, alt }, [], carrier ?? pendingCarrier)
      } else if (
        lastWasParagraph &&
        !carrier &&
        !pendingCarrier &&
        drafts.length > 0 &&
        drafts[drafts.length - 1].depth === depth
      ) {
        // A plain line right after a paragraph line is a soft break: same paragraph.
        const prevDraft = drafts[drafts.length - 1]
        const prev = prevDraft.raw
        if (prev.type === 'paragraph' && prev.text) {
          const tk = takeBlockIdToken(readLogical(content))
          prev.text = markdownToRuns(`${runsToMarkdown(prev.text)} ${tk.text}`)
          if (tk.id && prevDraft.refId === null) prevDraft.refId = tk.id
        }
        continue
      } else {
        const tk = takeBlockIdToken(readLogical(content))
        add(depth, 'paragraph', {}, markdownToRuns(tk.text), carrier ?? pendingCarrier, tk.id)
        lastWasParagraph = true
        pendingCarrier = null
        continue
      }
    }
    pendingCarrier = null
    lastWasParagraph = false
  }

  return { blocks: assemble(registry, drafts, opts, cap, warnings), warnings }
}

/** The id a `^ID` token asks for, when it is the first use on the page; counts a repeat. */
function adoptId(refId: string | null, used: Set<string>, onDuplicate: () => void): string | null {
  if (refId === null) return null
  if (used.has(refId)) {
    onDuplicate()
    return null
  }
  used.add(refId)
  return refId
}

/** Turn drafts with indent depths into a block tree with fresh ids and ordered positions. */
function assemble(
  registry: BlockRegistry,
  drafts: Draft[],
  opts: MarkdownImportOptions,
  cap: number,
  warnings: string[],
): Block[] {
  const now = opts.now ?? Date.now()
  const blocks: Block[] = []
  // stack[d] is the last block seen at depth d; a block may sit at most one level under the previous one.
  const stack: Block[] = []
  const kids = new Map<string | null, Block[]>()
  let flattened = 0
  const usedIds = new Set<string>()
  let duplicateIds = 0
  for (const d of drafts) {
    let depth = Math.min(d.depth, stack.length)
    if (depth > cap - 1) {
      depth = cap - 1
      flattened++
    }
    // A parent that cannot hold children (or this type) means the block takes the parent's level instead.
    let parent: Block | null = depth > 0 ? (stack[depth - 1] ?? null) : null
    const probe = parseBlock(registry, { ...d.raw, id: 'probe' }, opts.pageId)
    while (
      parent &&
      !registry.canNest(
        parent.type === UNSUPPORTED_TYPE ? null : parent.type,
        probe.type,
        depth,
        cap,
      )
    ) {
      depth--
      parent = depth > 0 ? (stack[depth - 1] ?? null) : null
    }
    const block = parseBlock(
      registry,
      {
        ...d.raw,
        id: adoptId(d.refId, usedIds, () => (duplicateIds += 1)) ?? opts.newId(),
        pageId: opts.pageId,
        parentId: parent?.id ?? null,
        createdAt: now,
        updatedAt: now,
      },
      opts.pageId,
    )
    const siblings = kids.get(parent?.id ?? null) ?? []
    kids.set(parent?.id ?? null, siblings)
    siblings.push(block)
    blocks.push(block)
    stack.length = depth
    stack[depth] = block
  }
  if (duplicateIds > 0)
    warnings.push(
      `${duplicateIds} repeated block id(s) were replaced with new ids (first one kept)`,
    )
  if (flattened > 0)
    warnings.push(
      `${flattened} block(s) nested deeper than ${cap} levels were moved up to level ${cap}`,
    )
  // Positions: evenly spread keys per parent, in reading order.
  for (const siblings of kids.values()) {
    const keys = positionsBetween(null, null, siblings.length)
    siblings.forEach((b, i) => {
      b.position = keys[i]
    })
  }
  return blocks
}
