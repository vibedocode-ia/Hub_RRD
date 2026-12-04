import { createHash, randomBytes } from 'crypto'
import { canChangePasswordFor, type LocalUserRole, type RrdPermission } from '@/lib/permissions'

/** Local administrators may only mint one-time recovery links for strictly lower roles. */
export const PASSWORD_RECOVERY_TTL_MINUTES = 15
export const RECOVERY_PATH = '/recuperar-acesso'

export interface RecoveryActor {
  id: string
  role: LocalUserRole
  permissions: readonly RrdPermission[]
}

export interface RecoveryTarget {
  id: string
  role: LocalUserRole
  isActive: boolean
}

export type RecoveryIssueReason = 'unauthenticated' | 'permission' | 'authority' | 'target'

export type RecoveryIssueDecision =
  | { ok: true }
  | { ok: false, status: 401 | 403 | 404, reason: RecoveryIssueReason }

export const RECOVERY_ISSUE_ERRORS: Record<RecoveryIssueReason, string> = {
  unauthenticated: 'Não autorizado',
  permission: 'Permissão insuficiente',
  authority: 'Só é permitido gerar link de recuperação para uma pessoa com papel estritamente inferior ao seu.',
  target: 'Pessoa não encontrada.',
}

/**
 * Pure, database-free authorization for the settings recovery issuer.
 * Nonexistent, inactive and malformed targets are deliberately indistinguishable
 * so the route never reveals whether an account exists.
 */
export function decideRecoveryIssue(actor: RecoveryActor | null, target: RecoveryTarget | null): RecoveryIssueDecision {
  if (!actor) return { ok: false, status: 401, reason: 'unauthenticated' }
  if (!actor.permissions.includes('people.manage')) return { ok: false, status: 403, reason: 'permission' }
  if (!target || !target.isActive) return { ok: false, status: 404, reason: 'target' }
  if (!canChangePasswordFor(actor.role, target.role, target.id === actor.id)) return { ok: false, status: 403, reason: 'authority' }
  return { ok: true }
}

export function generateRecoveryToken(): string {
  return randomBytes(32).toString('base64url')
}

export function hashRecoveryToken(rawToken: string): string {
  return createHash('sha256').update(rawToken).digest('hex')
}

export function recoveryExpiry(now: Date, ttlMinutes: number = PASSWORD_RECOVERY_TTL_MINUTES): Date {
  return new Date(now.getTime() + ttlMinutes * 60_000)
}

export function recoveryUrl(origin: string, rawToken: string): string {
  return new URL(`${RECOVERY_PATH}?token=${rawToken}`, origin).toString()
}

/** Environment variable that may pin the public origin of this single-tenant app. */
export const RECOVERY_PUBLIC_BASE_URL_ENV = 'RRD_PUBLIC_BASE_URL'

/** Canonical production origin of HubRRD, used when no base URL is configured. */
export const RECOVERY_FALLBACK_ORIGIN = 'https://rrd.vibedocode.pro'

/** The only host a configured public base URL may point at. */
export const RECOVERY_ALLOWED_HOSTS: readonly string[] = ['rrd.vibedocode.pro']

/** Reported when RRD_PUBLIC_BASE_URL is present but is not a trusted https origin. */
export const RECOVERY_ORIGIN_ERROR = 'Configuração de origem pública inválida.'

export type RecoveryOriginFailure =
  | 'malformed-url'
  | 'insecure-scheme'
  | 'untrusted-host'
  | 'credentials-not-allowed'
  | 'query-or-hash-not-allowed'

export type RecoveryOriginResolution =
  | { ok: true, origin: string, source: 'configured' | 'fallback' }
  | { ok: false, reason: RecoveryOriginFailure }

/**
 * Resolve the canonical recovery origin for this single-tenant deployment.
 *
 * Prefers the explicit `RRD_PUBLIC_BASE_URL` when set, otherwise the hardcoded
 * production origin. The origin is derived purely from configuration: the
 * request origin, the Host header and any forwarded headers are never consulted,
 * so a spoofed request can never steer a generated link elsewhere. A configured
 * value that is not a bare https origin on the allowlisted host fails closed
 * instead of silently falling back.
 */
export function resolveRecoveryOrigin(configured: string | null | undefined = process.env[RECOVERY_PUBLIC_BASE_URL_ENV]): RecoveryOriginResolution {
  const raw = (configured ?? '').trim()
  if (!raw) return { ok: true, origin: RECOVERY_FALLBACK_ORIGIN, source: 'fallback' }

  let url: URL
  try {
    url = new URL(raw)
  } catch {
    return { ok: false, reason: 'malformed-url' }
  }

  if (url.protocol !== 'https:') return { ok: false, reason: 'insecure-scheme' }
  if (url.username || url.password) return { ok: false, reason: 'credentials-not-allowed' }
  if (url.search || url.hash) return { ok: false, reason: 'query-or-hash-not-allowed' }
  if (!RECOVERY_ALLOWED_HOSTS.includes(url.hostname)) return { ok: false, reason: 'untrusted-host' }

  return { ok: true, origin: url.origin, source: 'configured' }
}
