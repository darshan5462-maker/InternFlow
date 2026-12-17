import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().email('Valid email address is required'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128)
    .regex(/[A-Z]/, 'Password must include at least one uppercase letter')
    .regex(/[a-z]/, 'Password must include at least one lowercase letter')
    .regex(/[0-9]/, 'Password must include at least one number'),
  university: z.string().max(150).optional().default(''),
  degree: z.string().max(100).optional().default(''),
  department: z.string().max(100).optional().default(''),
  graduationYear: z.coerce.number().int().min(2020).max(2035).optional()
});

export const loginSchema = z.object({
  email: z.string().email('Valid email is required'),
  password: z.string().min(1, 'Password is required')
});

export const forgotPasswordSchema = z.object({
  email: z.string().email('Valid email is required')
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10, 'Valid reset token is required'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128)
    .regex(/[A-Z]/, 'Password must include at least one uppercase letter')
    .regex(/[0-9]/, 'Password must include at least one number')
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z
    .string()
    .min(8, 'New password must be at least 8 characters')
    .max(128)
    .regex(/[A-Z]/, 'Password must include at least one uppercase letter')
    .regex(/[0-9]/, 'Password must include at least one number')
});

export const updateAccountSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  notificationPreferences: z
    .object({
      applicationAlerts: z.boolean().optional(),
      interviewReminders: z.boolean().optional(),
      offerAlerts: z.boolean().optional(),
      completionUpdates: z.boolean().optional(),
      announcements: z.boolean().optional()
    })
    .optional()
});
