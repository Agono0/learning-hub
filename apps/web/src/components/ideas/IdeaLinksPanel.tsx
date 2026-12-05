'use client'

/**
 * The links on one idea card (IDE-106): who it connects to, in which direction and why, a way to
 * remove one, and a small form to add one. The board used to load every link and show none of them.
 * Copy comes from the lane catalog so the Arabic interface reads Arabic; spacing uses logical
 * properties so the panel mirrors in RTL.
 */
import React, { useState } from 'react'
import { Link2, X } from 'lucide-react'

export const IDEA_LINK_TYPES = [
  'related',
  'supports',
  'contradicts',
  'refines',
  'parent-of',
] as const
export type IdeaLinkTypeName = (typeof IDEA_LINK_TYPES)[number]

export interface PanelIdea {
  id: number
  title: string
}
export interface PanelLink {
  id: number
  fromIdeaId: number
  toIdeaId: number
  type: string
  context?: string | null
}

type Translate = (key: string, params?: Record<string, string | number>) => string

/** The links touching `ideaId`, each with the other idea's title and its direction. */
export function linksForIdea(
  ideaId: number,
  links: readonly PanelLink[],
  ideas: readonly PanelIdea[],
): { link: PanelLink; direction: 'out' | 'in'; otherTitle: string }[] {
  const titles = new Map(ideas.map((i) => [i.id, i.title]))
  const rows: { link: PanelLink; direction: 'out' | 'in'; otherTitle: string }[] = []
  for (const link of links) {
    if (link.fromIdeaId === ideaId) {
      rows.push({
        link,
        direction: 'out',
        otherTitle: titles.get(link.toIdeaId) ?? `#${link.toIdeaId}`,
      })
    } else if (link.toIdeaId === ideaId) {
      rows.push({
        link,
        direction: 'in',
        otherTitle: titles.get(link.fromIdeaId) ?? `#${link.fromIdeaId}`,
      })
    }
  }
  return rows
}

export function IdeaLinksPanel(props: {
  idea: PanelIdea
  ideas: readonly PanelIdea[]
  links: readonly PanelLink[]
  tr: Translate
  busy?: boolean
  error?: string | null
  onCreate: (input: {
    fromIdeaId: number
    toIdeaId: number
    type: IdeaLinkTypeName
    context?: string
  }) => void
  onRemove: (linkId: number) => void
}) {
  const { idea, ideas, links, tr, busy, error, onCreate, onRemove } = props
  const [open, setOpen] = useState(false)
  const [target, setTarget] = useState<number | ''>('')
  const [type, setType] = useState<IdeaLinkTypeName>('related')
  const [context, setContext] = useState('')
  const rows = linksForIdea(idea.id, links, ideas)
  const others = ideas.filter((i) => i.id !== idea.id)

  return (
    <div className="mt-2 space-y-1 text-xs" data-testid={`idea-links-${idea.id}`}>
      <div className="flex items-center gap-1 text-tertiary">
        <Link2 className="h-3 w-3" aria-hidden />
        <span>{tr('ideas.links.title')}</span>
        {rows.length === 0 && <span className="ms-1">{tr('ideas.links.none')}</span>}
      </div>
      {rows.length > 0 && (
        <ul className="space-y-0.5">
          {rows.map(({ link, direction, otherTitle }) => (
            <li key={link.id} className="flex items-center gap-1">
              <span className="rounded bg-neutral-100 px-1 dark:bg-(--hub-border)">
                {tr(`ideas.links.type.${link.type}`)}
              </span>
              <span className="truncate" title={link.context ?? undefined}>
                {tr(direction === 'out' ? 'ideas.links.out' : 'ideas.links.in', {
                  title: otherTitle,
                })}
              </span>
              <button
                type="button"
                className="btn-ghost ms-auto p-0.5 inline-flex items-center justify-center min-w-6 min-h-6 -mx-[4px] -my-[4px] [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 [@media(pointer:coarse)]:-mx-[14px] [@media(pointer:coarse)]:-my-[14px]"
                aria-label={tr('ideas.links.remove')}
                onClick={() => onRemove(link.id)}
              >
                <X className="h-3 w-3" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      {!open ? (
        <button
          type="button"
          className="btn-ghost text-xs"
          disabled={others.length === 0}
          onClick={() => setOpen(true)}
        >
          {tr('ideas.links.add')}
        </button>
      ) : (
        <form
          className="space-y-1"
          onSubmit={(e) => {
            e.preventDefault()
            if (target === '') return
            onCreate({
              fromIdeaId: idea.id,
              toIdeaId: target,
              type,
              context: context.trim() || undefined,
            })
            setOpen(false)
            setTarget('')
            setContext('')
          }}
        >
          <select
            className="input w-full text-xs"
            aria-label={tr('ideas.links.target')}
            value={target}
            onChange={(e) => setTarget(e.target.value === '' ? '' : Number(e.target.value))}
          >
            <option value="">{tr('ideas.links.target')}</option>
            {others.map((o) => (
              <option key={o.id} value={o.id}>
                {o.title}
              </option>
            ))}
          </select>
          <select
            className="input w-full text-xs"
            aria-label={tr('ideas.links.type')}
            value={type}
            onChange={(e) => setType(e.target.value as IdeaLinkTypeName)}
          >
            {IDEA_LINK_TYPES.map((t) => (
              <option key={t} value={t}>
                {tr(`ideas.links.type.${t}`)}
              </option>
            ))}
          </select>
          <input
            className="input w-full text-xs"
            maxLength={1000}
            placeholder={tr('ideas.links.context')}
            aria-label={tr('ideas.links.context')}
            value={context}
            onChange={(e) => setContext(e.target.value)}
          />
          <div className="flex gap-1">
            <button type="submit" className="btn-ghost text-xs" disabled={target === '' || busy}>
              {tr('ideas.links.save')}
            </button>
            <button type="button" className="btn-ghost text-xs" onClick={() => setOpen(false)}>
              {tr('ideas.links.cancel')}
            </button>
          </div>
        </form>
      )}
      {error && (
        <p dir="auto" role="alert" className="text-rose-400">
          {error}
        </p>
      )}
    </div>
  )
}
