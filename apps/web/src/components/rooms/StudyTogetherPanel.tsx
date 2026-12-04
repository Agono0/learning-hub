'use client'

/**
 * Study together: the entry point to a live room from the study session page (spec SOC-1301).
 *
 * Two ways in, both against the existing rooms route: paste a six character code, or open a room
 * of your own and get the code to share. Once a room is open the screen renders in place, so a
 * person reaches the room, its capacity line, its queue and its host tools without leaving the
 * page they were already on.
 */
import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import type { StudyRoomState } from '@learning-hub/core/online'

import { apiSend } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { roomErrorKey } from '@/lib/room-error'
import { Button, Callout, Panel, TextField } from '@/ui'
import { RoomScreen } from './RoomScreen'
import { useAppTranslator } from '@/lib/use-app-translator'
import './rooms-lane-catalogs'

/** The room code alphabet the worker uses: no 0, 1, I, L or O, so a code reads aloud. */
const CODE_PATTERN = /^[2-9A-HJ-KM-NP-Z]{6}$/i

export function StudyTogetherPanel() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [code, setCode] = useState('')
  const [openCode, setOpenCode] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [error, setError] = useState<string | null>(null)

  const createRoom = useMutation({
    mutationFn: (body: { title: string }) =>
      apiSend<{ ok: boolean; code: string; room: StudyRoomState }>(
        '/api/online/rooms',
        'POST',
        body,
      ),
    onSuccess: (data) => {
      setError(null)
      setOpenCode(data.code)
    },
    onError: (err) => setError(t(roomErrorKey(err))),
  })

  const normalized = code.replace(/[\s-]/g, '').toUpperCase()

  if (openCode) {
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold">{t('rooms.together.title')}</h2>
          <Button variant="ghost" onClick={() => setOpenCode(null)}>
            {t('rooms.together.leave')}
          </Button>
        </div>
        <RoomScreen code={openCode} />
      </div>
    )
  }

  return (
    <Panel title={t('rooms.together.title')}>
      <p className="text-xs text-tertiary">{t('rooms.together.intro')}</p>

      {error ? (
        <Callout tone="danger" title={t('rooms.error.title')}>
          {error}
        </Callout>
      ) : null}

      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          if (!CODE_PATTERN.test(normalized)) {
            setError(t('rooms.together.badCode'))
            return
          }
          setError(null)
          setOpenCode(normalized)
        }}
      >
        <TextField
          label={t('rooms.field.code')}
          value={code}
          onChange={(event: React.ChangeEvent<HTMLInputElement>) => setCode(event.target.value)}
          placeholder={t('rooms.field.codePlaceholder')}
          inputMode="text"
          autoCapitalize="characters"
          maxLength={7}
        />
        <Button type="submit" disabled={normalized.length === 0}>
          {t('rooms.join.action')}
        </Button>
      </form>

      <form
        className="flex flex-wrap items-end gap-2 border-t border-neutral-200 pt-3 dark:border-(--hub-border)"
        onSubmit={(event) => {
          event.preventDefault()
          createRoom.mutate({ title: title.trim() || t('rooms.together.defaultTitle') })
        }}
      >
        <TextField
          label={t('rooms.field.title')}
          value={title}
          onChange={(event: React.ChangeEvent<HTMLInputElement>) => setTitle(event.target.value)}
          placeholder={t('rooms.field.titlePlaceholder')}
          maxLength={80}
        />
        <Button type="submit" loading={createRoom.isPending}>
          {t('rooms.create.action')}
        </Button>
      </form>
    </Panel>
  )
}
