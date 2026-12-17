import { z } from 'zod';

const educationItemSchema = z.object({
  institution: z.string().min(2).max(150),
  degree: z.string().min(2).max(100),
  fieldOfStudy: z.string().min(2).max(100),
  startYear: z.coerce.number().int().min(1990).max(2040),
  endYear: z.coerce.number().int().min(1990).max(2045).optional().nullable(),
  grade: z.string().max(40).optional().default(''),
  isCurrent: z.boolean().optional().default(false)
});

const skillItemSchema = z.object({
  name: z.string().min(1).max(60),
  level: z.enum(['Beginner', 'Intermediate', 'Advanced']).optional().default('Intermediate')
});

export const updateStudentProfileSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  phone: z.string().max(30).optional(),
  location: z.string().max(120).optional(),
  bio: z.string().max(1000).optional(),
  university: z.string().max(150).optional(),
  degree: z.string().max(100).optional(),
  department: z.string().max(100).optional(),
  enrollmentNumber: z.string().max(60).optional(),
  graduationYear: z.coerce.number().int().min(2020).max(2035).optional().nullable(),
  cgpa: z.coerce.number().min(0).max(10).optional(),
  education: z.array(educationItemSchema).optional(),
  skills: z.array(skillItemSchema).optional(),
  links: z
    .object({
      github: z.string().max(300).optional(),
      linkedin: z.string().max(300).optional(),
      portfolio: z.string().max(300).optional()
    })
    .optional()
});
