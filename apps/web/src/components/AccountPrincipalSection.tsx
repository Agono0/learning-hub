'use client'

/**
 * The handle and the address, on the account screen (spec 11 PRM-101).
 *
 * Two fields on one principal row. The handle is checked as the person types
 * (the API answers 409 with `handle_taken`), so the uniqueness rule is felt
 * before the save rather than after it. The handle field is `dir="ltr"` with
 * `unicode-bidi: isolate`, so it reads left to right inside an Arabic page
 * and never reorders the sentence around it.
 *
 * Both saves need the workspace this section resolves for itself, so a failed resolve is a state
 * of its own and not an empty scope: it says the read failed and keeps the saves closed.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { Button, Callout, TextField } from '@/ui'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { useStoredSetting } from '@/lib/settings-store'
import { HubApiError, apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import { MotionSurface } from '@/motion'
import './shared-lane-catalogs'

type HandleState = 'idle' | 'checking' | 'available' | 'taken'

/** A 409 is the uniqueness rule; every other failure is a save that did not land. */
function isHandleTaken(err: unknown): boolean {
  return err instanceof HubApiError && (err.status === 409 || err.code === 'handle_taken')
}

export function AccountPrincipalSection({ workspaceId }: { workspaceId?: string }) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  // The page is a server component with no session read, so the section asks
  // for the caller's first workspace the way the admin studios do.
  const [resolvedWorkspaceId, setResolvedWorkspaceId] = useState(workspaceId ?? '')
  const [workspaceError, setWorkspaceError] = useState<unknown>(null)
  const [workspaceAttempt, setWorkspaceAttempt] = useState(0)
  useEffect(() => {
    if (workspaceId) return
    let alive = true
    setWorkspaceError(null)
    apiGet<{ workspaces?: { id: string }[] }>('/api/admin/workspaces')
      .then((body) => {
        if (alive) setResolvedWorkspaceId(body.workspaces?.[0]?.id ?? '')
      })
      .catch((err) => {
        // Kept, not discarded: both saves below need a workspace, so a failed
        // read is a section that cannot save, not one with nothing to save.
        if (alive) setWorkspaceError(err)
      })
    return () => {
      alive = false
    }
  }, [workspaceId, workspaceAttempt])
  const scope = workspaceId ?? resolvedWorkspaceId
  const canSave = scope !== '' && workspaceError === null
  const [handle, setHandle] = useState('')
  const [email, setEmail] = useState('')

  // The two fields are the current values, so the section reads them. Without this read the screen
  // that exists to change the handle and the address opened with both boxes empty and could not
  // say what either one is (the issue's whole subject). This is the principal read; the workspace
  // read above is a different question and keeps its own failure state.
  const [currentError, setCurrentError] = useState<unknown>(null)
  const [currentAttempt, setCurrentAttempt] = useState(0)
  // A value the reader has typed is never replaced by the read that lands after it.
  const edited = useRef(false)
  useEffect(() => {
    if (scope === '') return
    let alive = true
    setCurrentError(null)
    apiGet<{ member?: { handle?: string | null; email?: string } }>(
      `/api/me?workspaceId=${encodeURIComponent(scope)}`,
    )
      .then((body) => {
        if (!alive || edited.current || !body?.member) return
        setHandle(body.member.handle ?? '')
        setEmail(body.member.email ?? '')
      })
      .catch((err) => {
        if (alive) setCurrentError(err)
      })
    return () => {
      alive = false
    }
  }, [scope, currentAttempt])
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
    if (!canSave) return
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
    if (!canSave) return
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

  return (
    <MotionSurface id="account.principal" as="section" className="grid gap-6">
      {workspaceError ? (
        <LocalizedLoadFailure
          error={workspaceError}
          what={t('s4.failure.what.workspace')}
          onRetry={() => setWorkspaceAttempt((attempt) => attempt + 1)}
        />
      ) : null}
      {currentError ? (
        <LocalizedLoadFailure
          error={currentError}
          what={t('account.title')}
          onRetry={() => setCurrentAttempt((attempt) => attempt + 1)}
        />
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
            edited.current = true
            setHandle(event.target.value)
            setSaved(null)
            check(event.target.value)
          }}
        />
        <div className="flex items-center gap-3">
          <Button
            onClick={() => void saveHandle()}
            disabled={!canSave || busy !== null || handleState === 'taken' || !handle}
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
            edited.current = true
            setEmail(event.target.value)
            setSaved(null)
          }}
        />
        <div className="flex items-center gap-3">
          <Button
            onClick={() => void saveEmail()}
            disabled={!canSave || busy !== null || !email.includes('@')}
          >
            {t('principal.email.save')}
          </Button>
          {saved === 'email' ? <span role="status">{t('principal.email.unverified')}</span> : null}
        </div>
      </div>
      {error ? <Callout tone="warning">{error}</Callout> : null}
    </MotionSurface>
  )
}
