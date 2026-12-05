import {
  PERMISSION_CATALOG,
  type PermissionId,
  type PermissionPlatform,
  type PermissionStatus,
} from '@learning-hub/core/permissions'
import { useAppTranslator } from '@/lib/use-app-translator'
import './lib-lane-catalogs'

export function usePermissionCopy() {
  const { t } = useAppTranslator()
  const copy = (key: string, fallback: string, params?: Record<string, string | number>) => {
    const v = t(key, params)
    return v === key ? fallback : v
  }
  const list = (id: PermissionId, kind: string, source: readonly string[]) =>
    source.map((en, i) => copy(`permission.${id}.${kind}.${i}`, en))
  return {
    t,
    copy,
    title: (id: PermissionId) => copy(`permission.${id}.title`, PERMISSION_CATALOG[id].title),
    summary: (id: PermissionId) => copy(`permission.${id}.summary`, PERMISSION_CATALOG[id].summary),
    denied: (id: PermissionId) => list(id, 'denied', PERMISSION_CATALOG[id].deniedImpact),
    enables: (id: PermissionId) => list(id, 'enable', PERMISSION_CATALOG[id].enables),
    steps: (id: PermissionId, platform: PermissionPlatform) => {
      const own = PERMISSION_CATALOG[id].grantSteps[platform]
      const source = own ?? PERMISSION_CATALOG[id].grantSteps.web ?? []
      return list(id, `step.${own ? platform : 'web'}`, source)
    },
    status: (s: PermissionStatus, fallback: string) => copy(`permission.status.${s}`, fallback),
    platform: (p: PermissionPlatform) => copy(`permission.platform.${p}`, p),
  }
}
