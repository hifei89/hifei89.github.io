import { describe, expect, it } from 'vitest'
import resumeContent from '../../content/resume.json'
import { resumeSchema } from '../../src/content/resume.schema'

const validResume = resumeSchema.parse(resumeContent)

describe('resumeSchema', () => {
  it('accepts the checked-in public resume content', () => {
    expect(resumeSchema.safeParse(resumeContent).success).toBe(true)
    expect(validResume.experience[0]?.id).toBe('inspur-hcm-2023')
  })

  it('rejects an unknown schema version', () => {
    const result = resumeSchema.safeParse({ ...resumeContent, schemaVersion: 2 })

    expect(result.success).toBe(false)
  })

  it('rejects duplicate experience IDs', () => {
    const duplicate = { ...resumeContent.experience[0], company: '另一家公司' }
    const result = resumeSchema.safeParse({
      ...resumeContent,
      experience: [...resumeContent.experience, duplicate],
    })

    expect(result.success).toBe(false)
  })

  it('rejects malformed start dates', () => {
    const result = resumeSchema.safeParse({
      ...resumeContent,
      experience: [{ ...resumeContent.experience[0], start: '2023-13' }, ...resumeContent.experience.slice(1)],
    })

    expect(result.success).toBe(false)
  })

  it('rejects a current role that also has an end date', () => {
    const result = resumeSchema.safeParse({
      ...resumeContent,
      experience: [{ ...resumeContent.experience[0], end: '2025-01' }, ...resumeContent.experience.slice(1)],
    })

    expect(result.success).toBe(false)
  })

  it('rejects a non-current role without an end date', () => {
    const result = resumeSchema.safeParse({
      ...resumeContent,
      experience: [{ ...resumeContent.experience[0], current: false, end: null }],
    })

    expect(result.success).toBe(false)
  })

  it('rejects an end date that is not later than the start date', () => {
    const result = resumeSchema.safeParse({
      ...resumeContent,
      experience: [
        { ...resumeContent.experience[1], start: '2023-02', end: '2023-01' },
        ...resumeContent.experience.slice(2),
      ],
    })

    expect(result.success).toBe(false)
  })

  it('rejects unknown public fields such as email or salary', () => {
    const withEmail = {
      ...resumeContent,
      profile: { ...resumeContent.profile, email: 'private@example.com' },
    }
    const withSalary = {
      ...resumeContent,
      experience: [{ ...resumeContent.experience[0], salary: '20K' }, ...resumeContent.experience.slice(1)],
    }

    expect(resumeSchema.safeParse(withEmail).success).toBe(false)
    expect(resumeSchema.safeParse(withSalary).success).toBe(false)
  })

  it('rejects non-http URLs', () => {
    const result = resumeSchema.safeParse({
      ...resumeContent,
      socials: [{ ...resumeContent.socials[0], url: 'javascript:alert(1)' }],
    })

    expect(result.success).toBe(false)
  })

  it('rejects more than one current experience', () => {
    const result = resumeSchema.safeParse({
      ...resumeContent,
      experience: [
        ...resumeContent.experience,
        { ...resumeContent.experience[0], id: 'another-current-role', company: '另一家公司' },
      ],
    })

    expect(result.success).toBe(false)
  })
})
