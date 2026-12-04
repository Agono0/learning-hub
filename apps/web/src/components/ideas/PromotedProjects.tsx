'use client'

/**
 * Projects that grew from ideas (IDE-121). Promotion wrote a project row nothing could read; this
 * lists them under the board, newest first, and is where the unified-search project hit lands
 * (`/ideas?project=<id>` highlights its row). Copy is catalog-driven for EN and AR.
 */
import React from 'react'
import { Rocket } from 'lucide-react'

type Translate = (key: string, params?: Record<string, string | number>) => string

export interface PromotedProjectView {
  project: { id: number; title: string; description: string | null; status: string }
  idea: { id: number; title: string } | null
}

export function PromotedProjects(props: {
  items: readonly PromotedProjectView[]
  highlightId?: number | null
  isError?: boolean
  tr: Translate
}) {
  const { items, highlightId, isError, tr } = props
  return (
    <section className="panel space-y-2" data-testid="promoted-projects">
      <h2 className="flex items-center gap-2 text-sm font-semibold">
        <Rocket className="h-4 w-4" aria-hidden /> {tr('ideas.projects.title')}
      </h2>
      {isError ? (
        <p role="alert" className="text-sm text-rose-400">
          {tr('ideas.projects.error')}
        </p>
      ) : items.length === 0 ? (
        <p className="text-sm text-tertiary">{tr('ideas.projects.empty')}</p>
      ) : (
        <ul className="space-y-1">
          {items.map(({ project, idea }) => (
            <li
              key={project.id}
              id={`project-${project.id}`}
              className={`rounded p-1 text-sm ${highlightId === project.id ? 'ring-1 ring-indigo-500' : ''}`}
              aria-current={highlightId === project.id ? 'true' : undefined}
            >
              <div dir="auto" className="font-medium">
                {project.title}
              </div>
              <div className="text-xs text-tertiary">
                {idea
                  ? tr('ideas.projects.from', { title: idea.title })
                  : tr('ideas.projects.fromDeleted')}
                {' · '}
                {tr('ideas.projects.status', { status: project.status })}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
