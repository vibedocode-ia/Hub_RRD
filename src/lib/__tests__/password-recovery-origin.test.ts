import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import {
  RECOVERY_ALLOWED_HOSTS,
  RECOVERY_FALLBACK_ORIGIN,
  RECOVERY_PATH,
  RECOVERY_PUBLIC_BASE_URL_ENV,
  recoveryUrl,
  resolveRecoveryOrigin,
} from '../password-recovery'

const read = (file: string) => readFileSync(path.join(process.cwd(), file), 'utf8')

const SETTINGS_ROUTE = 'src/app/api/settings/people/[id]/password-recovery/route.ts'
const INTERNAL_ROUTE = 'src/app/api/internal/password-recovery/route.ts'

/**
 * Synthetic placeholder only: this is deliberately not a real one-time token.
 * Any diagnostic message that could carry a token is passed through `redact`
 * so a token-shaped value never reaches the test log.
 */
const SYNTHETIC_TOKEN = 'SYNTHETIC-RECOVERY-TOKEN-NOT-A-SECRET'
const redact = (value: string) => value.split(SYNTHETIC_TOKEN).join('[REDACTED-TOKEN]')

test('the allowlist is exactly the single canonical HubRRD host', () => {
  assert.deepEqual(RECOVERY_ALLOWED_HOSTS, ['rrd.vibedocode.pro'])
  assert.equal(RECOVERY_FALLBACK_ORIGIN, 'https://rrd.vibedocode.pro')
})

test('with no configured base URL the origin is the hardcoded canonical production origin', () => {
  for (const unset of [undefined, null, '', '   ']) {
    assert.deepEqual(
      resolveRecoveryOrigin(unset),
      { ok: true, origin: 'https://rrd.vibedocode.pro', source: 'fallback' },
      `unset config (${JSON.stringify(unset)}) must fall back to the canonical origin`,
    )
  }
})

test('an explicitly configured canonical origin is accepted and used verbatim', () => {
  assert.deepEqual(
    resolveRecoveryOrigin('https://rrd.vibedocode.pro'),
    { ok: true, origin: 'https://rrd.vibedocode.pro', source: 'configured' },
  )
  // A trailing slash must normalize to the bare origin, not leak a path.
  assert.deepEqual(
    resolveRecoveryOrigin('https://rrd.vibedocode.pro/'),
    { ok: true, origin: 'https://rrd.vibedocode.pro', source: 'configured' },
  )
})

test('the resolver reads RRD_PUBLIC_BASE_URL from the environment by default', () => {
  const previous = process.env[RECOVERY_PUBLIC_BASE_URL_ENV]
  try {
    delete process.env[RECOVERY_PUBLIC_BASE_URL_ENV]
    assert.deepEqual(resolveRecoveryOrigin(), { ok: true, origin: 'https://rrd.vibedocode.pro', source: 'fallback' })

    process.env[RECOVERY_PUBLIC_BASE_URL_ENV] = 'https://rrd.vibedocode.pro'
    assert.deepEqual(resolveRecoveryOrigin(), { ok: true, origin: 'https://rrd.vibedocode.pro', source: 'configured' })

    process.env[RECOVERY_PUBLIC_BASE_URL_ENV] = 'https://attacker.example'
    assert.equal(resolveRecoveryOrigin().ok, false, 'an untrusted env value must fail closed')
  } finally {
    if (previous === undefined) delete process.env[RECOVERY_PUBLIC_BASE_URL_ENV]
    else process.env[RECOVERY_PUBLIC_BASE_URL_ENV] = previous
  }
})

test('a request-origin localhost or attacker host can never affect the generated link', () => {
  // The origin is derived purely from configuration: request origin, Host and
  // forwarded headers are not inputs to the resolver or the URL builder.
  const resolved = resolveRecoveryOrigin(undefined)
  assert.equal(resolved.ok, true)
  if (!resolved.ok) return
  const link = recoveryUrl(resolved.origin, SYNTHETIC_TOKEN)
  assert.ok(
    link.startsWith(`https://rrd.vibedocode.pro${RECOVERY_PATH}?token=`),
    redact(`generated link must use the canonical origin: ${link}`),
  )
  assert.doesNotMatch(link, /localhost|127\.0\.0\.1|attacker\.example/i)
})

test('untrusted, insecure or malformed configuration fails closed instead of falling back', () => {
  const failing: Array<[string, string]> = [
    ['http://rrd.vibedocode.pro', 'insecure-scheme'],
    ['https://attacker.example', 'untrusted-host'],
    ['https://rrd.vibedocode.pro.attacker.example', 'untrusted-host'],
    ['https://attacker-rrd.vibedocode.pro', 'untrusted-host'],
    ['https://localhost', 'untrusted-host'],
    ['https://user:pass@rrd.vibedocode.pro', 'credentials-not-allowed'],
    ['https://rrd.vibedocode.pro/recuperar-acesso?token=leak', 'query-or-hash-not-allowed'],
    ['https://rrd.vibedocode.pro/#fragment', 'query-or-hash-not-allowed'],
    ['rrd.vibedocode.pro', 'malformed-url'],
    ['https://', 'malformed-url'],
    ['not a url', 'malformed-url'],
  ]
  for (const [value, reason] of failing) {
    const result = resolveRecoveryOrigin(value)
    if (result.ok) assert.fail(`config ${value} must fail closed, not yield origin ${result.origin}`)
    assert.equal(result.reason, reason, `unexpected reason for ${value}`)
  }
})

test('both issuers resolve the canonical origin and fail closed before building a link', () => {
  for (const file of [SETTINGS_ROUTE, INTERNAL_ROUTE]) {
    const src = read(file)
    assert.match(src, /resolveRecoveryOrigin\(\)/, `${file} must call the canonical origin helper`)
    assert.match(src, /if \(!origin\.ok\)/, `${file} must guard on the origin resolution`)
    assert.match(src, /url: recoveryUrl\(origin\.origin, rawToken\)/, `${file} must build the link from the resolved origin`)
    const guard = src.indexOf('if (!origin.ok)')
    const urlIdx = src.indexOf('url: recoveryUrl(origin.origin, rawToken)')
    assert.ok(guard > -1 && urlIdx > guard, `${file} must validate the origin before building the URL`)
  }
})

test('the recovery routes never derive the origin from the request', () => {
  for (const file of [SETTINGS_ROUTE, INTERNAL_ROUTE]) {
    const src = read(file)
    assert.doesNotMatch(src, /nextUrl\.origin|nextUrl\.host/, `${file} must not read the request origin`)
    assert.doesNotMatch(src, /x-forwarded-host|x-forwarded-proto|\bhost\b\s*:/i, `${file} must not read host/forwarded headers`)
  }
})
