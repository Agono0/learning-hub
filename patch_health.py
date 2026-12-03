import io

p = 'apps/web/src/components/AdminConsolePanel.tsx'
s = io.open(p, encoding='utf-8').read()

s = s.replace(
    "import { apiGet, apiSend } from '@/lib/transport'",
    "import { formatMoment } from '@/lib/app-locale'\nimport { apiGet, apiSend } from '@/lib/transport'",
)

s = s.replace(
    """  unreadSources: string[]
  plan: { plan: string; source: string; warnings: string[] } | null
}""",
    """  unreadSources: string[]
  plan: { plan: string; source: string; warnings: string[] } | null
  details: {
    plan: { plan: string; source: string; warnings: number } | null
    meters: { limitKey: string; value: number; limit: number }[] | null
    members: { seats: number; invited: number } | null
  }
}""",
)

old = """  const { rows, computedAt, statement, unreadSources } = health.data
  return (
    <Panel>
      <div className="space-y-4" dir={dir}>
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-start">{t('admin.health.title')}</h2>
          <p className="text-sm text-neutral-600 text-start dark:text-neutral-300">{statement}</p>
        </div>
        <ul className="divide-y divide-neutral-200 dark:divide-neutral-800">
          {rows.map((row) => (
            <li key={row.key} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-start sm:gap-4">
              <span className="w-full text-sm font-medium text-start sm:w-48">{row.title}</span>
              <span className={`flex-1 text-sm text-start ${STATE_TONE[row.state]}`}>
                {t(`admin.health.state.${row.state}`)}: {row.line}
              </span>
              <a
                className="text-sm underline underline-offset-2 text-start"
                href={row.link}
                aria-label={`${t('admin.health.open')} ${row.title}`}
              >
                {t('admin.health.open')}
              </a>
            </li>
          ))}
        </ul>
        <p className="text-xs text-neutral-500 text-start dark:text-neutral-400">
          {t('admin.health.computedAt')}{' '}
          {/* An ISO timestamp reorders visually in a right-to-left paragraph, so it is pinned. */}
          <span dir="ltr">{computedAt}</span>
        </p>
        {unreadSources.length > 0 ? (
          <Callout tone="info">
            {t('admin.health.unread')} {unreadSources.join(', ')}
          </Callout>
        ) : null}
      </div>
    </Panel>
  )
}"""

new = """  const { rows, computedAt, unreadSources, details } = health.data
  const moment = formatMoment(computedAt, locale)
  const planSource = details.plan
    ? t(`admin.health.source.${details.plan.source}`)
    : t('admin.health.source.unknown')
  const overLimit = details.meters ?? []
  return (
    <Panel>
      <div className="space-y-4" dir={dir}>
        <h2 className="text-lg font-semibold text-start">{t('admin.health.title')}</h2>
        <ul className="divide-y divide-neutral-200 dark:divide-neutral-800">
          {rows.map((row) => (
            <li
              key={row.key}
              className="flex flex-col gap-1 py-3 sm:flex-row sm:items-start sm:gap-4"
            >
              <span className="w-full text-sm font-medium text-start sm:w-48">
                {t(`admin.health.row.${row.key}`)}
              </span>
              <span className={`flex-1 text-sm text-start ${STATE_TONE[row.state]}`}>
                {t(`admin.health.state.${row.state}`)}
              </span>
            </li>
          ))}
        </ul>
        <div className="space-y-2 text-sm">
          <p className="text-start">
            {t('admin.health.plan.line', {
              plan: t(`admin.plan.${details.plan?.plan ?? 'free'}`),
              source: planSource,
            })}
            {details.plan && details.plan.warnings > 0
              ? ` ${t('admin.health.plan.warnings', { count: details.plan.warnings })}`
              : ''}
          </p>
          <p className="text-start">
            {overLimit.length === 0
              ? t('admin.health.meters.none')
              : t('admin.health.meters.some', { count: overLimit.length })}
          </p>
          {overLimit.length > 0 ? (
            <ul className="list-disc space-y-1 ps-5">
              {overLimit.map((meter) => (
                <li key={meter.limitKey}>
                  {t(`admin.meter.${meter.limitKey}`)}{' '}
                  <span dir="ltr">
                    {meter.value} / {meter.limit}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
          <p className="text-start">
            {details.members
              ? `${t('admin.health.members.seats', { count: details.members.seats })}, ${t(
                  'admin.health.members.invited',
                  { count: details.members.invited },
                )}`
              : t('admin.health.unavailable.line')}
          </p>
        </div>
        {moment ? (
          <p className="text-xs text-neutral-500 text-start dark:text-neutral-400">
            {t('admin.health.computedAt')} {moment}
          </p>
        ) : null}
        {unreadSources.length > 0 ? (
          <Callout tone="info">
            {t('admin.health.unread')}{' '}
            {unreadSources.map((key) => t(`admin.health.row.${key}`)).join(', ')}
          </Callout>
        ) : null}
      </div>
    </Panel>
  )
}"""

assert old in s, 'health block not found'
s = s.replace(old, new)

# Import panel: honest button and copy, verdict without the English detail sentence.
s = s.replace(
    """          <Button
            variant="secondary"
            onClick={() => commit.mutate()}
            disabled={
              commit.isPending || !dryRun || dryRun.wouldInvite === 0 || workspaceId === null
            }
          >
            {t('admin.import.send')}
          </Button>""",
    """          <Button
            variant="secondary"
            onClick={() => commit.mutate()}
            disabled={
              commit.isPending || !dryRun || dryRun.wouldInvite === 0 || workspaceId === null
            }
          >
            {t('admin.import.create')}
          </Button>""",
)

s = s.replace(
    """        <p className="text-sm text-neutral-600 text-start dark:text-neutral-300">
          {t('admin.import.body')}
        </p>""",
    """        <p className="text-sm text-neutral-600 text-start dark:text-neutral-300">
          {t('admin.import.body')}
        </p>
        <Callout tone="info">{t('admin.import.noEmail')}</Callout>""",
)

s = s.replace(
    """                    <td className="py-1 text-start">
                      {t(`admin.import.rowClass.${row.rowClass}`)} — {row.detail}
                    </td>""",
    """                    <td className="py-1 text-start">
                      {t(`admin.import.rowClass.${row.rowClass}`)}
                    </td>""",
)

io.open(p, 'w', encoding='utf-8').write(s)
print('component patched')
