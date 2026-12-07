'use client'

/**
 * The site menu, redirect and not-found editor (spec 14.11 NAV-001 to NAV-005).
 *
 * The menu is the owner's own list, per language, in the order shown here. A page item whose
 * page is not published is flagged, because the public menu hides it. A refused save shows the
 * server's stable code as a sentence and leaves the stored menu as it was.
 */
import React, { useCallback, useEffect, useState } from 'react'
import type { Translator } from '@learning-hub/core/i18n/index'
import { MotionSurface } from '@/motion/MotionSurface'
import { Button, Callout, SelectField, TextArea, TextField } from '@/ui'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import {
  sitesApi,
  type SiteNavItemView,
  type SiteRedirectView,
  type SiteView,
} from '@/lib/sites-api'
import './sites-lane-catalogs'

type Draft = SiteNavItemView

/** The stable error codes the menu save can be refused with; anything else reads as invalid. */
const NAV_ERROR_CODES = ['nav_depth', 'nav_cycle', 'invalid']

/** Which catalog code a refused menu save gets; the call site writes the template inside `t(`. */
export function navErrorCode(code: string | undefined): string {
  return code && NAV_ERROR_CODES.includes(code) ? code : 'invalid'
}

/** A stored menu row as the editor edits it: no language, no server id for a new row. */
export function toDraft(item: SiteNavItemView & { language?: string }): Draft {
  return {
    id: item.id,
    parentId: item.parentId,
    kind: item.kind,
    target: item.target,
    label: item.label,
    position: item.position,
  }
}

/** The rows as the server wants them: positions renumbered from the visible order, blank ids for new rows. */
export function navPayload(items: Draft[]): SiteNavItemView[] {
  return items.map((item, position) => ({
    ...item,
    position,
    id: item.id.startsWith('new_') ? '' : item.id,
  }))
}

