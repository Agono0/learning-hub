import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { scan } from './check-translator-construction.mjs'

function tree(files) {
  const dir = mkdtempSync(join(tmpdir(), 'translators-'))
  for (const [rel, text] of Object.entries(files)) {
    const p = join(dir, rel)
    mkdirSync(dirname(p), { recursive: true })
    writeFileSync(p, text)
  }
  return dir
}
const rules = (dir) => scan(dir).findings.map((f) => f.rule)

test('a direct createTranslator call fails, a type reference and a comment do not', () => {
  assert.deepEqual(
    rules(tree({ 'apps/web/src/components/A.tsx': 'const t = createTranslator(locale)\n' })),
    ['direct-construction'],
  )
  assert.deepEqual(
    rules(
      tree({
        'apps/web/src/components/B.tsx':
          "// createTranslator(locale) is what this used to do\ntype T = ReturnType<typeof createTranslator>\nconst s = 'createTranslator(x)'\n",
      }),
    ),
    [],
  )
})

test('the factory file itself may construct', () => {
  assert.deepEqual(
    rules(
      tree({
        'apps/web/src/lib/app-translator.ts':
          'export const x = createTranslator(l, undefined, o)\n',
      }),
    ),
    [],
  )
})

test('a call that picks its own numbering system fails', () => {
  assert.deepEqual(
    rules(tree({ 'apps/web/src/lib/x.ts': "const n = localeNumberingSystem('ar-EG')\n" })),
    ['own-numbering-system'],
  )
})

test('server code may pass only the literal latn, and never the hook', () => {
  const ok = tree({
    'apps/web/src/server/handlers/a/route.ts': "const t = createAppTranslator(l, 'latn')\n",
  })
  assert.deepEqual(rules(ok), [])
  const variable = tree({
    'apps/web/src/server/handlers/a/route.ts': 'const t = createAppTranslator(l, pref)\n',
  })
  assert.deepEqual(rules(variable), ['server-numerals-not-latn-literal'])
  const missing = tree({
    'apps/web/src/server/handlers/a/route.ts': 'const t = createAppTranslator(l)\n',
  })
  assert.deepEqual(rules(missing), ['server-numerals-not-latn-literal'])
  const funnel = tree({
    'apps/web/src/server/handlers/a/route.ts':
      'const t = createAppTranslator(l, numeralsPreference(record.numerals))\n',
  })
  assert.deepEqual(rules(funnel), [])
  const otherCall = tree({
    'apps/web/src/server/handlers/a/route.ts': 'const t = createAppTranslator(l, guess())\n',
  })
  assert.deepEqual(rules(otherCall), ['server-numerals-not-latn-literal'])
  const otherLiteral = tree({
    'apps/web/src/server/handlers/a/route.ts': "const t = createAppTranslator(l, 'arab')\n",
  })
  assert.deepEqual(rules(otherLiteral), ['server-numerals-not-latn-literal'])
  const hook = tree({
    'apps/web/src/server/handlers/a/route.ts': 'const t = useAppTranslator(l)\n',
  })
  assert.deepEqual(rules(hook), ['hook-on-server'])
})

test('a component may pass a variable to createAppTranslator', () => {
  assert.deepEqual(
    rules(
      tree({ 'apps/web/src/components/C.tsx': 'const t = createAppTranslator(l, numerals)\n' }),
    ),
    [],
  )
})

test('a value import of createTranslator fails, a type import and the factory file do not', () => {
  assert.deepEqual(
    rules(
      tree({
        'apps/web/src/components/A.tsx': "import { createTranslator } from '@learning-hub/core'\n",
      }),
    ),
    ['import-of-createTranslator'],
  )
  assert.deepEqual(
    rules(
      tree({
        'apps/web/src/components/B.tsx':
          "import { createTranslator as ct } from '@learning-hub/core'\nexport const x = 1\n",
      }),
    ),
    ['import-of-createTranslator'],
  )
  assert.deepEqual(
    rules(
      tree({
        'apps/web/src/components/C.tsx':
          "import type { createTranslator } from '@learning-hub/core'\nimport { type createTranslator as T } from '@learning-hub/core'\n",
      }),
    ),
    [],
  )
  assert.deepEqual(
    rules(
      tree({
        'apps/web/src/lib/app-translator.ts':
          "import { createTranslator } from '@learning-hub/core'\nexport const x = createTranslator(l)\n",
      }),
    ),
    [],
  )
})

// The two shapes the gate exists to separate, taken from the files that broke it (#2183, #2192): a
// page or handler that builds its own translator is a finding, and one that only takes the shared
// translator is not. Both fixtures are a real file's shape, so the gate cannot pass by recognising
// only its own factory file.
test('a page that builds its own translator is reported, a page on the shared one is not', () => {
  const own = tree({
    'apps/web/app/search/page.tsx':
      "import { createTranslator } from '@learning-hub/core'\nexport const t = createTranslator('en')\n",
  })
  assert.deepEqual(rules(own), ['import-of-createTranslator', 'direct-construction'])
  const shared = tree({
    'apps/web/app/search/page.tsx':
      "import type { createTranslator } from '@learning-hub/core'\nimport { useAppTranslator } from '@/lib/use-app-translator'\nexport const t = useAppTranslator()\ntype T = ReturnType<typeof createTranslator>['t']\n",
  })
  assert.deepEqual(rules(shared), [])
})

// Rule 4, from the two components that shipped dead (#3762's shape): each bound only `tr` and called
// a bare `t(...)`, so mounting either one threw `ReferenceError: t is not defined` in English too.
test('a call to a translator the file never binds is reported', () => {
  const dead = tree({
    'apps/web/src/components/forms/A.tsx':
      "import { useAppTranslator } from '@/lib/use-app-translator'\nexport function A({ locale }: { locale?: string }) {\n  const tr = useAppTranslator(locale)\n  return <p>{tr.t('a')}{t('b')}</p>\n}\n",
  })
  assert.deepEqual(rules(dead), ['unbound-translator-call'])
})

test('every shape that binds t passes: destructured hook, props, import, plain const', () => {
  const shapes = {
    'apps/web/src/components/forms/B.tsx':
      "import { useAppTranslator } from '@/lib/use-app-translator'\nexport function B() {\n  const { t } = useAppTranslator()\n  return <p>{t('a')}</p>\n}\n",
    'apps/web/src/components/forms/C.tsx':
      'export function C({ t }: { t: (k: string) => string }) {\n  return <p>{t("a")}</p>\n}\n',
    'apps/web/src/components/forms/D.tsx':
      "import { t } from '@/lib/copy'\nexport const D = () => <p>{t('a')}</p>\n",
    'apps/web/src/components/forms/E.tsx':
      "export function E() {\n  const t = (k: string) => k\n  return <p>{t('a')}</p>\n}\n",
  }
  for (const [rel, text] of Object.entries(shapes)) {
    assert.deepEqual(rules(tree({ [rel]: text })), [], rel)
  }
})
