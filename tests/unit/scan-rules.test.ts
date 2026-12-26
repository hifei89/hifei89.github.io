import { describe, expect, it } from 'vitest'
import { scanText } from '../../scripts/lib/scan-rules'

describe('public artifact scan rules', () => {
  it('reports Supabase and GitHub credentials without printing their values', () => {
    const fakeSupabaseSecret = `sb_secret_${'a'.repeat(24)}`
    const fakeGithubToken = `ghp_${'b'.repeat(36)}`
    const fakeFineGrainedToken = `github_pat_${'c'.repeat(40)}`
    const findings = scanText([
      fakeSupabaseSecret,
      fakeGithubToken,
      fakeFineGrainedToken,
    ].join('\n'))

    expect(findings.map((finding) => finding.rule).sort()).toEqual([
      'supabase-secret-key',
      'github-token',
      'github-fine-grained-token',
    ].sort())
    expect(JSON.stringify(findings)).not.toContain(fakeSupabaseSecret)
  })

  it('detects a decoded service-role JWT and private key blocks', () => {
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url')
    const payload = Buffer.from(JSON.stringify({ role: 'service_role' })).toString('base64url')
    const serviceJwt = `${header}.${payload}.${'s'.repeat(32)}`

    expect(scanText(`${serviceJwt}\n-----BEGIN PRIVATE KEY-----`).map((finding) => finding.rule)).toEqual([
      'private-key-block',
      'service-role-jwt',
    ])
  })

  it('detects forbidden sensitive values by index without returning the value', () => {
    const canary = 'fixture.person@example.test'
    const findings = scanText(`prefix ${canary} suffix`, [canary])

    expect(findings).toEqual([{ rule: 'forbidden-sensitive-value[0]', line: 1 }])
    expect(JSON.stringify(findings)).not.toContain(canary)
  })

  it('accepts ordinary resume output without false findings', () => {
    const ordinary = '<h1>沈飞宏</h1><p>Python 高级开发 / AI 应用工程</p><script src="/assets/app.js"></script>'

    expect(scanText(ordinary)).toEqual([])
  })
})
