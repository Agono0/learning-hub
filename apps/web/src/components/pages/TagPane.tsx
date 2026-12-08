'use client'
import React, { useEffect, useMemo, useState } from 'react'
import { flattenTagTree, expandedPathFor, type TagNode } from '@learning-hub/core/note-system/index'
import { noteTags, type TaggedPage } from '@/lib/notes-system-api'
import { useNotesText } from './useNotesText'
import './pages-lane-catalogs'

interface Props {
  workspaceId: string
  classes: string
  /** Bumps when pages change, so the tree reloads after a save. */
  version: number
  mayLeave: () => Promise<boolean>
  onOpenPage: (id: string) => void
  onError: (message: string) => void
}

/** Keeps a node when its key matches, or when any node below it does (so the path stays visible). */
function filterTree(nodes: readonly TagNode[], needle: string): TagNode[] {
  if (!needle) return [...nodes]
  const out: TagNode[] = []
  for (const n of nodes) {
    const kids = filterTree(n.children, needle)
    if (n.key.includes(needle) || kids.length) out.push({ ...n, children: kids })
  }
  return out
}

/**
 * The tag pane: a nested tag tree with note counts, a tag search box and the notes that carry the
 * selected tag. A tag such as `project/alpha` sits under `project`; selecting a parent lists the
 * notes of every tag below it unless "include nested tags" is off.
 */
/** True when the tag tree already holds this key, which is what makes a rename a merge. */
function hasTag(nodes: TagNode[], key: string): boolean {
  return nodes.some((node) => node.key === key || hasTag(node.children, key))
}

