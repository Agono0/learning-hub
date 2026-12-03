import io

# --- catalog: plural counts and residency status words -------------------------------
p = 'packages/core/src/i18n/catalogs/lanes/l15b-admin-console.ts'
s = io.open(p, encoding='utf-8').read()

pairs = [
    (
        "  'admin.import.sentCount': 'invitations sent',\n",
        "  'admin.import.sentCount':\n    '{count, plural, one {# invitation sent} other {# invitations sent}}',\n",
    ),
    (
        "  'admin.import.failedCount': 'refused',\n",
        "  'admin.import.failedCount': '{count, plural, one {# refused} other {# refused}}',\n",
    ),
    (
        "  'admin.import.skippedCount': 'rows skipped',\n",
        "  'admin.import.skippedCount':\n    '{count, plural, one {# row skipped} other {# rows skipped}}',\n",
    ),
    (
        "  'admin.import.sentCount': 'دعوة أُرسلت',\n",
        "  'admin.import.sentCount':\n    '{count, plural, zero {لا دعوات أُرسلت} one {دعوة واحدة أُرسلت} two {دعوتان أُرسلتا} few {# دعوات أُرسلت} many {# دعوة أُرسلت} other {# دعوة أُرسلت}}',\n",
    ),
    (
        "  'admin.import.failedCount': 'رُفضت',\n",
        "  'admin.import.failedCount':\n    '{count, plural, zero {لم تُرفض أي} one {رُفضت واحدة} two {رُفضت اثنتان} few {رُفضت #} many {رُفض #} other {رُفض #}}',\n",
    ),
    (
        "  'admin.import.skippedCount': 'سطرًا تم تجاوزه',\n",
        "  'admin.import.skippedCount':\n    '{count, plural, zero {لم يُتجاوز سطر} one {تُجُوّز سطر واحد} two {تُجُوّز سطران} few {تُجُوّزت # سطور} many {تُجُوّز # سطرًا} other {تُجُوّز # سطر}}',\n",
    ),
]
for old, new in pairs:
    assert old in s, old
    s = s.replace(old, new, 1)

en_state = """  'admin.residency.state.live': 'live',
  'admin.residency.state.planned': 'planned',
"""
ar_state = """  'admin.residency.state.live': 'مباشرة',
  'admin.residency.state.planned': 'مخطّط لها',
"""
s = s.replace("  'admin.residency.status': 'status',\n", "  'admin.residency.status': 'status',\n" + en_state, 1)
s = s.replace("  'admin.residency.status': 'الحالة',\n", "  'admin.residency.status': 'الحالة',\n" + ar_state, 1)
io.open(p, 'w', encoding='utf-8').write(s)

# --- panel: status words, and plural counts without a leading number ------------------
p = 'apps/web/src/components/AdminConsolePanel.tsx'
s = io.open(p, encoding='utf-8').read()

old = """            <li key={r.code}>
              {r.code} — {t('admin.residency.status')}: {r.status}
            </li>"""
new = """            <li key={r.code}>
              <span dir="ltr">{r.code}</span> — {t(`admin.residency.state.${r.status}`)}
            </li>"""
assert old in s, 'residency row not found'
s = s.replace(old, new)

old = """            <p className="text-sm text-start">
              {committed.sent.length} {t('admin.import.sentCount')}, {committed.failed.length}{' '}
              {t('admin.import.failedCount')}, {committed.skipped} {t('admin.import.skippedCount')}
            </p>"""
new = """            <p className="text-sm text-start">
              {t('admin.import.sentCount', { count: committed.sent.length })},{' '}
              {t('admin.import.failedCount', { count: committed.failed.length })},{' '}
              {t('admin.import.skippedCount', { count: committed.skipped })}
            </p>"""
assert old in s, 'counts line not found'
s = s.replace(old, new)

io.open(p, 'w', encoding='utf-8').write(s)
print('plural and status patches applied')
