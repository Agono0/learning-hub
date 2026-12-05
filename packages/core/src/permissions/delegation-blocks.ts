/**
 * The actions a delegate can never perform (spec 11.39, PRM-431).
 *
 * Six classes. A delegation whose scope names any id in these classes is refused at creation, and
 * a delegate who tries one of them is refused with the action named. The rules this module holds:
 *
 * - The list is code, not data a workspace can edit, so a delegation cannot be widened past it.
 * - A refusal names the action class in plain words (labels below) and never a raw permission id.
 */

export type BlockedClassKey =
  | 'grant_access'
  | 'change_sign_in'
  | 'end_account_or_ownership'
  | 'further_delegation'
  | 'legal_or_data_request'
  | 'private_content'

export interface BlockedClass {
  readonly key: BlockedClassKey
  readonly permissionIds: readonly string[]
  readonly labelEn: string
  readonly labelAr: string
}

export const BLOCKED_DELEGATE_CLASSES: readonly BlockedClass[] = [
  {
    key: 'grant_access',
    permissionIds: ['access.grant', 'share.create'],
    labelEn: 'grant access to items',
    labelAr: 'منح الوصول إلى العناصر',
  },
  {
    key: 'change_sign_in',
    permissionIds: ['role.change', 'password.change', 'twofactor.change', 'email.change'],
    labelEn: 'change a role, password, two-step sign in or email',
    labelAr: 'تغيير دور أو كلمة مرور أو التحقق بخطوتين أو البريد',
  },
  {
    key: 'end_account_or_ownership',
    permissionIds: ['account.delete', 'workspace.leave', 'workspace.transfer_ownership'],
    labelEn: 'delete an account, leave a workspace or transfer ownership',
    labelAr: 'حذف حساب أو مغادرة مساحة عمل أو نقل الملكية',
  },
  {
    key: 'further_delegation',
    permissionIds: ['delegation.create'],
    labelEn: 'create a further delegation',
    labelAr: 'إنشاء تفويض آخر',
  },
  {
    key: 'legal_or_data_request',
    permissionIds: ['legal_hold.accept', 'data_request.accept'],
    labelEn: 'accept a legal hold or a data request',
    labelAr: 'قبول تعليق قانوني أو طلب بيانات',
  },
  {
    key: 'private_content',
    permissionIds: ['vault.read', 'notes.private_read', 'dm.read'],
    labelEn: 'read a private vault, private notes or direct messages',
    labelAr: 'قراءة الخزنة الخاصة أو الملاحظات الخاصة أو الرسائل المباشرة',
  },
]

export type DelegateActionCheck =
  | { readonly allowed: true }
  | { readonly allowed: false; readonly classKey: BlockedClassKey; readonly labelEn: string; readonly labelAr: string }

/** Whether a delegate may perform a permission id. Unknown ids are allowed here; the scope check decides them. */
export function checkDelegateAction(permissionId: string): DelegateActionCheck {
  for (const cls of BLOCKED_DELEGATE_CLASSES) {
    if (cls.permissionIds.includes(permissionId)) {
      return { allowed: false, classKey: cls.key, labelEn: cls.labelEn, labelAr: cls.labelAr }
    }
  }
  return { allowed: true }
}

/** The first blocked id in a scope, if any (PRM-431 rule 1: a block list entry is refused at creation). */
export function firstBlockedInScope(scope: readonly string[]): string | null {
  for (const id of scope) {
    if (!checkDelegateAction(id).allowed) return id
  }
  return null
}
