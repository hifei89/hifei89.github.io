import { z } from 'zod'

const idPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const yearMonthPattern = /^\d{4}-(0[1-9]|1[0-2])$/

const idSchema = z.string().regex(idPattern, '必须使用小写 kebab-case ID')
const yearMonthSchema = z.string().regex(yearMonthPattern, '日期必须使用 YYYY-MM 格式')
const httpUrlSchema = z.url().refine(
  (value) => {
    const protocol = new URL(value).protocol
    return protocol === 'http:' || protocol === 'https:'
  },
  '链接必须使用 http 或 https',
)
const shortTextSchema = z.string().trim().min(1).max(500)

const socialSchema = z.strictObject({
  id: z.enum(['github', 'zhihu', 'douban']),
  label: z.string().trim().min(1).max(30),
  url: httpUrlSchema,
})

const experienceSchema = z
  .strictObject({
    id: idSchema,
    company: z.string().trim().min(1).max(100),
    companyUrl: httpUrlSchema.optional(),
    role: z.string().trim().min(1).max(120),
    start: yearMonthSchema,
    end: yearMonthSchema.nullable(),
    current: z.boolean(),
    highlights: z.array(shortTextSchema).min(1).max(8),
    skills: z.array(z.string().trim().min(1).max(40)).max(20),
  })
  .superRefine((experience, ctx) => {
    if (experience.current && experience.end !== null) {
      ctx.addIssue({
        code: 'custom',
        path: ['end'],
        message: '当前经历不能填写结束时间',
      })
    }

    if (!experience.current && experience.end === null) {
      ctx.addIssue({
        code: 'custom',
        path: ['end'],
        message: '非当前经历必须填写结束时间',
      })
    }

    if (experience.end !== null && experience.end <= experience.start) {
      ctx.addIssue({
        code: 'custom',
        path: ['end'],
        message: '结束时间必须晚于开始时间',
      })
    }
  })

const educationSchema = z
  .strictObject({
    id: idSchema,
    kind: z.enum(['degree', 'course']),
    institution: z.string().trim().min(1).max(100),
    credential: z.string().trim().min(1).max(120),
    startYear: z.number().int().min(1900).max(2100),
    endYear: z.number().int().min(1900).max(2100),
    details: z.string().trim().min(1).max(300).optional(),
  })
  .superRefine((education, ctx) => {
    if (education.endYear < education.startYear) {
      ctx.addIssue({
        code: 'custom',
        path: ['endYear'],
        message: '结束年份不能早于开始年份',
      })
    }
  })

const skillGroupSchema = z.strictObject({
  id: idSchema,
  label: z.string().trim().min(1).max(40),
  items: z.array(z.string().trim().min(1).max(40)).min(1).max(20),
})

const languageSchema = z.strictObject({
  name: z.string().trim().min(1).max(40),
  level: z.string().trim().min(1).max(80),
})

export const resumeSchema = z
  .strictObject({
    schemaVersion: z.literal(1),
    profile: z.strictObject({
      name: z.string().trim().min(1).max(80),
      englishName: z.string().trim().min(1).max(80),
    }),
    target: z.strictObject({
      headline: z.string().trim().min(1).max(120),
      summary: z.string().trim().min(1).max(600),
      focus: z.array(z.string().trim().min(1).max(60)).min(1).max(6),
    }),
    socials: z.array(socialSchema).max(5),
    experience: z.array(experienceSchema).min(1).max(20),
    education: z.array(educationSchema).max(20),
    skills: z.array(skillGroupSchema).min(1).max(10),
    languages: z.array(languageSchema).max(10),
    interests: z.array(z.string().trim().min(1).max(60)).max(12),
    closing: z.string().trim().min(1).max(300).optional(),
  })
  .superRefine((resume, ctx) => {
    const experienceIds = new Set<string>()
    for (const [index, experience] of resume.experience.entries()) {
      if (experienceIds.has(experience.id)) {
        ctx.addIssue({
          code: 'custom',
          path: ['experience', index, 'id'],
          message: `经历 ID 重复：${experience.id}`,
        })
      }
      experienceIds.add(experience.id)
    }

    if (resume.experience.filter((experience) => experience.current).length > 1) {
      ctx.addIssue({
        code: 'custom',
        path: ['experience'],
        message: '只能有一个当前经历',
      })
    }

    const educationIds = new Set(resume.education.map((item) => item.id))
    if (educationIds.size !== resume.education.length) {
      ctx.addIssue({
        code: 'custom',
        path: ['education'],
        message: '教育经历 ID 不能重复',
      })
    }

    const socialIds = new Set(resume.socials.map((item) => item.id))
    if (socialIds.size !== resume.socials.length) {
      ctx.addIssue({
        code: 'custom',
        path: ['socials'],
        message: '社交链接 ID 不能重复',
      })
    }

    const skillGroupIds = new Set(resume.skills.map((group) => group.id))
    if (skillGroupIds.size !== resume.skills.length) {
      ctx.addIssue({
        code: 'custom',
        path: ['skills'],
        message: '技能分组 ID 不能重复',
      })
    }
  })

export type ResumeContent = z.infer<typeof resumeSchema>
export type Experience = ResumeContent['experience'][number]
export type Education = ResumeContent['education'][number]
export type SkillGroup = ResumeContent['skills'][number]
