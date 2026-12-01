/**
 * CNV-001: the fidelity converter. It returns the stored text and the loss list, never throws on
 * unknown markup, keeps a pre, a table and a list through their own rules, and marks a capture whose
 * text is under forty percent of the source as degraded (spec 17.09).
 */
import { preToFence, inlineCode, byteLength } from './code'
import {
  collapseBlankLines,
  collapseOutsideFences,
  decodeEntities,
  findRegion,
  nextTag,
  textOf,
} from './html'
import { imageMarkdown, linkMarkdown, type LinkOptions } from './links'
import { definitionListToMarkdown, listToMarkdown } from './list'
import { addLoss, conversionState, mergeLosses, type ConversionState, type LossList } from './loss'
import { tableToMarkdown } from './table'

const SKIP_REGIONS = new Set(['script', 'style', 'noscript', 'template', 'svg'])
const HEADINGS = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6'])
const BLOCK_ENDS = new Set([
  'p',
  'div',
  'section',
  'article',
  'header',
  'footer',
  'main',
  'aside',
  'nav',
  'figure',
  'figcaption',
  'tr',
  'li',
  'dt',
  'dd',
  'blockquote',
])
const KNOWN_INLINE = new Set([
  'a',
  'abbr',
  'b',
  'bdi',
  'bdo',
  'br',
  'cite',
  'code',
  'data',
  'del',
  'dfn',
  'em',
  'i',
  'img',
  'input',
  'ins',
  'kbd',
  'mark',
  'q',
  's',
  'samp',
  'small',
  'span',
  'strong',
  'sub',
  'sup',
  'time',
  'u',
  'var',
  'wbr',
])

const MAX_DEPTH = 40

export interface ConvertOptions extends Partial<LinkOptions> {
  base: string | null
}

export interface Converted {
  markdown: string
  losses: LossList
}

export interface ConvertResult extends Converted {
  state: ConversionState
  sourceChars: number
  textChars: number
  largeCodeBlocks: number
}

function optionsOf(options: ConvertOptions): LinkOptions {
  return {
    base: options.base ?? null,
    stripTracking: options.stripTracking ?? false,
    fragmentTargets: options.fragmentTargets ?? [],
  }
}

function quote(markdown: string): string {
  return markdown
    .split('\n')
    .map((line) => (line === '' ? '>' : `> ${line}`))
    .join('\n')
}

