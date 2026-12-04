'use client'

/**
 * A code block with a copy button (TXD-002 rule 10). Copy takes the text the block renders, exactly
 * as stored: no trim, no whitespace collapse, no re-indent. A reader who copies a Python block gets
 * the indentation back.
 */
import React, { useRef, useState } from 'react'

/** The text a copy takes from a rendered block: what the block holds, unchanged. */
export function codeTextOf(element: { textContent: string | null } | null): string {
  return element?.textContent ?? ''
}

export function CodeBlock({
  children,
  className,
  node: _node,
  ...rest
}: { children?: React.ReactNode; node?: unknown } & React.HTMLAttributes<HTMLPreElement>) {
  const pre = useRef<HTMLPreElement>(null)
  const [copied, setCopied] = useState(false)

  async function copy() {
    const text = codeTextOf(pre.current)
    if (!text) return
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1500)
    } catch {
      // A blocked clipboard leaves the text selectable and readable; nothing to report here.
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={copy}
        aria-label={copied ? 'Code copied' : 'Copy code'}
        className="absolute end-2 top-2 rounded border border-neutral-200 bg-white dark:bg-(--hub-panel) px-2 py-0.5 text-xs text-tertiary hover:text-ac-text dark:border-(--hub-border)"
      >
        {copied ? 'Copied' : 'Copy'}
      </button>
      <pre ref={pre} className={className} {...rest}>
        {children}
      </pre>
    </div>
  )
}