export function TagPane({ workspaceId, classes, version, mayLeave, onOpenPage, onError }: Props) {
  const { t } = useNotesText()
  const [tree, setTree] = useState<TagNode[]>([])
  const [needle, setNeedle] = useState('')
  const [expanded, setExpanded] = useState<Set<string>>(new Set())
  const [selected, setSelected] = useState<string | null>(null)
  const [nested, setNested] = useState(true)
  const [pages, setPages] = useState<TaggedPage[]>([])
  const [status, setStatus] = useState('')
  const [renameTo, setRenameTo] = useState('')

  useEffect(() => {
    // the prop is the trigger: a new value re-runs this read
    void version
    if (!workspaceId) return
    let live = true
    noteTags
      .tree(workspaceId)
      .then((r) => live && setTree(r.tree))
      .catch((e) => live && onError(e instanceof Error ? e.message : String(e)))
    return () => {
      live = false
    }
  }, [workspaceId, version, onError])

  useEffect(() => {
    // the prop is the trigger: a new value re-runs this read
    void version
    if (!workspaceId || !selected) {
      setPages([])
      return
    }
    let live = true
    noteTags
      .pages(workspaceId, selected, nested)
      .then((r) => live && setPages(r.pages))
      .catch((e) => live && onError(e instanceof Error ? e.message : String(e)))
    return () => {
      live = false
    }
  }, [workspaceId, selected, nested, version, onError])

  const key = needle.trim().replace(/^#/, '').toLowerCase()
  const visible = useMemo(() => filterTree(tree, key), [tree, key])
  // While searching, every match is shown open so nested hits are not hidden behind a closed parent.
  const open = useMemo(() => {
    if (!key) return expanded
    const all = new Set<string>()
    const walk = (nodes: readonly TagNode[]) =>
      nodes.forEach((n) => {
        all.add(n.key)
        walk(n.children)
      })
    walk(visible)
    return all
  }, [expanded, key, visible])
  const rows = flattenTagTree(visible, open)

  function toggle(k: string) {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(k)) next.delete(k)
      else next.add(k)
      return next
    })
  }
  function choose(k: string) {
    setSelected(k)
    setExpanded((prev) => new Set([...prev, ...expandedPathFor(k)]))
  }

  // Rename or merge the selected tag (and the tags below it) in every note. The server rewrites
  // body text and the tags property in one transaction; locked notes are skipped and reported.
  async function rename() {
    const from = selected
    const to = renameTo.trim().replace(/^#/, '')
    if (!from || !to || to === from) return
    try {
      const r = await noteTags.rename(workspaceId, from, to)
      // Renaming onto a tag that already exists merges the two, and that is the part a person
      // would want to know: the tree already holds every tag, so the merge is known here without
      // asking the server for a second fact.
      const merged = hasTag(tree, to)
      const done = t(merged ? 'notes.tags.renamedMerged' : 'notes.tags.renamed')
      const renamed = r.locked ? `${done} ${t('notes.tags.renameLocked')}` : done
      setStatus(renamed)
      setSelected(to)
      setRenameTo('')
      try {
        const tr = await noteTags.tree(workspaceId)
        setTree(tr.tree)
      } catch {
        setStatus(`${renamed} ${t('common.refresh-failed')}`)
      }
    } catch (e) {
      onError(e instanceof Error ? e.message : String(e))
    }
  }

  return (
    <section
      aria-label={t('notes.tags.title')}
      className="my-3 border-t pt-3"
      data-testid="tag-pane"
    >
      <h2 className="text-sm font-medium">{t('notes.tags.title')}</h2>
      <input
        type="search"
        dir="auto"
        aria-label={t('notes.tags.search')}
        placeholder={t('notes.tags.search')}
        className={`${classes} my-2 w-full`}
        value={needle}
        onChange={(e) => setNeedle(e.target.value)}
      />
      {rows.length === 0 ? (
        <p className="text-sm opacity-70">{t('notes.tags.empty')}</p>
      ) : (
        <ul role="tree" aria-label={t('notes.tags.title')} className="m-0 list-none p-0">
          {rows.map(({ node, depth, expanded: isOpen }) => (
            <li
              key={node.key}
              role="treeitem"
              aria-selected={selected === node.key}
              aria-expanded={node.children.length ? isOpen : undefined}
              // Logical padding so the indent follows the layout direction (left in LTR, right in RTL).
              style={{ paddingInlineStart: `${depth * 16}px` }}
              className="flex items-center gap-1"
            >
              {node.children.length ? (
                <button
                  className="min-h-11 min-w-11 text-sm"
                  aria-label={isOpen ? t('notes.tags.collapse') : t('notes.tags.expand')}
                  onClick={() => toggle(node.key)}
                >
                  <span aria-hidden="true">{isOpen ? '▾' : '▸'}</span>
                </button>
              ) : (
                <span className="inline-block min-w-11" />
              )}
              <button
                className={`min-h-11 flex-1 text-start text-sm ${selected === node.key ? 'font-semibold underline' : ''}`}
                onClick={() => choose(node.key)}
              >
                <bdi>#{node.name}</bdi>{' '}
                <span className="opacity-70">
                  {node.total} {t('notes.tags.notes')}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <button
        className="min-h-11 text-sm underline"
        onClick={() =>
          noteTags
            .rebuild(workspaceId)
            .then(async () => {
              setStatus(t('notes.tags.rebuilt'))
              try {
                const r = await noteTags.tree(workspaceId)
                setTree(r.tree)
              } catch {
                setStatus(`${t('notes.tags.rebuilt')} ${t('common.refresh-failed')}`)
              }
            })
            .catch((e) => onError(e instanceof Error ? e.message : String(e)))
        }
      >
        {t('notes.tags.rebuild')}
      </button>
      {status && (
        <p role="status" className="text-sm">
          {status}
        </p>
      )}
      {selected && (
        <div className="mt-2" data-testid="tag-pages">
          <h3 className="text-sm font-medium">
            {t('notes.tags.pages')} <bdi>#{selected}</bdi>
          </h3>
          <label className="flex min-h-11 items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11">
            <input type="checkbox" checked={nested} onChange={(e) => setNested(e.target.checked)} />
            {t('notes.tags.nested')}
          </label>
          <form
            className="my-2 flex gap-2"
            aria-label={t('notes.tags.rename')}
            onSubmit={(e) => {
              e.preventDefault()
              void rename()
            }}
          >
            <input
              dir="auto"
              data-testid="tag-rename-input"
              aria-label={t('notes.tags.renameTo')}
              placeholder={t('notes.tags.renameTo')}
              className={`${classes} min-w-0 flex-1`}
              value={renameTo}
              onChange={(e) => setRenameTo(e.target.value)}
            />
            <button className={classes} type="submit">
              {t('notes.tags.renameGo')}
            </button>
          </form>
          {pages.length === 0 ? (
            <p className="text-sm opacity-70">{t('notes.tags.none')}</p>
          ) : (
            pages.map((p) => (
              <button
                key={p.id}
                dir="auto"
                className={`${classes} mt-1 block w-full truncate text-start`}
                onClick={async () => {
                  if (await mayLeave()) onOpenPage(p.id)
                }}
              >
                {p.icon ? `${p.icon} ` : ''}
                {p.title || p.id}
              </button>
            ))
          )}
        </div>
      )}
    </section>
  )
}
