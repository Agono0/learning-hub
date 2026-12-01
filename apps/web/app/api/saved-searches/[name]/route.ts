// Route shim — the implementation lives in the runtime-neutral handler (@/server/handlers/saved-searches/[name]/route).
export { PATCH, DELETE } from '@/server/handlers/saved-searches/[name]/route'

export const runtime = 'nodejs'
