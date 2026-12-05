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
