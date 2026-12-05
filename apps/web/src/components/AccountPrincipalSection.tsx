'use client'

/**
 * The handle and the address, on the account screen (spec 11 PRM-101).
 *
 * Two fields on one principal row. The handle is checked as the person types
 * (the API answers 409 with `handle_taken`), so the uniqueness rule is felt
 * before the save rather than after it. The handle field is `dir="ltr"` with
 * `unicode-bidi: isolate`, so it reads left to right inside an Arabic page
 * and never reorders the sentence around it.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { Button, Callout, SelectField, TextField } from '@/ui'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { useStoredSetting } from '@/lib/settings-store'
import { HubApiError, apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import { MotionSurface } from '@/motion'
import './shared-lane-catalogs'

type HandleState = 'idle' | 'checking' | 'available' | 'taken'

/** One of the caller's own seats, as the account screen names a workspace. */
type Membership = { workspaceId: string; name: string; role: string }

/** A 409 is the uniqueness rule; every other failure is a save that did not land. */
function isHandleTaken(err: unknown): boolean {
  return err instanceof HubApiError && (err.status === 409 || err.code === 'handle_taken')
}

export function AccountPrincipalSection({ workspaceId }: { workspaceId?: string }) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  // The page is a server component with no session read, so the section asks which workspaces the
  // caller holds a seat in. It used to read `/api/admin/workspaces`, which is owner-only: a
  // member's screen resolved nothing, so the check and the save went out with an empty workspace id
  // and were refused. `no_seat` is an answer ("you are in none yet"), not a failed read.
  const [seats, setSeats] = useState<Membership[]>([])
  const [seatError, setSeatError] = useState<unknown>(null)
  const [seatState, setSeatState] = useState<'loading' | 'ready' | 'none' | 'error'>(
    workspaceId ? 'ready' : 'loading',
  )
  const [resolvedWorkspaceId, setResolvedWorkspaceId] = useState(workspaceId ?? '')
  const [seatAttempt, setSeatAttempt] = useState(0)
  useEffect(() => {
    if (workspaceId) return
    let alive = true
    setSeatState('loading')
    setSeatError(null)
    apiGet<{ memberships?: Membership[] }>('/api/me/workspaces')
      .then((body) => {
        if (!alive) return
        const list = body.memberships ?? []
        setSeats(list)
        setResolvedWorkspaceId((current) => current || list[0]?.workspaceId || '')
        setSeatState(list.length > 0 ? 'ready' : 'none')
      })
      .catch((err: unknown) => {
        if (!alive) return
        if (err instanceof HubApiError && err.code === 'no_seat') {
          setSeatState('none')
          return
        }
        setSeatError(err)
        setSeatState('error')
      })
    return () => {
      alive = false
    }
  }, [workspaceId, seatAttempt])
  const scope = workspaceId ?? resolvedWorkspaceId
  const [handle, setHandle] = useState('')
  const [email, setEmail] = useState('')
  const [handleState, setHandleState] = useState<HandleState>('idle')
  const [checkError, setCheckError] = useState<unknown>(null)
  const [saved, setSaved] = useState<'handle' | 'email' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<'handle' | 'email' | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const check = useCallback(
    (value: string) => {
      if (timer.current) clearTimeout(timer.current)
      setCheckError(null)
      if (value.trim().length < 3) {
        setHandleState('idle')
        return
      }
      setHandleState('checking')
      // A short debounce keeps a typed word from becoming five requests.
      timer.current = setTimeout(() => {
        void apiGet<{ available?: boolean }>(
          `/api/me/handle-available?handle=${encodeURIComponent(value)}&workspaceId=${encodeURIComponent(scope)}`,
        )
          .then((body) => setHandleState(body.available === false ? 'taken' : 'available'))
          .catch((e) => {
            setHandleState('idle')
            setCheckError(e)
          })
      }, 300)
    },
    [scope],
  )

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )

  const saveHandle = async () => {
    setError(null)
    setBusy('handle')
    try {
      await apiSend('/api/me', 'PATCH', { workspaceId: scope, handle })
      setSaved('handle')
    } catch (err) {
      setError(isHandleTaken(err) ? t('principal.handle.taken') : t('principal.save.failed'))
    } finally {
      setBusy(null)
    }
  }

  const saveEmail = async () => {
    setError(null)
    setBusy('email')
    try {
      await apiSend('/api/me', 'PATCH', { workspaceId: scope, email })
      setSaved('email')
    } catch {
      setError(t('principal.save.failed'))
    } finally {
      setBusy(null)
    }
  }

  const handleHint =
    handleState === 'checking'
      ? t('principal.handle.checking')
      : handleState === 'taken'
        ? t('principal.handle.taken')
        : handleState === 'available'
          ? t('principal.handle.available')
          : t('principal.handle.help')

  if (seatState === 'none') {
    return (
      <MotionSurface id="account.principal" as="section" className="grid gap-6">
        <Callout>{t('account.noWorkspace')}</Callout>
      </MotionSurface>
    )
  }
  if (seatState === 'error') {
    return (
      <MotionSurface id="account.principal" as="section" className="grid gap-6">
        <LocalizedLoadFailure
          error={seatError}
          what={t('account.workspace.label')}
          onRetry={() => setSeatAttempt((attempt) => attempt + 1)}
        />
      </MotionSurface>
    )
  }

  return (
    <MotionSurface id="account.principal" as="section" className="grid gap-6">
      {workspaceId ? null : seats.length > 1 ? (
        <SelectField
          label={t('account.workspace.label')}
          value={scope}
          onChange={(event) => setResolvedWorkspaceId(event.target.value)}
        >
          {seats.map((seat) => (
            <option key={seat.workspaceId} value={seat.workspaceId}>
              {seat.name}
            </option>
          ))}
        </SelectField>
      ) : seats.length === 1 ? (
        // One seat is not a choice, so it is stated rather than offered: the same label chrome as
        // the fields below, with the name as the value and not as another line of helper text.
        <div className="space-y-1">
          <span className="label block">{t('account.workspace.label')}</span>
          <p className="text-sm font-medium">
            {seats[0]!.name}
          </p>
        </div>
      ) : null}
      <div className="grid gap-2">
        <TextField
          label={t('principal.handle.label')}
          hint={handleHint}
          value={handle}
          dir="ltr"
          style={{ unicodeBidi: 'isolate' }}
          autoCapitalize="none"
          spellCheck={false}
          onChange={(event) => {
            setHandle(event.target.value)
            setSaved(null)
            check(event.target.value)
          }}
        />
        <div className="flex items-center gap-3">
          <Button
            onClick={() => void saveHandle()}
            disabled={busy !== null || handleState === 'taken' || !handle}
          >
            {t('principal.handle.save')}
          </Button>
          {saved === 'handle' ? <span role="status">{t('principal.handle.saved')}</span> : null}
        </div>
        {checkError ? (
          <LocalizedLoadFailure
            error={checkError}
            what={t('principal.handle.label')}
            onRetry={() => check(handle)}
          />
        ) : null}
      </div>
      <div className="grid gap-2">
        <TextField
          label={t('principal.email.label')}
          hint={t('principal.email.help')}
          type="email"
          dir="ltr"
          style={{ unicodeBidi: 'isolate' }}
          value={email}
          onChange={(event) => {
            setEmail(event.target.value)
            setSaved(null)
          }}
        />
        <div className="flex items-center gap-3">
          <Button onClick={() => void saveEmail()} disabled={busy !== null || !email.includes('@')}>
            {t('principal.email.save')}
          </Button>
          {saved === 'email' ? <span role="status">{t('principal.email.unverified')}</span> : null}
        </div>
      </div>
      {error ? <Callout tone="warning">{error}</Callout> : null}
    </MotionSurface>
  )
}
