/**
 * The key-domain cases: which run-time built keys reach a catalog key, and which reach nothing.
 *
 * The rule that matters is the refusal. A variable is a domain only when the file states one, and
 * every member has to be a catalog key; a property of an object, a call result, an imported type or
 * a member that is not a key reaches nothing, and no ancestor prefix stands in for it.
 */
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { dynamicKeysFromSource } from './lib/i18n-key-domain.mjs'

const CATALOG = new Set(['a.x', 'a.y', 'a.z', 'b.one', 'b.two', 'c.p.q'])
const read = (source) =>
  dynamicKeysFromSource(
    source,
    'f.tsx',
    (k) => CATALOG.has(k),
    () => true,
  )
const reached = (source) => [...read(source).keys].sort()

describe('dynamicKeysFromSource: provable domains', () => {
  it('reads a union of string literals on a parameter', () => {
    assert.deepEqual(reached("const f = (k: 'x' | 'y') => t(`a.${k}`)"), ['a.x', 'a.y'])
  })

  it('reads a union through an alias in the same file', () => {
    assert.deepEqual(reached("type K = 'x' | 'z'\nconst f = (k: K) => t(`a.${k}`)"), ['a.x', 'a.z'])
  })

  it('reads an as const tuple through map, forEach and for-of', () => {
    const head = "const IDS = ['x', 'y'] as const\n"
    assert.deepEqual(reached(head + 'IDS.map((i) => t(`a.${i}`))'), ['a.x', 'a.y'])
    assert.deepEqual(reached(head + 'IDS.forEach((i) => t(`a.${i}`))'), ['a.x', 'a.y'])
    assert.deepEqual(reached(head + "for (const i of IDS) t('a.' + i)"), ['a.x', 'a.y'])
  })

  it('reads (typeof TUPLE)[number]', () => {
    const source =
      "const IDS = ['x', 'y'] as const\nconst f = (k: (typeof IDS)[number]) => t(`a.${k}`)"
    assert.deepEqual(reached(source), ['a.x', 'a.y'])
  })

  it('reads a conditional between literals and a product of two variables', () => {
    assert.deepEqual(reached("t(`a.${on ? 'x' : 'y'}`)"), ['a.x', 'a.y'])
    const source = "const f = (n: 'b' | 'c', m: 'one' | 'two') => t(`${n}.${m}`)"
    assert.deepEqual(reached("const f = (m: 'one' | 'two') => t(`b.${m}`)"), ['b.one', 'b.two'])
    assert.deepEqual(read(source).keys.size, 0, 'a head with no literal key shape is not read')
  })

  it('reads a suffix after the variable', () => {
    assert.deepEqual(reached("const f = (k: 'p') => t(`c.${k}.q`)"), ['c.p.q'])
  })
})

describe('dynamicKeysFromSource: refusals', () => {
  it('reaches nothing for a property, a call result or a variable it cannot place', () => {
    for (const source of [
      'const f = (o: { id: string }) => t(`a.${o.id}`)',
      't(`a.${pick()}`)',
      't(`a.${unknown}`)',
      'const f = (k: string) => t(`a.${k}`)',
    ]) {
      const r = read(source)
      assert.equal(r.keys.size, 0, source)
      assert.equal(r.unresolved.length, 1, source)
    }
  })

  it('reaches nothing when one member of the domain is not a catalog key', () => {
    const r = read("const f = (k: 'x' | 'nope') => t(`a.${k}`)")
    assert.equal(r.keys.size, 0, 'a.x is not credited when a.nope is not a key')
    assert.match(r.unresolved[0].reason, /a\.nope/)
  })

  it('does not widen to a prefix: a namespace reached by one variable credits only its members', () => {
    assert.deepEqual(reached("const f = (k: 'x') => t(`a.${k}`)"), ['a.x'])
  })

  it('does not read a mixed array as a domain', () => {
    assert.equal(read("const IDS = ['x', other]\nIDS.map((i) => t(`a.${i}`))").keys.size, 0)
  })

  it('skips a dotted template whose head cannot start a key', () => {
    const r = dynamicKeysFromSource(
      't(`a.${k}`)',
      'f.ts',
      (k) => CATALOG.has(k),
      () => false,
    )
    assert.equal(r.unresolved.length, 0)
  })
})

