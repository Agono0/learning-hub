/** Source contract for the translator captured by the hands-free review callback. */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'

const src = readFileSync(join(__dirname, '../app/review/page.tsx'), 'utf8')

/** Reject an unknown source shape instead of inspecting an empty or unrelated slice. */
function voiceLoop(source: string) {
  const file = ts.createSourceFile(
    'page.tsx',
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  )
  const declarations: ts.VariableDeclaration[] = []
  function visit(node: ts.Node) {
    if (
      ts.isVariableDeclaration(node) &&
      node.name.getText(file) === 'runVoiceReviewForCurrentCard'
    ) {
      declarations.push(node)
    }
    ts.forEachChild(node, visit)
  }
  visit(file)
  if (declarations.length !== 1) throw new Error('Expected exactly one named voice callback')
  const call = declarations[0]!.initializer
  if (!call || !ts.isCallExpression(call) || call.expression.getText(file) !== 'useCallback') {
    throw new Error('Voice callback must be a useCallback call')
  }
  const [body, deps] = call.arguments
  if (
    call.arguments.length !== 2 ||
    !body ||
    !ts.isArrowFunction(body) ||
    !ts.isBlock(body.body) ||
    !deps ||
    !ts.isArrayLiteralExpression(deps)
  ) {
    throw new Error('Voice callback must have a block body and explicit dependency array')
  }
  const translated: string[] = []
  function translations(node: ts.Node) {
    if (ts.isCallExpression(node) && node.expression.getText(file) === 'keys.t') {
      const key = node.arguments[0]
      if (!key || !ts.isStringLiteral(key))
        throw new Error('Expected a literal voice translation key')
      translated.push(key.text)
    }
    ts.forEachChild(node, translations)
  }
  translations(body.body)
  return { deps: deps.elements.map((dep) => dep.getText(file)), translated }
}

describe('the hands-free review loop and the translator', () => {
  it('captures the translator object used by the callback', () => {
    expect(voiceLoop(src).deps).toContain('keys')
  })

  it('reads each local feedback line through keys.t', () => {
    expect(voiceLoop(src).translated).toEqual([
      'l7.review.voice.reading',
      'l7.review.voice.listening',
      'l7.review.voice.noAnswer',
      'l7.review.voice.heard',
      'l7.review.voice.correct',
      'l7.review.voice.answerIs',
      'l7.review.voice.error',
    ])
  })

  it('rejects source shapes the reader does not understand', () => {
    for (const source of [
      '',
      'const runVoiceReviewForCurrentCard = () => {}',
      'const runVoiceReviewForCurrentCard = useCallback(() => {}, dependencies)',
      'const runVoiceReviewForCurrentCard = useCallback(() => 1, [keys])',
      'const runVoiceReviewForCurrentCard = useCallback(() => {}, [keys]); const runVoiceReviewForCurrentCard = useCallback(() => {}, [keys])',
    ]) {
      expect(() => voiceLoop(source)).toThrow()
    }
  })

  it('detects losing the translator dependency even when the body still calls it', () => {
    const original =
      'const runVoiceReviewForCurrentCard = useCallback(() => { keys.t("reading") }, [keys])'
    expect(voiceLoop(original).deps).toContain('keys')
    expect(voiceLoop(original.replace('[keys]', '[]')).deps).not.toContain('keys')
  })
})
