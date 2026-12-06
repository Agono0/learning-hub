import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'
import { test } from 'node:test'
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const paths = [
  'apps/web/app/curriculum/page.tsx',
  'apps/web/app/inbox/automation/page.tsx',
  'apps/web/app/ideas/page.tsx',
  'apps/web/src/components/StudyPlannerMatrix.tsx',
  'apps/web/src/components/ambient/MixerPanel.tsx',
  'apps/web/src/components/forms/FormResponses.tsx',
  'apps/web/src/components/pages/PageCanvas.tsx',
  'apps/web/src/components/pages/designer/DeletePageUndo.tsx',
]
for (const path of paths)
  test(`${path} keeps CSS percentages independent of locale`, () => {
    const source = ts.createSourceFile(
      path,
      readFileSync(resolve(root, path), 'utf8'),
      ts.ScriptTarget.Latest,
      true,
    )
    let styles = 0
    function walk(node) {
      if (ts.isJsxAttribute(node) && node.name.getText(source) === 'style') {
        styles++
        assert.doesNotMatch(node.getText(source), /formatAppPercent\s*\(/)
      }
      ts.forEachChild(node, walk)
    }
    walk(source)
    assert.ok(styles > 0)
  })
