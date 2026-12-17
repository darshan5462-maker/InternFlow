import { z } from 'zod';
import {
  INTERNSHIP_CATEGORIES,
  OPPORTUNITY_STATUSES,
  WORK_MODES
} from '../utils/constants.js';

export const internshipSchema = z
  .object({
    title: z.string().min(3, 'Title must be at least 3 characters').max(160),
    companyName: z.string().min(2, 'Company name is required').max(140),
    companyLogoUrl: z.string().max(500).optional().default(''),
    description: z.string().min(20, 'Description must be at least 20 characters'),
    requiredSkills: z
      .union([z.array(z.string().min(1)), z.string()])
      .transform((val) =>
        Array.isArray(val)
          ? val.map((s) => s.trim()).filter(Boolean)
          : val
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean)
      ),
    eligibility: z
      .object({
        minCgpa: z.coerce.number().min(0).max(10).optional().default(0),
        eligibleDepartments: z.array(z.string()).optional().default([]),
        eligibleGraduationYears: z.array(z.coerce.number()).optional().default([]),
        notes: z.string().max(500).optional().default('')
      })
      .optional()
      .default({}),
    category: z.enum(INTERNSHIP_CATEGORIES),
    location: z.string().min(2).max(120),
    workMode: z.enum(WORK_MODES),
    isPaid: z.coerce.boolean().default(true),
    stipend: z
      .object({
        amount: z.coerce.number().min(0).default(0),
        currency: z.string().max(10).default('INR'),
        period: z.enum(['Month', 'Week', 'Lump Sum', 'Unpaid']).default('Month')
      })
      .optional()
      .default({ amount: 0, currency: 'INR', period: 'Month' }),
    duration: z.string().min(2).max(60),
    durationMonths: z.coerce.number().int().min(1).max(24).optional().default(3),
    openings: z.coerce.number().int().min(1).max(500).default(1),
    deadline: z.coerce.date(),
    startDate: z.coerce.date(),
    endDate: z.coerce.date(),
    contactInfo: z
      .object({
        name: z.string().max(100).optional().default(''),
        email: z.string().max(150).optional().default(''),
        phone: z.string().max(30).optional().default('')
      })
      .optional()
      .default({}),
    status: z.enum(OPPORTUNITY_STATUSES).optional().default('Open')
  })
  .refine((data) => data.endDate > data.startDate, {
    message: 'Internship end date must be after start date',
    path: ['endDate']
  });

export const updateInternshipSchema = z.object({
  title: z.string().min(3).max(160).optional(),
  companyName: z.string().min(2).max(140).optional(),
  companyLogoUrl: z.string().max(500).optional(),
  description: z.string().min(20).optional(),
  requiredSkills: z
    .union([z.array(z.string().min(1)), z.string()])
    .transform((val) =>
      Array.isArray(val)
        ? val.map((s) => s.trim()).filter(Boolean)
        : val
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
    )
    .optional(),
  eligibility: z
    .object({
      minCgpa: z.coerce.number().min(0).max(10).optional(),
      eligibleDepartments: z.array(z.string()).optional(),
      eligibleGraduationYears: z.array(z.coerce.number()).optional(),
      notes: z.string().max(500).optional()
    })
    .optional(),
  category: z.enum(INTERNSHIP_CATEGORIES).optional(),
  location: z.string().min(2).max(120).optional(),
  workMode: z.enum(WORK_MODES).optional(),
  isPaid: z.coerce.boolean().optional(),
  stipend: z
    .object({
      amount: z.coerce.number().min(0).optional(),
      currency: z.string().max(10).optional(),
      period: z.enum(['Month', 'Week', 'Lump Sum', 'Unpaid']).optional()
    })
    .optional(),
  duration: z.string().min(2).max(60).optional(),
  durationMonths: z.coerce.number().int().min(1).max(24).optional(),
  openings: z.coerce.number().int().min(1).max(500).optional(),
  deadline: z.coerce.date().optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  contactInfo: z
    .object({
      name: z.string().max(100).optional(),
      email: z.string().max(150).optional(),
      phone: z.string().max(30).optional()
    })
    .optional(),
  status: z.enum(OPPORTUNITY_STATUSES).optional()
});
