import { z } from 'zod';
import {
  APPLICATION_STATUSES,
  INTERNSHIP_LIFECYCLE_STATUSES,
  INTERVIEW_MODES,
  INTERVIEW_RESULTS,
  INTERVIEW_STATUSES
} from '../utils/constants.js';

export const createApplicationSchema = z.object({
  internshipId: z.string().min(1, 'Internship ID is required'),
  coverLetter: z.string().max(3000).optional().default('')
});

export const updateApplicationStatusSchema = z.object({
  status: z.enum(APPLICATION_STATUSES),
  note: z.string().max(500).optional().default(''),
  adminNotes: z.string().max(2000).optional()
});

export const scheduleInterviewSchema = z.object({
  applicationId: z.string().min(1, 'Application ID is required'),
  round: z.string().min(2, 'Interview round is required').max(100),
  scheduledDate: z.string().min(1, 'Scheduled date is required'),
  scheduledTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/, 'Scheduled time must be in HH:MM (24-hour) format'),
  durationMinutes: z.coerce.number().int().min(15).max(240).default(45),
  mode: z.enum(INTERVIEW_MODES),
  meetingLinkOrLocation: z.string().min(2, 'Meeting link or location is required').max(500),
  interviewerName: z.string().min(2, 'Interviewer name is required').max(120),
  interviewerEmail: z.string().email().optional().or(z.literal(''))
});

export const updateInterviewSchema = z.object({
  round: z.string().min(2).max(100).optional(),
  scheduledDate: z.string().optional(),
  scheduledTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/, 'Scheduled time must be in HH:MM (24-hour) format')
    .optional(),
  durationMinutes: z.coerce.number().int().min(15).max(240).optional(),
  mode: z.enum(INTERVIEW_MODES).optional(),
  meetingLinkOrLocation: z.string().min(2).max(500).optional(),
  interviewerName: z.string().min(2).max(120).optional(),
  interviewerEmail: z.string().email().optional().or(z.literal('')),
  status: z.enum(INTERVIEW_STATUSES).optional(),
  adminFeedback: z.string().max(2000).optional(),
  result: z.enum(INTERVIEW_RESULTS).optional()
});

export const studentInterviewNotesSchema = z.object({
  studentNotes: z.string().max(2000)
});

export const createOfferSchema = z.object({
  applicationId: z.string().min(1, 'Application ID is required'),
  stipendAmount: z.coerce.number().min(0).default(0),
  stipendCurrency: z.string().max(10).default('INR'),
  stipendPeriod: z.enum(['Month', 'Week', 'Lump Sum', 'Unpaid']).default('Month'),
  duration: z.string().min(2, 'Duration is required').max(60),
  joiningDate: z.coerce.date(),
  expirationDate: z.coerce.date(),
  terms: z.string().max(2000).optional().default('')
});

export const respondOfferSchema = z.object({
  decision: z.enum(['Accepted', 'Rejected']),
  responseNote: z.string().max(1000).optional().default('')
});

export const updateProgressSchema = z.object({
  lifecycleStatus: z.enum(INTERNSHIP_LIFECYCLE_STATUSES).optional(),
  actualEndDate: z.coerce.date().optional().nullable(),
  earlyCompletionApproved: z.boolean().optional(),
  supervisorName: z.string().max(120).optional(),
  supervisorEmail: z.string().email().optional().or(z.literal('')),
  milestone: z
    .object({
      title: z.string().min(2).max(140),
      description: z.string().max(500).optional().default(''),
      targetDate: z.coerce.date().optional().nullable()
    })
    .optional(),
  progressLog: z
    .object({
      summary: z.string().min(3).max(1000),
      hoursLogged: z.coerce.number().min(0).max(168).default(0)
    })
    .optional()
});

export const submitCompletionSchema = z.object({
  progressId: z.string().min(1, 'Internship progress ID is required'),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  companySupervisor: z.string().min(2, 'Company supervisor name is required').max(120),
  supervisorEmail: z.string().email().optional().or(z.literal('')),
  completionDescription: z.string().min(20, 'Please describe your internship work (min 20 chars)').max(3000),
  skillsLearned: z
    .union([z.array(z.string().min(1)), z.string()])
    .transform((val) =>
      Array.isArray(val)
        ? val.map((s) => s.trim()).filter(Boolean)
        : val
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
    ),
  studentFeedback: z.string().max(2000).optional().default('')
});

export const verifyCompletionSchema = z.object({
  verificationStatus: z.enum(['Approved', 'Rejected']),
  adminRemarks: z.string().max(1000).optional().default('')
});

export const sendNotificationSchema = z.object({
  recipientIds: z.array(z.string()).optional().default([]),
  sendToAllStudents: z.boolean().optional().default(false),
  title: z.string().min(2).max(160),
  message: z.string().min(5).max(1000),
  type: z
    .enum([
      'application',
      'interview',
      'offer',
      'completion',
      'internship',
      'system',
      'announcement'
    ])
    .optional()
    .default('announcement')
});
