/**
 * @file apps/web/tests/project-bookmark-url.test.ts
 * @description A bookmark becomes a link only when it is a web link (spec 16.85 PJB-002).
 *
 * The project page put a stored bookmark value straight into an `href`, so a `javascript:` or
 * `data:` entry ran in the page it sat on. These tests pin the scheme rule, the prefix tricks it
 * has to survive, and the href a row is allowed to use.
 */

import { describe, expect, it } from 'vitest'
import { bookmarkHref, isSafeBookmarkUrl, NOT_A_WEB_LINK_TEXT } from '../src/lib/project-bookmarks'

describe('only the web is a link', () => {
  it('accepts https and http', () => {
    expect(isSafeBookmarkUrl('https://github.com/Agono0/learning-hub')).toBe(true)
    expect(isSafeBookmarkUrl('http://localhost:3000/tasks')).toBe(true)
  })

  it('accepts an upper case scheme', () => {
    expect(isSafeBookmarkUrl('HTTPS://EXAMPLE.COM/spec')).toBe(true)
  })

  it('trims surrounding space', () => {
    expect(isSafeBookmarkUrl('  https://a.dev  ')).toBe(true)
  })

  it('refuses javascript, data, vbscript and file', () => {
    expect(isSafeBookmarkUrl('javascript:alert(1)')).toBe(false)
    expect(isSafeBookmarkUrl('JavaScript:alert(1)')).toBe(false)
    expect(isSafeBookmarkUrl('data:text/html,<script>alert(1)</script>')).toBe(false)
    expect(isSafeBookmarkUrl('vbscript:msgbox(1)')).toBe(false)
    expect(isSafeBookmarkUrl('file:///etc/passwd')).toBe(false)
  })

  it('refuses a scheme split by a tab or a newline', () => {
    // Browsers strip these before parsing, so a prefix check would let them through.
    expect(isSafeBookmarkUrl('java\tscript:alert(1)')).toBe(false)
    expect(isSafeBookmarkUrl('java\nscript:alert(1)')).toBe(false)
    expect(isSafeBookmarkUrl(' javascript:alert(1)')).toBe(false)
  })

  it('refuses mailto, which the spec keeps as text', () => {
    expect(isSafeBookmarkUrl('mailto:someone@example.com')).toBe(false)
  })

  it('refuses a bare path, a blank and a relative value', () => {
    expect(isSafeBookmarkUrl('docs/spec.md')).toBe(false)
    expect(isSafeBookmarkUrl('   ')).toBe(false)
    expect(isSafeBookmarkUrl('/etc/hosts')).toBe(false)
  })
})

describe('a row gets an href only when it may', () => {
  it('gives a url bookmark its trimmed link', () => {
    expect(bookmarkHref({ type: 'url', value: ' https://a.dev/x ' })).toBe('https://a.dev/x')
  })

  it('gives no href to an unsafe url bookmark', () => {
    expect(bookmarkHref({ type: 'url', value: 'javascript:alert(1)' })).toBeNull()
  })

  it('never gives a file or a command an href', () => {
    expect(bookmarkHref({ type: 'file', value: '/home/me/spec.md' })).toBeNull()
    expect(bookmarkHref({ type: 'command', value: 'pnpm test' })).toBeNull()
    // Even a command that looks like a URL stays text: commands are never opened or run.
    expect(bookmarkHref({ type: 'command', value: 'https://a.dev' })).toBeNull()
  })

  it('names the state for the row that shows it', () => {
    expect(NOT_A_WEB_LINK_TEXT).toBe('Not a web link')
  })
})
