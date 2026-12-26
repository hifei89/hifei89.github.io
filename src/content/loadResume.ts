import resumeJson from '../../content/resume.json'
import { resumeSchema } from './resume.schema'

export const resume = resumeSchema.parse(resumeJson)
