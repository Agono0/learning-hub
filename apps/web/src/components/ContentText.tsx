'use client'

/**
 * A block of course content inside the interface (spec LMS-186). The paragraph takes its direction
 * from its own script, not from the app language, so an Arabic lesson reads right to left inside an
 * English interface and a Latin term keeps its direction inside an Arabic lesson. Nothing here
 * rewrites the text: the string is rendered exactly as the author wrote it.
 */
import React from 'react'
import { contentDirection } from '@learning-hub/core/courses'

export function ContentText({
  text,
  courseLanguage,
  as = 'div',
  className,
  testId = 'content-text',
}: {
  text: string
  courseLanguage?: string | null
  as?: 'div' | 'p'
  className?: string
  testId?: string
}) {
  const Tag = as
  const dir = contentDirection(text, courseLanguage)
  return (
    <Tag
      dir={dir}
      lang={courseLanguage ?? undefined}
      data-testid={testId}
      className={['text-start break-words', className].filter(Boolean).join(' ')}
    >
      {text}
    </Tag>
  )
}

/**
 * An authored run inside a sentence the interface wrote (spec LMS-186). A paragraph takes the
 * direction of the chrome around it, so an English sentence placed in an Arabic one takes the
 * Arabic direction: its full stop moves to the start of the line and a question mark leaves its
 * question. `bdi` isolates the run and its own direction keeps the punctuation where the author put
 * it. The text is rendered exactly as written, so nothing is rewritten to fit the interface.
 */
export function ContentInline({
  text,
  courseLanguage,
  className,
  testId = 'content-inline',
}: {
  text: string
  courseLanguage?: string | null
  className?: string
  testId?: string
}) {
  return (
    <bdi
      dir={contentDirection(text, courseLanguage)}
      lang={courseLanguage ?? undefined}
      data-testid={testId}
      className={className}
    >
      {text}
    </bdi>
  )
}

/** The same rule for a block of rendered content (Markdown, a list, a table). */
export function ContentBlock({
  text,
  courseLanguage,
  className,
  testId = 'content-block',
  children,
}: {
  text: string
  courseLanguage?: string | null
  className?: string
  testId?: string
  children: React.ReactNode
}) {
  return (
    <div
      dir={contentDirection(text, courseLanguage)}
      lang={courseLanguage ?? undefined}
      data-testid={testId}
      className={['text-start break-words', className].filter(Boolean).join(' ')}
    >
      {children}
    </div>
  )
}
