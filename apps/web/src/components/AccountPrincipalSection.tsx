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
import { useStoredSetting } from '@/lib/settings-store'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import { MotionSurface } from '@/motion'
import './shared-lane-catalogs'

type HandleState = 'idle' | 'checking' | 'available' | 'taken'
type Membership = { workspaceId: string; name: string; role: string }

export function AccountPrincipalSection({ workspaceId }: { workspaceId?: string }) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  // The page is a server component with no session read, so the section asks for the caller's own
  // seats. It used to ask the admin list, which is owner-only, so a member's screen resolved nothing.
  const [memberships, setMemberships] = useState<Membership[] | null>(null)
  const [scope, setScope] = useState(workspaceId ?? '')
  const [seeded, setSeeded] = useState(false)
  const [handle, setHandle] = useState('')
  const [email, setEmail] = useState('')
  const [handleState, setHandleState] = useState<HandleState>('idle')
  const [saved, setSaved] = useState<'handle' | 'email' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (workspaceId) return
    let alive = true
    apiGet<{ memberships?: Membership[] }>('/api/me').then(
      (body) => {
        if (!alive) return
        const list = body.memberships ?? []
        setMemberships(list)
        setScope((current) => current || list[0]?.workspaceId || '')
      },
      () => {
        if (alive) setMemberships([])
      },
    )
    return () => {
      alive = false
    }
  }, [workspaceId])

  // What the fields start with: the values already saved for the workspace in scope.
  useEffect(() => {
    if (!scope) return
    let alive = true
    setSeeded(false)
    apiGet<{ principal?: { handle?: string | null; email?: string } | null }>(
      `/api/me?workspaceId=${encodeURIComponent(scope)}`,
    ).then(
      (body) => {
        if (!alive) return
        setHandle(body.principal?.handle ?? '')
        setEmail(body.principal?.email ?? '')
        setSeeded(true)
      },
      () => {
        if (alive) setSeeded(true)
      },
    )
    return () => {
      alive = false
    }
  }, [scope])

  const check = useCallback(
    (value: string) => {
      if (timer.current) clearTimeout(timer.current)
      // No workspace in scope yet means no workspace to check against: the request would go out with
      // an empty id and come back 400, which the catch below would read as "nothing to say".
      if (!scope || value.trim().length < 3) {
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
          .catch(() => setHandleState('idle'))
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

  const saveHandle = async () => {
    setError(null)
    try {
      await apiSend('/api/me', 'PATCH', { workspaceId: scope, handle })
      setSaved('handle')
    } catch {
      setError(t('principal.handle.taken'))
    }
  }

  const saveEmail = async () => {
    setError(null)
    try {
      await apiSend('/api/me', 'PATCH', { workspaceId: scope, email })
      setSaved('email')
    } catch {
      setError(t('principal.email.help'))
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
      {memberships && memberships.length > 1 ? (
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
      <div className="grid gap-2">
        <TextField
          label={t('principal.handle.label')}
          hint={handleHint}
          error={handleState === 'taken' ? t('principal.handle.taken') : undefined}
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
            disabled={!ready || handleState === 'taken' || !handle}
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
          <Button onClick={() => void saveEmail()} disabled={!ready || !email.includes('@')}>
            {t('principal.email.save')}
          </Button>
          {saved === 'email' ? <span role="status">{t('principal.email.unverified')}</span> : null}
        </div>
      </div>
      {error ? <Callout tone="warning">{error}</Callout> : null}
    </MotionSurface>
  )
}
