'use client'
import React from 'react'
import Link from 'next/link'
import type { PaceResult } from '@learning-hub/core'
import { paceLine } from '@/lib/pace-line'

export interface CoursePaceView extends PaceResult {
  courseId: number
  examTitle: string
  examDate: string
}

/** Coverage pace under the exam countdown, one line per course (PLN-121). */
export function ExamPaceLines({ paces }: { paces: CoursePaceView[] }) {
  if (paces.length === 0) return null
  return (
    <section aria-label="Coverage pace" className="panel mb-4">
      <div className="label mb-2">Coverage pace</div>
      <ul className="space-y-2">
        {paces.map((p) => {
          const line = paceLine(p)
          return (
            <li key={`${p.courseId}-${p.examDate}`} className="text-sm">
              <span className="text-xs text-tertiary">
                {p.examTitle} · {p.examDate}
              </span>
              <p dir="auto" className={line.tone === 'warn' ? 'text-rose-600' : undefined}>
                {line.text}{' '}
                <Link href={`/courses/course?id=${p.courseId}`} className="underline">
                  Course
                </Link>
              </p>
              {line.detail && <p className="text-xs text-tertiary">{line.detail}</p>}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
