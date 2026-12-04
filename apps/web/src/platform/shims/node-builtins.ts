/**
 * Tauri-target stand-in for the Node built-ins (`node:fs`, `node:path`,
 * `node:module`, `node:url`, `node:fs/promises`) that shared packages import
 * for their Node-only code paths (db path resolution, fs image store,
 * filesystem plugin scanning). Under Tauri those paths are never taken — the
 * worker passes explicit paths/drivers and uses the DB-backed image store —
 * so these only need to resolve. Anything that *does* reach them fails loudly
 * instead of silently misbehaving.
 *
 * Aliased in next.config.ts for LEARNING_HUB_TARGET=tauri only.
 */
function unavailable(name: string): never {
  throw new Error(`${name} is not available in the Tauri webview`)
}

// node:fs
export const existsSync = (): boolean => false
export const mkdirSync = (): void => unavailable('fs.mkdirSync')
export const readFileSync = (): never => unavailable('fs.readFileSync')
export const readdirSync = (): never => unavailable('fs.readdirSync')
export const statSync = (): never => unavailable('fs.statSync')
export const statfsSync = (): never => unavailable('fs.statfsSync')
export const renameSync = (): never => unavailable('fs.renameSync')
export const unlinkSync = (): never => unavailable('fs.unlinkSync')
export const writeFileSync = (): never => unavailable('fs.writeFileSync')
// node:fs/promises
export const mkdir = async (): Promise<never> => unavailable('fs.mkdir')
export const writeFile = async (): Promise<never> => unavailable('fs.writeFile')
export const readFile = async (): Promise<never> => unavailable('fs.readFile')
// Names the browser bundle reaches through the packages (crypto digests, ciphers, random
// sources). Never executed in a webview; they resolve and then refuse.
export const createCipheriv = (): never => unavailable('shim.createCipheriv')
export const createDecipheriv = (): never => unavailable('shim.createDecipheriv')
export const createHash = (): never => unavailable('shim.createHash')
export const randomBytes = (): never => unavailable('shim.randomBytes')
export const randomInt = (): never => unavailable('shim.randomInt')

// node:path (pure string helpers — safe to implement)
export const sep = '/'
export const join = (...parts: string[]): string =>
  parts.filter(Boolean).join('/').replace(/\/+/g, '/')
export const resolve = join
export const dirname = (p: string): string => p.replace(/\/[^/]*$/, '') || '/'
export const basename = (p: string): string => p.split('/').pop() ?? ''
export const extname = (p: string): string => /\.[^./]*$/.exec(p)?.[0] ?? ''
// node:http and node:https
// Reached through the hub worker's handler registry (the LAN bridge and the link preview); a
// browser has no server and no raw socket, so these resolve and then refuse.
export const createServer = (): never => unavailable('http.createServer')
export const request = (): never => unavailable('http.request')
// node:dns/promises
// Same route: the link preview resolves a hostname before fetching it. Never in a browser.
export const lookup = async (): Promise<never> => unavailable('dns.lookup')
// node:crypto
// The browser has this one for real, so it is implemented rather than stubbed.
export const randomUUID = (): string => globalThis.crypto.randomUUID()
// node:module
export const createRequire = (): never => unavailable('module.createRequire')
// node:dgram
// Reached through the hub worker's handler registry (mDNS discovery); never executes in a browser.
export const createSocket = (): never => unavailable('dgram.createSocket')
// node:url
export const pathToFileURL = (p: string): URL => new URL(`file://${p}`)
export const fileURLToPath = (u: string | URL): string => new URL(u).pathname

export default {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  statfsSync,
  renameSync,
  unlinkSync,
  writeFileSync,
  createServer,
  request,
  lookup,
  randomUUID,
  mkdir,
  writeFile,
  readFile,
  sep,
  join,
  resolve,
  dirname,
  basename,
  extname,
  createRequire,
  pathToFileURL,
  fileURLToPath,
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
  randomInt,
}
