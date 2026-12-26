export interface ScanFinding {
  rule: string
  line: number
}

interface SecretRule {
  name: string
  pattern: RegExp
}

const SECRET_RULES: SecretRule[] = [
  {
    name: 'supabase-secret-key',
    pattern: /sb_secret_[A-Za-z0-9_-]{16,}/g,
  },
  {
    name: 'github-fine-grained-token',
    pattern: /github_pat_[A-Za-z0-9_]{30,}/g,
  },
  {
    name: 'github-token',
    pattern: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{30,}\b/g,
  },
  {
    name: 'private-key-block',
    pattern: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g,
  },
  {
    name: 'public-secret-environment-name',
    pattern: /\bVITE_[A-Z0-9_]*(?:SECRET|SERVICE_ROLE|PRIVATE)[A-Z0-9_]*\b/g,
  },
]

const JWT_PATTERN = /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g

function lineAt(text: string, index: number): number {
  return text.slice(0, index).split('\n').length
}

function decodeJwtRole(token: string): string | null {
  try {
    const payload = JSON.parse(Buffer.from(token.split('.')[1] ?? '', 'base64url').toString('utf8')) as {
      role?: unknown
    }
    return typeof payload.role === 'string' ? payload.role : null
  } catch {
    return null
  }
}

export function scanText(text: string, forbiddenValues: string[] = []): ScanFinding[] {
  const findings: ScanFinding[] = []

  for (const rule of SECRET_RULES) {
    const pattern = new RegExp(rule.pattern.source, rule.pattern.flags)
    for (const match of text.matchAll(pattern)) {
      findings.push({ rule: rule.name, line: lineAt(text, match.index ?? 0) })
    }
  }

  const jwtPattern = new RegExp(JWT_PATTERN.source, JWT_PATTERN.flags)
  for (const match of text.matchAll(jwtPattern)) {
    const role = decodeJwtRole(match[0])
    if (role === 'service_role' || role === 'supabase_admin') {
      findings.push({ rule: 'service-role-jwt', line: lineAt(text, match.index ?? 0) })
    }
  }

  forbiddenValues.forEach((value, index) => {
    if (value.length === 0) {
      return
    }
    let start = 0
    while (start < text.length) {
      const foundAt = text.indexOf(value, start)
      if (foundAt < 0) {
        break
      }
      findings.push({ rule: `forbidden-sensitive-value[${index}]`, line: lineAt(text, foundAt) })
      start = foundAt + value.length
    }
  })

  return findings
}