export function SiteNavPanel({ t, site }: { t: Translator['t']; site: SiteView }) {
  const [language, setLanguage] = useState<'en' | 'ar'>('en')
  const [items, setItems] = useState<Draft[]>([])
  const [hidden, setHidden] = useState<Set<string>>(new Set())
  const [error, setError] = useState<string | null>(null)
  // Each read here can fail, and every one of them used to fail into an empty value the panel then
  // drew as a fact: an empty menu, "No redirects. Renaming a published page adds one." for a read
  // that never answered, an empty not-found field (#2854). Each now has a failure state and says so.
  const [itemsError, setItemsError] = useState<unknown>(null)
  const [redirectsError, setRedirectsError] = useState<unknown>(null)
  const [notFoundError, setNotFoundError] = useState<unknown>(null)
  const [redirects, setRedirects] = useState<SiteRedirectView[]>([])
  const [notFoundText, setNotFoundText] = useState('')

  const load = useCallback(() => {
    setItemsError(null)
    sitesApi.nav(site.id, language).then(
      (r) => {
        setItems(r.items.filter((i) => i.language === language).map(toDraft))
        setHidden(new Set(r.hidden.map((i) => i.id)))
      },
      (e: unknown) => setItemsError(e),
    )
  }, [site.id, language])
  useEffect(load, [load])

  const loadRedirects = useCallback(() => {
    setRedirectsError(null)
    sitesApi.redirects(site.id).then(setRedirects, (e: unknown) => setRedirectsError(e))
  }, [site.id])
  const loadNotFoundText = useCallback(() => {
    setNotFoundError(null)
    sitesApi.notFoundText(site.id).then(setNotFoundText, (e: unknown) => setNotFoundError(e))
  }, [site.id])
  useEffect(() => {
    loadRedirects()
    loadNotFoundText()
  }, [loadRedirects, loadNotFoundText])

  const add = (kind: Draft['kind']) =>
    setItems((list) => [
      ...list,
      {
        id: `new_${list.length}_${Date.now()}`,
        parentId: null,
        kind,
        target: kind === 'group' ? null : '',
        label: '',
        position: list.length,
      },
    ])
  const patch = (id: string, change: Partial<Draft>) =>
    setItems((list) => list.map((i) => (i.id === id ? { ...i, ...change } : i)))
  const move = (index: number, by: number) =>
    setItems((list) => {
      const next = [...list]
      const to = index + by
      if (to < 0 || to >= next.length) return list
      ;[next[index], next[to]] = [next[to]!, next[index]!]
      return next.map((i, position) => ({ ...i, position }))
    })
  const remove = (id: string) => setItems((list) => list.filter((i) => i.id !== id))

  const save = () => {
    setError(null)
    sitesApi
      .saveNav(site.id, language, navPayload(items))
      .then(load, (e: { code?: string }) => setError(t(`l7.nav.error.${navErrorCode(e?.code)}`)))
  }

  return (
    <MotionSurface id="sites.nav" className="space-y-4">
      <section className="space-y-2">
        <h3 className="text-sm font-medium">{t('l7.nav.title')}</h3>
        <SelectField
          label={t('l7.nav.language')}
          value={language}
          onChange={(e) => setLanguage(e.target.value === 'ar' ? 'ar' : 'en')}
        >
          <option value="en">English</option>
          <option value="ar">العربية</option>
        </SelectField>
        {error && <Callout tone="warning">{error}</Callout>}
        {itemsError !== null ? (
          <LocalizedLoadFailure error={itemsError} what={t('l7.nav.title')} onRetry={load} />
        ) : (
          items.length === 0 && <p className="text-xs text-tertiary">{t('l7.nav.empty')}</p>
        )}
        <ol className="space-y-2">
          {items.map((item, index) => (
            <NavItemRow
              key={item.id}
              t={t}
              item={item}
              index={index}
              hidden={hidden.has(item.id)}
              onPatch={patch}
              onMove={move}
              onRemove={remove}
            />
          ))}
        </ol>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => add('page')}>{t('l7.nav.add.page')}</Button>
          <Button onClick={() => add('external')}>{t('l7.nav.add.link')}</Button>
          <Button onClick={() => add('group')}>{t('l7.nav.add.group')}</Button>
          <Button onClick={save}>{t('l7.nav.save')}</Button>
        </div>
      </section>

      <section className="space-y-2">
        <h3 className="text-sm font-medium">{t('l7.redirects.title')}</h3>
        {redirectsError !== null ? (
          <LocalizedLoadFailure
            error={redirectsError}
            what={t('l7.redirects.title')}
            onRetry={loadRedirects}
          />
        ) : (
          redirects.length === 0 && (
            <p className="text-xs text-tertiary">{t('l7.redirects.empty')}</p>
          )
        )}
        <ul className="space-y-1">
          {redirects.map((r) => (
            <li key={r.fromPath} className="flex items-center justify-between gap-2 text-xs">
              <span dir="ltr">
                /{r.fromPath} → /{r.toPath}
              </span>
              <Button
                variant="ghost"
                onClick={() =>
                  sitesApi
                    .deleteRedirect(site.id, r.fromPath)
                    .then(() => loadRedirects())
                }
              >
                {t('l7.redirects.delete')}
              </Button>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-2">
        <h3 className="text-sm font-medium">{t('l7.notfound.title')}</h3>
        <p className="text-xs text-tertiary">{t('l7.notfound.hint')}</p>
        {notFoundError !== null && (
          <LocalizedLoadFailure
            error={notFoundError}
            what={t('l7.notfound.label')}
            onRetry={loadNotFoundText}
          />
        )}
        <TextArea
          label={t('l7.notfound.label')}
          value={notFoundText}
          onChange={(e) => setNotFoundText(e.target.value)}
        />
        <Button onClick={() => sitesApi.saveNotFoundText(site.id, notFoundText)}>
          {t('l7.notfound.save')}
        </Button>
      </section>

      <section className="space-y-1">
        <h3 className="text-sm font-medium">{t('l7.robots.title')}</h3>
        <p className="text-xs text-tertiary">
          {t(site.indexable ? 'l7.robots.on' : 'l7.robots.off')}
        </p>
      </section>
    </MotionSurface>
  )
}

/** One menu row: the label, the target for a page or link, and the order controls. */
export function NavItemRow({
  t,
  item,
  index,
  hidden,
  onPatch,
  onMove,
  onRemove,
}: {
  t: Translator['t']
  item: Draft
  index: number
  hidden: boolean
  onPatch: (id: string, change: Partial<Draft>) => void
  onMove: (index: number, by: number) => void
  onRemove: (id: string) => void
}) {
  return (
    <li className="space-y-1 rounded border p-2">
      <TextField
        label={t('l7.nav.label')}
        value={item.label}
        onChange={(e) => onPatch(item.id, { label: e.target.value })}
      />
      {item.kind !== 'group' && (
        <TextField
          label={t('l7.nav.target')}
          value={item.target ?? ''}
          onChange={(e) => onPatch(item.id, { target: e.target.value })}
        />
      )}
      {hidden && <p className="text-xs text-secondary">{t('l7.nav.hidden')}</p>}
      <div className="flex flex-wrap gap-2">
        <Button variant="ghost" onClick={() => onMove(index, -1)}>
          {t('l7.nav.up')}
        </Button>
        <Button variant="ghost" onClick={() => onMove(index, 1)}>
          {t('l7.nav.down')}
        </Button>
        <Button variant="ghost" onClick={() => onRemove(item.id)}>
          {t('l7.nav.remove')}
        </Button>
      </div>
    </li>
  )
}
