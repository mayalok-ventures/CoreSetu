import { z } from 'zod'

export const ExperienceSchema = z.object({
  role_title: z.string().min(2).max(200),
  company_name: z.string().min(2).max(200),
  is_current: z.boolean(),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  end_date: z.string().optional().nullable(),
  description: z.string().max(2000).optional(),
})

export const EducationSchema = z.object({
  degree: z.string().min(2).max(200),
  institution_name: z.string().min(2).max(200),
  start_year: z.number().min(1980).max(new Date().getFullYear()),
  end_year: z.number().optional().nullable(),
  cgpa_or_percentage: z.string().max(20).optional(),
})

export const SkillAddSchema = z.object({
  skill_id: z.number().positive(),
})

export const PortfolioItemSchema = z.object({
  item_type: z.enum(['post', 'project', 'github', 'case_study', 'certificate']),
  title: z.string().min(2).max(200),
  description: z.string().max(500).optional(),
  external_url: z.string().url().optional().or(z.literal('')),
  skill_ids: z.array(z.number()).max(10),
})

export type ExperienceFormData = z.infer<typeof ExperienceSchema>
export type EducationFormData = z.infer<typeof EducationSchema>
export type SkillAddFormData = z.infer<typeof SkillAddSchema>
export type PortfolioItemFormData = z.infer<typeof PortfolioItemSchema>
