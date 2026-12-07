/**
 * `next/dynamic` without Next, for scripts/browser-render.mjs.
 *
 * The harness bundles one entry with esbuild and serves it from a bare page, so Next's own module
 * loader is not there. A page that imports a component through `next/dynamic` (the backup safety
 * screen does, for its entrance animation) would otherwise fail at module scope and leave #root
 * empty. This renders the loaded component's props directly: the frame is about the words and the
 * layout, and the entrance animation is not what it is measuring.
 */
import React from 'react'

type DynamicProps = Record<string, unknown> & {
  as?: keyof React.JSX.IntrinsicElements
  children?: React.ReactNode
}

export default function dynamic(_loader: () => Promise<unknown>) {
  return function Dynamic(props: DynamicProps) {
    const { as: Tag = 'div', children, ...rest } = props
    return React.createElement(Tag as string, rest, children)
  }
}
