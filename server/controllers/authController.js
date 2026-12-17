import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import StudentProfile from '../models/StudentProfile.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { logActivity } from '../services/activityLogService.js';

const signToken = (user) => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not configured');
  }
  return jwt.sign({ id: user._id, role: user.role }, secret, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  });
};

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, university, degree, department, graduationYear } = req.body;

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const salt = await bcrypt.genSalt(12);
  const passwordHash = await bcrypt.hash(password, salt);

  const user = await User.create({
    name,
    email: email.toLowerCase(),
    passwordHash,
    role: 'student',
    lastLoginAt: new Date()
  });

  const profile = await StudentProfile.create({
    user: user._id,
    university: university || '',
    degree: degree || '',
    department: department || '',
    graduationYear: graduationYear || undefined
  });

  const token = signToken(user);

  await logActivity({
    actor: user._id,
    action: 'USER_REGISTERED',
    entityType: 'User',
    entityId: user._id,
    summary: `Student ${user.name} (${user.email}) registered`,
    ipAddress: req.ip
  });

  return sendSuccess(res, 201, 'Registration successful', {
    token,
    user: user.toJSON(),
    profile
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been deactivated. Please contact the administrator.');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password');
  }

  user.lastLoginAt = new Date();
  await user.save();

  let profile = null;
  if (user.role === 'student') {
    profile = await StudentProfile.findOne({ user: user._id });
  }

  const token = signToken(user);

  await logActivity({
    actor: user._id,
    action: 'USER_LOGIN',
    entityType: 'User',
    entityId: user._id,
    summary: `${user.role === 'admin' ? 'Admin' : 'Student'} ${user.name} logged in`,
    ipAddress: req.ip
  });

  return sendSuccess(res, 200, 'Login successful', {
    token,
    user: user.toJSON(),
    profile
  });
});

export const getMe = asyncHandler(async (req, res) => {
  let profile = null;
  if (req.user.role === 'student') {
    profile = await StudentProfile.findOne({ user: req.user._id });
  }
  return sendSuccess(res, 200, 'Current user fetched', {
    user: req.user.toJSON(),
    profile
  });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() });

  // Return uniform message to avoid user enumeration
  if (!user) {
    return sendSuccess(
      res,
      200,
      'If an account exists with this email, a password reset link has been generated.'
    );
  }

  const rawToken = crypto.randomBytes(24).toString('hex');
  const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

  user.passwordResetToken = hashedToken;
  user.passwordResetExpires = new Date(Date.now() + 30 * 60 * 1000);
  await user.save({ validateBeforeSave: false });

  await logActivity({
    actor: user._id,
    action: 'PASSWORD_RESET_REQUESTED',
    entityType: 'User',
    entityId: user._id,
    summary: `Password reset requested for ${user.email}`,
    ipAddress: req.ip
  });

  const payload =
    process.env.NODE_ENV !== 'production'
      ? { resetToken: rawToken, expiresInMinutes: 30 }
      : null;

  return sendSuccess(
    res,
    200,
    'If an account exists with this email, a password reset token has been generated.',
    payload
  );
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

  const user = await User.findOne({
    passwordResetToken: hashedToken,
    passwordResetExpires: { $gt: new Date() }
  }).select('+passwordResetToken +passwordResetExpires');

  if (!user) {
    throw new ApiError(400, 'Invalid or expired password reset token');
  }

  const salt = await bcrypt.genSalt(12);
  user.passwordHash = await bcrypt.hash(password, salt);
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  await user.save();

  await logActivity({
    actor: user._id,
    action: 'PASSWORD_RESET_COMPLETED',
    entityType: 'User',
    entityId: user._id,
    summary: `Password reset completed for ${user.email}`,
    ipAddress: req.ip
  });

  return sendSuccess(res, 200, 'Password has been reset successfully. You can now log in.');
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+passwordHash');

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new ApiError(400, 'Current password is incorrect');
  }

  const salt = await bcrypt.genSalt(12);
  user.passwordHash = await bcrypt.hash(newPassword, salt);
  await user.save();

  await logActivity({
    actor: user._id,
    action: 'PASSWORD_CHANGED',
    entityType: 'User',
    entityId: user._id,
    summary: `${user.name} updated their password`,
    ipAddress: req.ip
  });

  return sendSuccess(res, 200, 'Password updated successfully');
});
