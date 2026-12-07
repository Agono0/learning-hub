/**
 * The verdict rules, on a real HTTP server rather than a mocked fetch.
 *
 * The point of these cases is that each verdict names one condition and no other: a page that logs a
 * console error while returning 200 fails, a page that renders the error boundary while returning
 * 200 fails, a dynamic placeholder that 404s is skipped rather than failed, and a redirect is its own
 * verdict. A sweep whose rules quietly collapse those into "pass" is worse than no sweep.
 */
import { createServer } from 'node:http'
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { classify, errorMarkerIn, isErrorLine, shardRoutes, shotFileFor } from './run.mjs'

const marker = (why) => ({ marker: why, why })

describe('classify', () => {
  const base = { failure: null, status: 200, marker: null, consoleErrors: [], dynamic: false }

  it('passes a clean 200', () => {
    assert.deepEqual(classify(base), { verdict: 'pass', reason: null })
  })

  it('fails on a 5xx, a boundary marker, or a console error, in that order', () => {
    assert.equal(classify({ ...base, status: 500 }).verdict, 'fail')
    assert.deepEqual(classify({ ...base, marker: marker('the app error boundary rendered') }), {
      verdict: 'fail',
      reason: 'the app error boundary rendered',
    })
    assert.deepEqual(classify({ ...base, consoleErrors: ['Error: boom'] }), {
      verdict: 'fail',
      reason: 'console error during render',
    })
    // A 500 that also logged wins as the 500: the status is the stronger fact.
    assert.equal(
      classify({ ...base, status: 500, consoleErrors: ['Error: boom'] }).reason,
      'HTTP 500',
    )
  })

  it('reports a redirect as its own verdict rather than a pass or a failure', () => {
    assert.equal(classify({ ...base, status: 307 }).verdict, 'redirect')
    assert.equal(classify({ ...base, status: 308 }).verdict, 'redirect')
  })

  it('skips a dynamic placeholder that has no row, but fails a static 404', () => {
    assert.equal(classify({ ...base, status: 404, dynamic: true }).verdict, 'skipped')
    assert.equal(classify({ ...base, status: 404, dynamic: false }).verdict, 'fail')
  })

  it('fails a request that never produced a response', () => {
    assert.deepEqual(classify({ ...base, failure: 'TimeoutError: timed out' }), {
      verdict: 'fail',
      reason: 'TimeoutError: timed out',
    })
  })

  it('fails a 1xx/3xx-adjacent oddity rather than passing it', () => {
    assert.equal(classify({ ...base, status: 204 }).verdict, 'pass')
    assert.equal(classify({ ...base, status: 418 }).verdict, 'fail')
  })
})

describe('errorMarkerIn', () => {
  it('finds each marker the app can leave in HTML', () => {
    assert.match(errorMarkerIn('<h1>Something went wrong</h1>')?.why, /error boundary/)
    assert.notEqual(errorMarkerIn('Application error: a server-side exception has occurred'), null)
    assert.notEqual(errorMarkerIn('self.__next_error__ = true'), null)
    assert.equal(errorMarkerIn('<h1>Habits</h1>'), null)
  })
})

describe('isErrorLine', () => {
  it('counts a line that says it is an error', () => {
    for (const line of [
      'Error: Cannot read properties of undefined',
      'TypeError: x is not a function',
      '⨯ app/habits/page.tsx:12:3',
      'UnhandledPromiseRejection: nope',
      'Failed to compile.',
    ]) {
      assert.equal(isErrorLine(line), true)
    }
  })

  it('leaves ordinary log lines alone', () => {
    for (const line of [
      '✓ Ready in 249ms',
      '✓ Compiled /habits in 1.2s',
      'GET /habits 200 in 41ms',
      '[seed] ok — quotes: 127',
    ]) {
      assert.equal(isErrorLine(line), false)
    }
  })
})

describe('shardRoutes', () => {
  const routes = Array.from({ length: 10 }, (_, i) => ({ path: `/r${i}` }))

  it('tiles the list with no route in two shards and none missing', () => {
    const seen = []
    for (let n = 1; n <= 4; n++)
      seen.push(...shardRoutes(routes, { index: n, total: 4 }).map((r) => r.path))
    assert.deepEqual(seen.sort(), routes.map((r) => r.path).sort())
    assert.equal(new Set(seen).size, seen.length)
  })

  it('gives the same routes to the same shard every time', () => {
    const a = shardRoutes(routes, { index: 2, total: 3 }).map((r) => r.path)
    const b = shardRoutes([...routes], { index: 2, total: 3 }).map((r) => r.path)
    assert.deepEqual(a, b)
    assert.deepEqual(a, ['/r1', '/r4', '/r7'])
  })
})

describe('a live server', () => {
  it('passes a clean page and fails one that renders the boundary', async () => {
    const server = createServer((req, res) => {
      if (req.url === '/good') {
        res.writeHead(200, { 'content-type': 'text/html' })
        res.end('<h1>Habits</h1>')
        return
      }
      res.writeHead(200, { 'content-type': 'text/html' })
      res.end('<h1>Something went wrong</h1>')
    })
    await new Promise((r) => server.listen(0, '127.0.0.1', r))
    const { port } = server.address()
    try {
      const { requestRoute } = await import('./run.mjs')
      const log = { between: () => [] }
      const good = await requestRoute(
        `http://127.0.0.1:${port}`,
        { path: '/good', file: 'x' },
        '',
        5000,
        log,
        false,
      )
      const bad = await requestRoute(
        `http://127.0.0.1:${port}`,
        { path: '/bad', file: 'x' },
        '',
        5000,
        log,
        false,
      )
      assert.equal(good.verdict, 'pass')
      assert.equal(bad.verdict, 'fail')
      assert.match(bad.reason, /error boundary/)
    } finally {
      server.close()
    }
  })
})

describe('shotFileFor', () => {
  it('names a failed route after its path, so a shot is findable from the verdict', () => {
    assert.equal(shotFileFor('/courses/course'), 'courses-course.png')
    assert.equal(shotFileFor('/'), 'root.png')
    assert.equal(shotFileFor('/settings/billing'), 'settings-billing.png')
  })

  it('keeps one file per route, so two routes cannot overwrite each other', () => {
    const routes = ['/courses', '/courses/course', '/courses/lesson']
    const names = routes.map(shotFileFor)
    assert.equal(new Set(names).size, routes.length)
  })
})
