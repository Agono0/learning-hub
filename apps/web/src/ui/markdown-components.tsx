'use client'

import React from 'react'
import type { Components } from 'react-markdown'
import { CodeBlock } from './CodeBlock'
import { TableBlock } from './TableBlock'

/**
 * Each block takes its own direction from its first strong character (`dir="auto"`), so Arabic or
 * Hebrew paragraphs, list items and headings render right-to-left and align to the right even
 * inside an LTR page, while English blocks beside them stay left-to-right.
 */
const AUTO_DIR_BLOCKS = [
  'p',
  'li',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'blockquote',
  'td',
  'th',
] as const

const autoDirComponents = Object.fromEntries(
  AUTO_DIR_BLOCKS.map((tag) => [
    tag,
    ({ node: _node, ...props }: { node?: unknown } & React.HTMLAttributes<HTMLElement>) =>
      React.createElement(tag, { ...props, dir: props.dir ?? 'auto' }),
  ]),
)

/**
 * GFM puts `th` cells in the header row only, so a header cell is a column header (TXD-002 rule 10:
 * a screen reader reads the table by its row and column headers). Body cells are `td`.
 */
const thComponent = ({
  node: _node,
  ...props
}: { node?: unknown } & React.ThHTMLAttributes<HTMLTableCellElement>) =>
  React.createElement('th', { ...props, scope: props.scope ?? 'col', dir: props.dir ?? 'auto' })

/**
 * The renderer map both markdown pipelines share, so the plain and the math one
 * cannot drift apart. It lives here rather than in Markdown.tsx because the math
 * pipeline is a separate lazily loaded module and importing it back out of
 * Markdown.tsx would make the two modules import each other.
 */
export const MARKDOWN_COMPONENTS: Components = {
  ...autoDirComponents,
  th: thComponent,
  pre: CodeBlock,
  table: TableBlock,
}