/** The recursive walk. Every branch returns text; nothing throws on bad markup (rule 7). */
export function convertHtml(html: string, options: ConvertOptions, depth = 0): Converted {
  if (depth > MAX_DEPTH) return { markdown: textOf(html), losses: addLoss({}, 'unknown_tag') }
  const links = optionsOf(options)
  let out = ''
  let inline = ''
  let losses: LossList = {}
  let largeCodeBlocks = 0
  let cursor = 0
  const flush = (): void => {
    out += inline
    inline = ''
  }
  for (;;) {
    const tag = nextTag(html, cursor)
    if (tag === null) {
      inline += decodeEntities(html.slice(cursor))
      break
    }
    inline += decodeEntities(html.slice(cursor, tag.start))
    cursor = tag.end
    if (tag.closing) {
      if (BLOCK_ENDS.has(tag.name)) {
        flush()
        out += '\n\n'
      }
      continue
    }
    const name = tag.name
    if (SKIP_REGIONS.has(name)) {
      const region = findRegion(html, name, cursor)
      cursor = region === null ? cursor : region.end
      continue
    }
    if (name === 'pre') {
      const region = findRegion(html, 'pre', cursor)
      const inner = region === null ? '' : region.inner
      cursor = region === null ? cursor : region.end
      const fence = preToFence(inner, tag.attrs)
      if (fence.large) largeCodeBlocks += 1
      flush()
      out += `\n\n${fence.markdown}\n\n`
      continue
    }
    if (name === 'table') {
      const region = findRegion(html, 'table', cursor)
      const inner = region === null ? '' : region.inner
      cursor = region === null ? cursor : region.end
      const table = tableToMarkdown(inner, (cell) => convertHtml(cell, options, depth + 1))
      losses = mergeLosses(losses, table.losses)
      flush()
      out += `\n\n${table.markdown}\n\n`
      continue
    }
    if (name === 'ul' || name === 'ol') {
      const region = findRegion(html, name, cursor)
      const inner = region === null ? '' : region.inner
      cursor = region === null ? cursor : region.end
      const list = listToMarkdown(inner, name, tag.attrs, 0, (itemHtml, itemDepth) =>
        convertHtml(itemHtml, options, depth + 1 + itemDepth),
      )
      losses = mergeLosses(losses, list.losses)
      flush()
      out += `\n\n${list.markdown}\n\n`
      continue
    }
    if (name === 'dl') {
      const region = findRegion(html, 'dl', cursor)
      const inner = region === null ? '' : region.inner
      cursor = region === null ? cursor : region.end
      const list = definitionListToMarkdown(inner, (itemHtml, itemDepth) =>
        convertHtml(itemHtml, options, depth + 1 + itemDepth),
      )
      losses = mergeLosses(losses, list.losses)
      flush()
      out += `\n\n${list.markdown}\n\n`
      continue
    }
    if (name === 'a') {
      const region = findRegion(html, 'a', cursor)
      const inner = region === null ? '' : region.inner
      cursor = region === null ? cursor : region.end
      const link = linkMarkdown(textOf(inner), tag.attrs.href ?? '', links)
      if (link.loss > 0) losses = addLoss(losses, 'link')
      inline += link.markdown
      continue
    }
    if (name === 'img') {
      const image = imageMarkdown(tag.attrs.alt ?? '', tag.attrs.src ?? '', links)
      if (image.loss > 0) losses = addLoss(losses, 'image')
      inline += ` ${image.markdown} `
      continue
    }
    if (name === 'code') {
      const region = findRegion(html, 'code', cursor)
      const inner = region === null ? '' : region.inner
      cursor = region === null ? cursor : region.end
      inline += inlineCode(textOf(inner))
      continue
    }
    if (name === 'br') {
      inline += '\n'
      continue
    }
    if (name === 'hr') {
      flush()
      out += '\n\n---\n\n'
      continue
    }
    if (HEADINGS.has(name)) {
      const region = findRegion(html, name, cursor)
      const inner = region === null ? '' : region.inner
      cursor = region === null ? cursor : region.end
      const level = Number.parseInt(name.slice(1), 10)
      flush()
      out += `\n\n${'#'.repeat(level)} ${textOf(inner)}\n\n`
      continue
    }
    if (name === 'blockquote') {
      const region = findRegion(html, 'blockquote', cursor)
      const inner = region === null ? '' : region.inner
      cursor = region === null ? cursor : region.end
      const quoted = convertHtml(inner, options, depth + 1)
      losses = mergeLosses(losses, quoted.losses)
      flush()
      out += `\n\n${quote(quoted.markdown.trim())}\n\n`
      continue
    }
    if (name === 'sup' && /footnote/i.test(tag.attrs.class ?? '')) {
      const region = findRegion(html, 'sup', cursor)
      cursor = region === null ? cursor : region.end
      losses = addLoss(losses, 'footnote')
      continue
    }
    if (name === 'math' || name === 'mjx-container') {
      const region = findRegion(html, name, cursor)
      cursor = region === null ? cursor : region.end
      losses = addLoss(losses, 'math')
      continue
    }
    if (name === 'iframe' || name === 'video' || name === 'embed') {
      const region = findRegion(html, name, cursor)
      cursor = region === null ? cursor : region.end
      losses = addLoss(losses, 'video')
      continue
    }
    if (name === 'strong' || name === 'b') {
      inline += '**'
      continue
    }
    if (name === 'em' || name === 'i') {
      inline += '*'
      continue
    }
    if (BLOCK_ENDS.has(name)) {
      flush()
      out += '\n\n'
      continue
    }
    if (KNOWN_INLINE.has(name)) continue
    losses = addLoss(losses, 'unknown_tag')
  }
  flush()
  const markdown = collapseBlankLines(collapseOutsideFences(out))
  const withCode = largeCodeBlocks > 0 ? addLoss(losses, 'large_code', largeCodeBlocks) : losses
  return { markdown, losses: withCode }
}

/** The capture handler entry: text, loss list and state in one call. */
export function convertFragment(
  html: string,
  options: ConvertOptions = { base: null },
): ConvertResult {
  const converted = convertHtml(html, options)
  const sourceChars = textOf(html).length
  const textChars = converted.markdown.length
  return {
    markdown: converted.markdown,
    losses: converted.losses,
    state: conversionState(sourceChars, textChars, converted.losses),
    sourceChars,
    textChars,
    largeCodeBlocks: converted.losses.large_code ?? 0,
  }
}

export function convertBytes(text: string): number {
  return byteLength(text)
}
