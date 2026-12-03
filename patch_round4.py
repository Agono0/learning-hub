import io

# 1) Arabic skipped verb: تجاوز, not a non-word form.
p = 'packages/core/src/i18n/catalogs/lanes/l15b-admin-console.ts'
s = io.open(p, encoding='utf-8').read()
old = "  'admin.import.skippedCount':\n    '{count, plural, zero {لم يُتجاوز أي سطر} one {تُجُوّه سطر واحد} two {تُجُوّه سطران} few {تُجُوّهت # سطور} many {تُجُوّه # سطرًا} other {تُجُوّه # سطر}}',\n"
new = "  'admin.import.skippedCount':\n    '{count, plural, zero {لم يتم تجاوز أي سطر} one {تم تجاوز سطر واحد} two {تم تجاوز سطرين} few {تم تجاوز # سطور} many {تم تجاوز # سطرًا} other {تم تجاوز # سطر}}',\n"
assert old in s
s = s.replace(old, new, 1)
io.open(p, 'w', encoding='utf-8').write(s)

# 2) Digits: spec 13.11 keeps UI chrome in Latin digits, so the moment is pinned too.
p = 'apps/web/src/components/AdminConsolePanel.tsx'
s = io.open(p, encoding='utf-8').read()
old = "  const moment = formatMoment(computedAt, locale)"
new = """  // Spec 13.11: digits in UI chrome stay Latin, so the moment is pinned to them and cannot
  // disagree with the counts on the same screen.
  const moment = formatMoment(computedAt, locale, 'date-time', { numerals: 'latn' })"""
assert old in s
s = s.replace(old, new)
io.open(p, 'w', encoding='utf-8').write(s)

# 3) Harness: policy rows carry their own body line, and the moment uses Latin digits.
p = 'apps/web/tests/visual/admin-console-preview.mjs'
s = io.open(p, encoding='utf-8').read()
s = s.replace(
    "const MOMENT = { en: 'Dec 3, 2026, 3:00 AM', ar: '٣ ديسمبر ٢٠٢٦، ٣:٠٠ ص' }",
    "const MOMENT = { en: 'Dec 3, 2026, 3:00 AM', ar: '3 ديسمبر 2026، 3:00 ص' }",
)
old = """const SECURITY_TITLES = [
  'security.twoFactor.title',
  'security.sso.title',
  'security.ip.title',
  'security.session.title',
  'security.password.title',
]"""
new = """const SECURITY_TITLES = [
  ['security.twoFactor.title', 'security.twoFactor.body'],
  ['security.sso.title', 'security.sso.body'],
  ['security.ip.title', 'security.ip.body'],
  ['security.session.title', 'security.session.body'],
  ['security.password.title', 'security.password.body'],
]"""
assert old in s
s = s.replace(old, new)

old = """       <ul class="hrows">${SECURITY_TITLES.map(
         (key) =>
           `<li class="hrow"><span class="lbl">${t(sec, key, null, locale)}</span></li>`,
       ).join('')}</ul>`,"""
new = """       <ul class="hrows">${SECURITY_TITLES.map(
         ([title, body]) =>
           `<li class="hrow"><span class="lbl">${t(sec, title, null, locale)}</span><span class="hint">${t(sec, body, null, locale)}</span></li>`,
       ).join('')}</ul>`,"""
assert old in s
s = s.replace(old, new)
io.open(p, 'w', encoding='utf-8').write(s)
print('round 4 patches applied')
