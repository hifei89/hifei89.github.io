import { readFile } from 'node:fs/promises'
import { resumeSchema } from '../src/content/resume.schema.ts'

const contentUrl = new URL('../content/resume.json', import.meta.url)

let raw: string
try {
  raw = await readFile(contentUrl, 'utf8')
} catch {
  console.error('无法读取 content/resume.json')
  process.exit(1)
}

let data: unknown
try {
  data = JSON.parse(raw)
} catch {
  console.error('content/resume.json 不是合法 JSON')
  process.exit(1)
}

const result = resumeSchema.safeParse(data)
if (!result.success) {
  console.error('简历内容不符合 schema：')
  for (const issue of result.error.issues) {
    console.error(`- ${issue.path.join('.') || '(root)'}: ${issue.message}`)
  }
  process.exit(1)
}

const serialized = JSON.stringify(result.data)
const leaks: string[] = []

if (/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(serialized)) {
  leaks.push('email-like value')
}

if (/(?<!\d)(?:\+?86[\s-]?)?1[3-9]\d(?:[\s-]?\d){8}(?!\d)/.test(serialized)) {
  leaks.push('phone-like value')
}

if (serialized.includes('薪资')) {
  leaks.push('salary wording')
}

if (leaks.length > 0) {
  console.error(`公开内容不得包含敏感信息：${leaks.join(', ')}`)
  process.exit(1)
}

console.log(
  `内容有效：${result.data.profile.name}，${result.data.experience.length} 段经历，${result.data.education.length} 条教育记录。`,
)
