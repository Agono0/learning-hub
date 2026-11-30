/**
 * VTB-400.3: the manifest is signed with the creator's channel key and verified before anything
 * is read; a failure names the check (signature, or the hash of the tampered file).
 */
import { describe, expect, it } from 'vitest'
import { parseTemplateDocument, type TemplateDocument } from '../src/template-doc'
import { buildRelease, type ReleasePackage } from '../src/template-package/build'
import {
  generateChannelKey,
  manifestFingerprint,
  signManifest,
  verifyManifestSignature,
  verifySignedRelease,
  type SignedReleasePackage,
} from '../src/template-package/signature'

const id = (c: string) => c.repeat(21)
const R = id('r')
const A = id('a')

function doc(text: string): TemplateDocument {
  const r = parseTemplateDocument({
    schema: 1,
    templateId: 't',
    title: 'T',
    pages: [{ id: 'p', title: 'P', root: R }],
    nodes: {
      [R]: { id: R, kind: 'stack', children: [A] },
      [A]: { id: A, kind: 'text', props: { text }, lock: 'input' },
    },
    breakpoints: [{ id: 'base', label: 'b', condition: { type: 'none' } }],
  })
  if (!r.ok) throw new Error('bad doc')
  return r.doc
}

const KEY = generateChannelKey((n) => new Uint8Array(n).fill(7))
const KEY2 = generateChannelKey((n) => new Uint8Array(n).fill(9))

function signedPackage(text = 'a', key = KEY): SignedReleasePackage {
  const built = buildRelease(doc(text), '1.0.0', 1000)
  if (!built.ok) throw new Error('build failed')
  return { manifest: signManifest(built.pkg.manifest, key), files: built.pkg.files }
}

describe('manifest signature (VTB-400.3)', () => {
  it('is deterministic: same manifest and key, same signature', () => {
    const built = buildRelease(doc('a'), '1.0.0', 1000)
    if (!built.ok) throw new Error('build failed')
    const one = signManifest(built.pkg.manifest, KEY)
    const two = signManifest(built.pkg.manifest, KEY)
    expect(one.signature.value).toBe(two.signature.value)
    expect(manifestFingerprint(one)).toBe(manifestFingerprint(two))
  })

  it('verifies a signed package with the right key', () => {
    const r = verifySignedRelease(signedPackage(), KEY)
    expect(r.ok).toBe(true)
    expect(verifyManifestSignature(signedPackage().manifest, KEY).ok).toBe(true)
  })

  it('refuses the wrong key, a tampered manifest field, and a missing signature', () => {
    const pkg = signedPackage()
    const wrongKey = verifySignedRelease(pkg, KEY2)
    expect(wrongKey.ok).toBe(false)
    if (!wrongKey.ok) expect(wrongKey.failed).toBe('signature')
    const tampered = { ...pkg, manifest: { ...pkg.manifest, version: '9.9.9' } }
    const t = verifySignedRelease(tampered, KEY)
    expect(t.ok).toBe(false)
    if (!t.ok) expect(t.failed).toBe('signature')
    const unsigned: ReleasePackage = { manifest: { ...pkg.manifest }, files: pkg.files }
    delete (unsigned.manifest as { signature?: unknown }).signature
    const u = verifySignedRelease(unsigned as SignedReleasePackage, KEY)
    expect(u.ok).toBe(false)
    if (!u.ok) expect(u.message).toContain('not signed')
  })

  it('checks the signature before reading any file', () => {
    const pkg = signedPackage()
    // Tamper with both: bad key and a damaged file. The signature failure is reported first.
    const [hash] = pkg.manifest.files.map((f) => f.hash)
    pkg.files[hash] = 'tampered'
    const r = verifySignedRelease(pkg, KEY2)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.failed).toBe('signature')
  })

  it('names the file hash when the signature holds but a file is tampered', () => {
    const pkg = signedPackage()
    const [hash] = pkg.manifest.files.map((f) => f.hash)
    pkg.files[hash] = 'tampered'
    const r = verifySignedRelease(pkg, KEY)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.failed).toBe(hash)
  })

  it('rejects an unknown signature algorithm', () => {
    const pkg = signedPackage()
    const m = { ...pkg.manifest, signature: { alg: 'rsa' as never, value: 'x' } }
    const r = verifyManifestSignature(m, KEY)
    expect(r.ok).toBe(false)
  })
})

describe('stored release signing', () => {
  it('signs and verifies a stored release, and the signature survives the store round trip', async () => {
    const { signStoredRelease, verifyStoredRelease } =
      await import('../src/template-package/signature')
    const { serializeDrafts, loadDrafts } = await import('../src/template-editor/storage')
    const release = { version: '1.0.0', createdAt: 1000, hash: 'h', doc: doc('a') }
    const signature = signStoredRelease(release, KEY)
    expect(signature).not.toBeNull()
    const signed = { ...release, signature: signature! }
    expect(verifyStoredRelease(signed, KEY)).toBe(true)
    expect(verifyStoredRelease(signed, KEY2)).toBe(false)
    expect(verifyStoredRelease({ ...signed, doc: doc('b') }, KEY)).toBe(false)
    expect(verifyStoredRelease(release, KEY)).toBe(false)
    const drafts = [{ id: 't', updatedAt: 1, doc: doc('a'), releases: [signed] }]
    const back = loadDrafts(serializeDrafts(drafts))
    expect(back.drafts[0]?.releases?.[0]?.signature).toEqual(signature)
    expect(
      back.drafts[0]?.releases?.[0] && verifyStoredRelease(back.drafts[0].releases[0], KEY),
    ).toBe(true)
  })
})
