const noop = (..._args: unknown[]): unknown => undefined
export const existsSync = (): boolean => false
export const readFileSync = (): string => ''
export const writeFileSync = noop
export const mkdirSync = noop
export const rmSync = noop
export const statSync = (): unknown => ({})
export const readdirSync = (): string[] => []
export const dirname = (p: string): string => p
export const join = (...p: string[]): string => p.join('/')
export const resolve = (...p: string[]): string => p.join('/')
export const basename = (p: string): string => p
export const extname = (): string => ''
export const createRequire = (): ((id: string) => unknown) => () => ({})
export const randomUUID = (): string => '00000000-0000-4000-8000-000000000000'
export const randomBytes = (n: number): Uint8Array => new Uint8Array(n)
export const randomInt = (): number => 0
export const createHash = () => ({ update: noop, digest: () => '' })
export const homedir = (): string => '/'
export const tmpdir = (): string => '/tmp'
export const platform = (): string => 'browser'
export const fileURLToPath = (p: string): string => p
export const pathToFileURL = (p: string): string => new URL(`file://${p}`)
export const inspect = (v: unknown): string => String(v)
export const promisify = (fn: unknown): unknown => fn
export default {}
export const createCipheriv = (): unknown => ({ update: noop, final: noop })
export const createDecipheriv = (): unknown => ({ update: noop, final: noop })
