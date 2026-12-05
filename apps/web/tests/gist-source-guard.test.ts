import { describe, expect, it } from 'vitest'
import { gistSource } from '@/server/gist-source'

/** Real gist ids are 32 lowercase hex characters; a raw URL names a 40-character revision. */
const ID = '5ceb20562b73344d9fb37c90d7a7f3cd'
const REV = '27ab3e338971532f96ece5a1040d2a67ca6aa5c1'
const RAW = `https://gist.githubusercontent.com/learner/${ID}/raw/${REV}/stats.json`
/**
 * The bare form, with no revision and no filename. It is the shape the Add Friend field suggests
 * (`apps/web/app/games/page.tsx`), and GitHub answers it with the file's content and no redirect.
 */
const RAW_BARE = `https://gist.githubusercontent.com/learner/${ID}/raw`

describe('a friend stats source', () => {
  it('accepts a raw URL with a revision and a file, and keeps it', () => {
    expect(gistSource(RAW)).toEqual({ kind: 'raw', url: RAW })
  })

  it('accepts the bare raw URL with no revision or file, and keeps it', () => {
    expect(gistSource(RAW_BARE)).toEqual({ kind: 'raw', url: RAW_BARE })
    expect(gistSource(`${RAW_BARE}/`)).toEqual({ kind: 'raw', url: `${RAW_BARE}/` })
  })

  it('accepts a share URL and rebuilds it as an API URL', () => {
    expect(gistSource(`https://gist.github.com/learner/${ID}`)).toEqual({
      kind: 'api',
      url: `https://api.github.com/gists/${ID}`,
    })
  })

  it('refuses a host that only mentions the raw host', () => {
    expect(gistSource('https://example.invalid/?gist.githubusercontent.com')).toBeNull()
    expect(
      gistSource(
        `https://gist.githubusercontent.com.example.invalid/learner/${ID}/raw/${REV}/s.json`,
      ),
    ).toBeNull()
  })

  it('refuses a non-https scheme and embedded credentials', () => {
    expect(
      gistSource(`http://gist.githubusercontent.com/learner/${ID}/raw/${REV}/s.json`),
    ).toBeNull()
    expect(
      gistSource(`https://user:pass@gist.githubusercontent.com/learner/${ID}/raw/${REV}/s.json`),
    ).toBeNull()
  })

  it('refuses a raw host path that is not a raw path', () => {
    expect(gistSource(`https://gist.githubusercontent.com/learner/${ID}`)).toBeNull()
    expect(gistSource(`https://gist.githubusercontent.com/learner/${ID}/rawish`)).toBeNull()
  })

  it('refuses anything that is not an https URL', () => {
    expect(gistSource('not a url')).toBeNull()
    expect(gistSource('file:///etc/passwd')).toBeNull()
    expect(gistSource('https://169.254.169.254/latest/meta-data/')).toBeNull()
  })
})
