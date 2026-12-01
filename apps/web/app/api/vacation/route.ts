// Route shim — the implementation lives in the runtime-neutral handler (@/server/handlers/vacation/route).
export { GET, POST, DELETE } from '@/server/handlers/vacation/route'

export const runtime = 'nodejs'
