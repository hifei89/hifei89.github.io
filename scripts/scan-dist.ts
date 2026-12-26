import { existsSync } from 'node:fs'
import { readdir, readFile } from 'node:fs/promises'
import { dirname, extname, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { scanText, type ScanFinding } from './lib/scan-rules.ts'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const distDir = resolve(root, 'dist')
const textExtensions = new Set(['.html', '.js', '.mjs', '.css', '.json', '.txt', '.svg', '.map', '.webmanifest'])

function parseForbiddenValues(): string[] {
  const raw = process.env.SCAN_DIST_FORBIDDEN_VALUES
  if (!raw) {
    return []
  }

  const parsed: unknown = JSON.parse(raw)
  if (!Array.isArray(parsed) || parsed.some((value) => typeof value !== 'string')) {
    throw new Error('SCAN_DIST_FORBIDDEN_VALUES 必须是字符串数组的 JSON')
  }
  return parsed
}

async function collectTextFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true })
  const files: string[] = []
  for (const entry of entries) {
    const fullPath = resolve(directory, entry.name)
    if (entry.isDirectory()) {
      files.push(...await collectTextFiles(fullPath))
    } else if (entry.isFile() && textExtensions.has(extname(entry.name).toLowerCase())) {
      files.push(fullPath)
    }
  }
  return files
}

if (!existsSync(distDir)) {
  console.error('dist 目录不存在，请先运行 pnpm build')
  process.exit(1)
}

const forbiddenValues = parseForbiddenValues()
const files = await collectTextFiles(distDir)
const findings: Array<ScanFinding & { file: string }> = []

for (const file of files) {
  const text = await readFile(file, 'utf8')
  for (const finding of scanText(text, forbiddenValues)) {
    findings.push({ ...finding, file: relative(root, file).replaceAll('\\', '/') })
  }
}

if (findings.length > 0) {
  console.error(`scan-dist 发现 ${findings.length} 个潜在敏感内容：`)
  for (const finding of findings) {
    console.error(`- ${finding.rule} at ${finding.file}:${finding.line}`)
  }
  process.exit(1)
}

console.log(`scan-dist 通过：已扫描 ${files.length} 个公开产物文件，未发现凭证或禁止值。`)