describe('dynamicKeysFromSource: narrowing by a conditional', () => {
  it('drops the compared literal from the branch that keeps the bare variable', () => {
    const source =
      "const f = (id: 'x' | 'q') => t(`a.${id === 'q' ? 'y' : id}`)\n" +
      "const g = (id: 'x' | 'q') => t(`a.${id !== 'q' ? id : 'z'}`)"
    assert.deepEqual(reached(source), ['a.x', 'a.y', 'a.z'])
  })

  it('does not narrow when the variable is not the one compared', () => {
    const source = "const f = (id: 'x' | 'q', o: string) => t(`a.${o === 'q' ? 'y' : id}`)"
    assert.equal(read(source).keys.size, 0, 'a.q is still a member, and it is not a key')
  })
})

describe('dynamicKeysFromSource: a chain of narrowing tests', () => {
  it('drops every literal ruled out before the bare variable', () => {
    const source =
      "const f = (id: 'x' | 'q' | 'r') => t(`a.${id === 'q' ? 'y' : id === 'r' ? 'z' : id}`)"
    assert.deepEqual(reached(source), ['a.x', 'a.y', 'a.z'])
  })
})

describe('dynamicKeysFromSource: a built string counts only when it reaches a translator', () => {
  it('does not count a string that is only compared', () => {
    const source = "const f = (id: 'x' | 'y') => { const k = `a.${id}`; return k === 'a.x' }"
    const read1 = read(source)
    assert.equal(read1.keys.size, 0)
    assert.equal(read1.notTranslator.length, 1, 'compared, so not a key use')
  })

  it('does not count a string stored in an object property', () => {
    const source = "const f = (id: 'x' | 'y') => ({ storageKey: `a.${id}` })"
    const read1 = read(source)
    assert.equal(read1.keys.size, 0)
    assert.equal(read1.notTranslator.length, 1)
  })

  it('counts a const that is passed to the translator', () => {
    const source = "const f = (id: 'x' | 'y') => { const k = `a.${id}`; return t(k) }"
    assert.deepEqual(reached(source), ['a.x', 'a.y'])
    assert.equal(read(source).notTranslator.length, 0)
  })

  it('counts a function result the translator receives', () => {
    const source =
      "function key(id: 'x' | 'y') { return `a.${id}` }\nconst f = (id: 'x' | 'y') => t(key(id))"
    assert.deepEqual(reached(source), ['a.x', 'a.y'])
  })

  it('counts a string handed to a call that already receives a translator', () => {
    const source = "const f = (id: 'x' | 'y') => lookup(t, `a.${id}`, 'fallback')"
    assert.deepEqual(reached(source), ['a.x', 'a.y'])
  })
})

describe('dynamicKeysFromSource: the head test does not decide alone (#7404)', () => {
  // The head test answers "does this dotted literal look like a catalog family?". It cannot answer
  // "is this a key use?" on its own: a string handed to a translator is one, whatever its head.
  const noFamily = () => false
  const readWith = (source, isKeyHead) =>
    dynamicKeysFromSource(source, 'f.tsx', (k) => CATALOG.has(k), isKeyHead)

  it('reads an expression handed to a translator even when its head names no catalog family', () => {
    const source = "const f = (k: 'x' | 'y') => t(`a.${k}`)"
    assert.deepEqual([...readWith(source, noFamily).keys].sort(), ['a.x', 'a.y'])
  })

  it('reports the missing key that a refused head used to drop unread', () => {
    const source = "const f = (k: 'x' | 'q') => t(`a.${k}`)"
    const found = readWith(source, noFamily)
    assert.equal(found.keys.size, 0)
    assert.equal(found.unresolved.length, 1)
    assert.match(found.unresolved[0].reason, /a\.q/)
  })

  it('drops an expression that neither reaches a translator nor names a family', () => {
    const source = "const f = (id: 'x' | 'y') => { const k = `a.${id}`; return k === 'a.x' }"
    const found = readWith(source, noFamily)
    assert.equal(found.keys.size, 0)
    assert.equal(found.unresolved.length, 0)
    assert.equal(found.notTranslator.length, 0, 'a property path is not a key use')
  })

  it('still reports a string a family head admits and nothing translates', () => {
    const source = "const f = (id: 'x' | 'y') => ({ storageKey: `a.${id}` })"
    const found = readWith(source, () => true)
    assert.equal(found.keys.size, 0)
    assert.equal(found.notTranslator.length, 1)
  })
})
