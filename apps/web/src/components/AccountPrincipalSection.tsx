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
 * The workspace is named first because both fields belong to one: `PATCH /api/me` writes the member
 * row for the workspace it is given, and a handle is unique inside a workspace rather than across the
 * person. `GET /api/me` answers the caller's own seats - one seat is shown as a name with no control,
 * several are a picker - so the screen always says which workspace it is editing. The current values
 * come from the same route once a workspace is known, so the fields show what is about to change
 * instead of starting blank.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { Button, Callout, SelectField, TextField } from '@/ui'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { localizedFailureText } from '@/lib/localized-failure'
import { useStoredSetting } from '@/lib/settings-store'
import { HubApiError, apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import { MotionSurface } from '@/motion'
import '@/ui/lane-catalogs/subsets/src-components--l5e-principals'
import '@/ui/lane-catalogs/subsets/src-components--s4-english-leftovers'

type HandleState = 'idle' | 'checking' | 'available' | 'taken' | 'invalid'
type Membership = { workspaceId: string; name: string; role: string }

/** A 409 is the uniqueness rule; every other failure is a save that did not land. */
function isHandleTaken(err: unknown): boolean {
  return err instanceof HubApiError && (err.status === 409 || err.code === 'handle_taken')
}

export function AccountPrincipalSection({ workspaceId }: { workspaceId?: string }) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  // The page is a server component with no session read, so the section asks for the caller's own
  // seats. It used to ask the admin list, which is owner-only, so a member's screen resolved nothing.
  const [memberships, setMemberships] = useState<Membership[] | null>(null)
  // A read that failed is not an answer. `memberships` stays null when the read rejects, so the
  // branches below draw nothing, and these two say what actually happened (#2974).
  const [membershipsError, setMembershipsError] = useState<unknown>(null)
  const [seedError, setSeedError] = useState<unknown>(null)
  // One counter for both reads: the retry re-runs whichever of them failed.
  const [attempt, setAttempt] = useState(0)
  const [scope, setScope] = useState(workspaceId ?? '')
  const [seeded, setSeeded] = useState(false)
  const [handle, setHandle] = useState('')
  const [email, setEmail] = useState('')
  const [handleState, setHandleState] = useState<HandleState>('idle')
  const [checkError, setCheckError] = useState<unknown>(null)
  const [saved, setSaved] = useState<'handle' | 'email' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<'handle' | 'email' | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    // retry counter: bumping it re-runs this effect
    void attempt
    if (workspaceId) return
    let alive = true
    setMembershipsError(null)
    apiGet<{ memberships?: Membership[] }>('/api/me').then(
      (body) => {
        if (!alive) return
        const list = body.memberships ?? []
        setMemberships(list)
        setScope((current) => current || list[0]?.workspaceId || '')
      },
      (err) => {
        // This used to write `[]`, the same value a real empty list has, so the screen said "you
        // are not in a workspace yet" as a fact about the person (#2974). Keep the two apart.
        if (alive) setMembershipsError(err)
      },
    )
    return () => {
      alive = false
    }
  }, [workspaceId, attempt])

  // What the fields start with: the values already saved for the workspace in scope.
  useEffect(() => {
    // retry counter: bumping it re-runs this effect
    void attempt
    if (!scope) return
    let alive = true
    setSeeded(false)
    setSeedError(null)
    apiGet<{ principal?: { handle?: string | null; email?: string } | null }>(
      `/api/me?workspaceId=${encodeURIComponent(scope)}`,
    ).then(
      (body) => {
        if (!alive) return
        setHandle(body.principal?.handle ?? '')
        setEmail(body.principal?.email ?? '')
        setSeeded(true)
      },
      (err) => {
        // `seeded` is what `ready` reads, so setting it here made the form look filled and ready
        // with two blank fields and a save that wrote them (#2974). The seed stays unfinished.
        if (alive) setSeedError(err)
      },
    )
    return () => {
      alive = false
    }
  }, [scope, attempt])

  const check = useCallback(
    (value: string) => {
      if (timer.current) clearTimeout(timer.current)
      setCheckError(null)
      // No workspace in scope yet means no workspace to check against: the request would go out with
      // an empty id and come back 400, which the catch below would read as "nothing to say".
      if (!scope || value.trim().length < 3) {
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
              // The route answers `reason: 'invalid'` for a handle that breaks the rules
              // (`me/handle-available/route.ts:24`). That is not the same answer as "someone
              // else has it": one asks for a different name, the other says the name is gone.
              body.reason === 'invalid'
                ? 'invalid'
                : body.available === false
                  ? 'taken'
                  : 'available',
            ),
          )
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

  const ready = Boolean(scope) && seeded
  // A handle typed before the workspace resolved was never checked. When the scope arrives, check
  // what is in the field now.
  const latestHandle = useRef('')
  latestHandle.current = handle
  useEffect(() => {
    if (scope && latestHandle.current.trim().length >= 3) check(latestHandle.current)
  }, [scope, check])

  const saveHandle = async () => {
    setError(null)
    setBusy('handle')
    try {
      await apiSend('/api/me', 'PATCH', { workspaceId: scope, handle })
      setSaved('handle')
    } catch (err) {
      // Only the server's own refusal means the handle is taken. Anything else is the save not
      // landing, and saying "taken" for it would be a false claim about the person's own account.
      setError(
        isHandleTaken(err)
          ? t('principal.handle.taken')
          : localizedFailureText('write', err, t('s4.el.failure.what.change'), t),
      )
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
    } catch (e) {
      setError(localizedFailureText('write', e, t('s4.el.failure.what.change'), t))
    } finally {
      setBusy(null)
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
      {membershipsError ? (
        <LocalizedLoadFailure
          error={membershipsError}
          what={t('account.workspace.label')}
          onRetry={() => setAttempt((n) => n + 1)}
        />
      ) : memberships && memberships.length > 1 ? (
        <SelectField
          label={t('account.workspace.label')}
          value={scope}
          onChange={(event) => {
            setScope(event.target.value)
            setSaved(null)
            setHandleState('idle')
          }}
        >
          {memberships.map((membership) => (
            <option key={membership.workspaceId} value={membership.workspaceId}>
              {membership.name}
            </option>
          ))}
        </SelectField>
      ) : memberships && memberships.length === 1 ? (
        // One seat needs no control: the answer cannot be anything else, so it is a name.
        <div className="grid gap-1">
          <span className="label block">{t('account.workspace.label')}</span>
          <span className="font-medium">{memberships[0].name}</span>
        </div>
      ) : memberships && memberships.length === 0 ? (
        <Callout tone="warning">{t('account.noWorkspace')}</Callout>
      ) : null}
      {seedError ? (
        <LocalizedLoadFailure
          error={seedError}
          what={t('account.title')}
          onRetry={() => setAttempt((n) => n + 1)}
        />
      ) : null}
      <div className="grid gap-2">
        <TextField
          label={t('principal.handle.label')}
          hint={handleHint}
          error={handleState === 'invalid' ? t('principal.handle.invalid') : undefined}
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
            disabled={
              !ready ||
              busy !== null ||
              handleState === 'taken' ||
              handleState === 'invalid' ||
              !handle
            }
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
          <Button
            onClick={() => void saveEmail()}
            disabled={!ready || busy !== null || !email.includes('@')}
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
