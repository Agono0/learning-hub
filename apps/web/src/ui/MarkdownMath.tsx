'use client'

import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import { MARKDOWN_COMPONENTS } from './markdown-components'

/**
 * The math half of the markdown pipeline: GFM plus `$math$` / `$$math$$` through KaTeX. It is a
 * separate module so that KaTeX and its two plugins (about 297 KB, esbuild static upper bound) are
 * only loaded for text that has something to typeset. `Markdown.tsx` reaches it through
 * `next/dynamic`, which keeps it out of the first load of every route that has no formula; it is
 * still rendered on the server, so the markup is in the HTML for the public share pages and for
 * print. Raw HTML is NOT rendered (react-markdown's default), so imported curricula from any AI
 * cannot inject markup or scripts.
 */
export default function MarkdownMath({ children }: { children: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm, remarkMath]}
      rehypePlugins={[rehypeKatex]}
      components={MARKDOWN_COMPONENTS}
    >
      {children}
    </ReactMarkdown>
  )
}
