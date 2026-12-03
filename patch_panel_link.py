import io

p = 'apps/web/src/components/AdminConsolePanel.tsx'
s = io.open(p, encoding='utf-8').read()

s = s.replace(
    """interface CommitPayload {
  sent: { address: string; invitationId: string }[]
  failed: { address: string; reason: string }[]""",
    """interface CommitPayload {
  sent: { address: string; invitationId: string; link: string | null }[]
  failed: { address: string; reason: string }[]""",
)

old = """            <p className="text-sm text-start">
              {committed.sent.length} {t('admin.import.sentCount')}, {committed.failed.length}{' '}
              {t('admin.import.failedCount')}, {committed.skipped} {t('admin.import.skippedCount')}
            </p>"""
new = """            <p className="text-sm text-start">
              {committed.sent.length} {t('admin.import.sentCount')}, {committed.failed.length}{' '}
              {t('admin.import.failedCount')}, {committed.skipped} {t('admin.import.skippedCount')}
            </p>
            {committed.sent.length > 0 ? (
              <ul className="space-y-1 text-sm">
                {committed.sent.map((row) => (
                  <li key={row.invitationId}>
                    <span className="text-start">
                      {t('admin.import.copyHint', { address: row.address })}
                    </span>
                    {row.link ? (
                      <code className="mt-1 block break-all text-xs" dir="ltr">
                        {row.link}
                      </code>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : null}"""
assert old in s, 'sent block not found'
s = s.replace(old, new)

io.open(p, 'w', encoding='utf-8').write(s)
print('panel link block added')
