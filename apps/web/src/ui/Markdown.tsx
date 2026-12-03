'use client'

import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import dynamic from 'next/dynamic'
import { cx } from './cx'
import { MARKDOWN_COMPONENTS } from './markdown-components'
import { hasMath } from './has-math'

/**
 * KaTeX, remark-math and rehype-katex live in their own module and arrive only for text that has
 * something to typeset: they were 297 KB of every route's first load (esbuild static upper bound)
 * because this component is re-exported from the `@/ui` barrel that the root layout's error boundary
 * imports. `ssr: true` keeps the typeset markup in the server HTML, which the public share pages and
 * print need; the cost is that a client-side navigation into a page with a formula shows nothing for
 * the moment the chunk takes to arrive.
 */
const MarkdownMath = dynamic(() => import('./MarkdownMath'), { ssr: true })

/**
 * Renders lesson theory, notes and AI output: GFM (tables, task lists,
 * strikethrough, autolinks), plus `$math$` / `$$math$$` via KaTeX when the text
 * has any. Raw HTML is NOT rendered (react-markdown's default), so imported
 * curricula from any AI cannot inject markup or scripts.
 */
export function Markdown({ children, className }: { children: string; className?: string }) {
  return (
    <div className={cx('prose-hub', className)}>
      {hasMath(children) ? (
        <MarkdownMath>{children}</MarkdownMath>
      ) : (
        <ReactMarkdown remarkPlugins={[remarkGfm]} components={MARKDOWN_COMPONENTS}>
          {children}
        </ReactMarkdown>
      )}
    </div>
  )
}
