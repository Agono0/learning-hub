'use client'

import { useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { Copy, Pin, PinOff, X } from 'lucide-react'

import { PINNED_MAX, visibleLists, type RecentItem } from '@learning-hub/core/nav/index'
import { IconButton } from '@/ui'
import { useStoredSetting } from '@/lib/settings-store'
import {
  getRecentSnapshot,
  pinItem,
  removeItem,
  serverRecentSnapshot,
  subscribeNav,
  unpinItem,
} from '@/lib/nav-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import { writeClipboardText } from '@/lib/clipboard'
import { GlassPanel } from '@/components/ui/glass-panel'
import './dashboard-lane-catalogs'

type T = (key: string, params?: Record<string, string | number>) => string

function Row({
  item,
  pinned,
  t,
  onNote,
}: {
  item: RecentItem
  pinned: boolean
  t: T
  onNote: (s: string) => void
}) {
  const copy = async () => {
    const ok = await writeClipboardText(`${window.location.origin}${item.path}`)
    onNote(ok ? t('nav.recent.copied') : t('common.copy.failed'))
  }
  const act = (key: string) => t(key, { title: item.title })
  return (
    <li className="flex items-center gap-1">
      <Link
        href={item.path}
        className="min-w-0 flex-1 truncate rounded-lg px-2 py-1.5 text-sm hover:bg-neutral-100 dark:hover:bg-(--hub-panel-2)"
      >
        {item.title}
      </Link>
      <IconButton
        size="sm"
        label={act(pinned ? 'nav.recent.unpin' : 'nav.recent.pin')}
        onClick={() => {
          if (pinned) return unpinItem(item.id)
          const res = pinItem(item.id)
          if (!res.ok && res.reason === 'full') onNote(t('nav.recent.full', { max: PINNED_MAX }))
        }}
      >
        {pinned ? (
          <PinOff className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Pin className="h-4 w-4" aria-hidden="true" />
        )}
      </IconButton>
      <IconButton size="sm" label={act('nav.recent.copyLink')} onClick={copy}>
        <Copy className="h-4 w-4" aria-hidden="true" />
      </IconButton>
      <IconButton size="sm" label={act('nav.recent.remove')} onClick={() => removeItem(item.id)}>
        <X className="h-4 w-4" aria-hidden="true" />
      </IconButton>
    </li>
  )
}

/** Dashboard card: pinned and recently opened places, with remove from list and copy link (PAL-005). */
export function RecentPinnedWidget() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const stored = useSyncExternalStore(subscribeNav, getRecentSnapshot, serverRecentSnapshot)
  const [note, setNote] = useState('')
  // The app has no lock screen state in this slice, so the list is shown unlocked; private screens
  // are never recorded in the first place (see isPrivateRoute).
  const { recent, pinned } = visibleLists(stored, { locked: false })
  const empty = recent.length === 0 && pinned.length === 0

  return (
    <GlassPanel
      as="section"
      radius={18}
      className="p-4 h-full"
      aria-labelledby="recent-pinned-title"
    >
      <h2 id="recent-pinned-title" className="text-sm font-semibold">
        {t('nav.recent.title')}
      </h2>
      {empty ? (
        <p className="mt-3 text-sm text-tertiary">{t('nav.recent.empty')}</p>
      ) : (
        <>
          {pinned.length > 0 && (
            <>
              <h3 className="mt-3 text-xs font-medium text-tertiary">{t('nav.recent.pinned')}</h3>
              <ul className="mt-1">
                {pinned.map((i) => (
                  <Row key={i.id} item={i} pinned t={t} onNote={setNote} />
                ))}
              </ul>
            </>
          )}
          {recent.length > 0 && (
            <>
              <h3 className="mt-3 text-xs font-medium text-tertiary">{t('nav.recent.recent')}</h3>
              <ul className="mt-1">
                {recent.slice(0, 8).map((i) => (
                  <Row key={i.id} item={i} pinned={false} t={t} onNote={setNote} />
                ))}
              </ul>
            </>
          )}
          <p className="mt-3 text-xs text-tertiary">{t('nav.recent.removeNote')}</p>
        </>
      )}
      <p role="status" className="mt-1 min-h-4 text-xs text-tertiary">
        {note}
      </p>
    </GlassPanel>
  )
}
