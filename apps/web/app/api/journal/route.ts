// Route shim — the implementation lives in the runtime-neutral handler (@/server/handlers/journal/route).
export { GET, POST, DELETE } from '@/server/handlers/journal/route'

export const runtime = 'nodejs'
