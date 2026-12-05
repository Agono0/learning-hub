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
import { Button, Callout, TextField } from '@/ui'
import { useStoredSetting } from '@/lib/settings-store'
import { apiGet, apiSend, HubApiError } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import { MotionSurface } from '@/motion'
import './shared-lane-catalogs'

type HandleState = 'idle' | 'checking' | 'available' | 'taken' | 'invalid'

export function AccountPrincipalSection({ workspaceId }: { workspaceId?: string }) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  // The page is a server component with no session read, so the section asks
  // for the caller's first workspace the way the admin studios do.
  const [resolvedWorkspaceId, setResolvedWorkspaceId] = useState(workspaceId ?? '')
  useEffect(() => {
    if (workspaceId) return
    let alive = true
    apiGet<{ workspaces?: { id: string }[] }>('/api/admin/workspaces')
      .then((body) => {
        if (alive) setResolvedWorkspaceId(body.workspaces?.[0]?.id ?? '')
      })
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [workspaceId])
  const scope = workspaceId ?? resolvedWorkspaceId
  const [handle, setHandle] = useState('')
  const [email, setEmail] = useState('')
  const [handleState, setHandleState] = useState<HandleState>('idle')
  const [saved, setSaved] = useState<'handle' | 'email' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const check = useCallback(
    (value: string) => {
      if (timer.current) clearTimeout(timer.current)
      if (value.trim().length < 3) {
        setHandleState('idle')
        return
      }
      // The route requires a workspace id, so a check without one is a request that can only fail.
      // The workspace resolves after mount; the effect below runs the check once it exists.
      if (!scope) {
        setHandleState('idle')
        return
      }
      setHandleState('checking')
      // A short debounce keeps a typed word from becoming five requests.
      timer.current = setTimeout(() => {
        void apiGet<{ available?: boolean; reason?: string }>(
          `/api/me/handle-available?handle=${encodeURIComponent(value)}&workspaceId=${encodeURIComponent(scope)}`,
        )
          .then((body) =>
            setHandleState(
              // The route answers `reason: 'invalid'` for a handle that breaks the rules, which is
              // not the same answer as "someone else has it".
              body.reason === 'invalid'
                ? 'invalid'
                : body.available === false
                  ? 'taken'
                  : 'available',
            ),
          )
          .catch(() => setHandleState('idle'))
      }, 300)
    },
    // `scope`, not `workspaceId`: this callback reads the resolved workspace, and memoising it on
    // the prop alone closed over the empty string the page never fills.
    [scope],
  )

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )

  // A handle typed before the workspace resolved was never checked. When the scope arrives, check
  // what is in the field now.
  const latestHandle = useRef('')
  latestHandle.current = handle
  useEffect(() => {
    if (scope && latestHandle.current.trim().length >= 3) check(latestHandle.current)
  }, [scope, check])

  const saveHandle = async () => {
    setError(null)
    try {
      await apiSend('/api/me', 'PATCH', { workspaceId: scope, handle })
      setSaved('handle')
    } catch (err) {
      // 409 is the server saying this handle is taken. Everything else — a refused session, a
      // missing workspace, a 500, an offline device — is not that, and telling the person their
      // handle is taken sends them to change a handle that was never the problem.
      setError(
        err instanceof HubApiError && err.status === 409
          ? t('principal.handle.taken')
          : t('principal.save.failed'),
      )
    }
  }

  const saveEmail = async () => {
    setError(null)
    try {
      await apiSend('/api/me', 'PATCH', { workspaceId: scope, email })
      setSaved('email')
    } catch {
      // The help sentence explains what the field does; it is not an error and said nothing about
      // the save failing.
      setError(t('principal.save.failed'))
    }
  }

  const handleHint =
    handleState === 'checking'
      ? t('principal.handle.checking')
      : handleState === 'taken'
        ? t('principal.handle.taken')
        : handleState === 'invalid'
          ? t('principal.handle.invalid')
          : handleState === 'available'
          ? t('principal.handle.available')
          : t('principal.handle.help')

  return (
    <MotionSurface id="account.principal" as="section" className="grid gap-6">
      <div className="grid gap-2">
        <TextField
          label={t('principal.handle.label')}
          hint={handleHint}
          error={
            handleState === 'taken'
              ? t('principal.handle.taken')
              : handleState === 'invalid'
                ? t('principal.handle.invalid')
                : undefined
          }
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
            disabled={handleState === 'taken' || handleState === 'invalid' || !handle}
          >
            {t('principal.handle.save')}
          </Button>
          {saved === 'handle' ? <span role="status">{t('principal.handle.saved')}</span> : null}
        </div>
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
          <Button onClick={() => void saveEmail()} disabled={!email.includes('@')}>
            {t('principal.email.save')}
          </Button>
          {saved === 'email' ? <span role="status">{t('principal.email.unverified')}</span> : null}
        </div>
      </div>
      {error ? <Callout tone="warning">{error}</Callout> : null}
    </MotionSurface>
  )
}
