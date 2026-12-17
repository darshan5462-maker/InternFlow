import InternshipProgress from '../models/InternshipProgress.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { VALID_LIFECYCLE_TRANSITIONS } from '../utils/constants.js';
import { createNotification } from '../services/notificationService.js';
import { logActivity } from '../services/activityLogService.js';

export const listProgress = asyncHandler(async (req, res) => {
  const { lifecycleStatus, q, page = 1, limit = 20 } = req.query;
  const filter = {};
  if (req.user.role === 'student') {
    filter.student = req.user._id;
  }
  if (lifecycleStatus) {
    filter.lifecycleStatus = lifecycleStatus;
  }

  const items = await InternshipProgress.find(filter)
    .populate('student', 'name email avatar')
    .populate('internship', 'title companyName location workMode duration startDate endDate')
    .populate('offer', 'joiningDate offeredStipend duration')
    .sort({ updatedAt: -1 });

  let filtered = items;
  if (q) {
    const qLower = q.toLowerCase();
    filtered = items.filter(
      (p) =>
        p.student?.name?.toLowerCase().includes(qLower) ||
        p.internship?.title?.toLowerCase().includes(qLower) ||
        p.internship?.companyName?.toLowerCase().includes(qLower)
    );
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  return sendSuccess(
    res,
    200,
    'Internship progress records fetched',
    filtered.slice(skip, skip + limitNum),
    {
      total: filtered.length,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(filtered.length / limitNum)
    }
  );
});

export const getProgressById = asyncHandler(async (req, res) => {
  const progress = await InternshipProgress.findById(req.params.id)
    .populate('student', 'name email avatar')
    .populate('internship')
    .populate('offer');

  if (!progress) {
    throw new ApiError(404, 'Internship progress record not found');
  }

  if (req.user.role !== 'admin' && String(progress.student._id) !== String(req.user._id)) {
    throw new ApiError(403, 'You are not authorized to view this progress record');
  }

  return sendSuccess(res, 200, 'Internship progress fetched', progress);
});

export const updateProgress = asyncHandler(async (req, res) => {
  const progress = await InternshipProgress.findById(req.params.id).populate(
    'internship',
    'title companyName'
  );
  if (!progress) {
    throw new ApiError(404, 'Internship progress record not found');
  }

  const isOwner = String(progress.student) === String(req.user._id);
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) {
    throw new ApiError(403, 'Not authorized to update this internship progress');
  }

  const {
    lifecycleStatus,
    actualEndDate,
    earlyCompletionApproved,
    supervisorName,
    supervisorEmail,
    milestone,
    progressLog
  } = req.body;

  if (lifecycleStatus !== undefined && lifecycleStatus !== progress.lifecycleStatus) {
    if (!isAdmin) {
      throw new ApiError(403, 'Only administrators can change the internship lifecycle status directly');
    }
    const allowed = VALID_LIFECYCLE_TRANSITIONS[progress.lifecycleStatus] || [];
    if (!allowed.includes(lifecycleStatus)) {
      throw new ApiError(
        400,
        `Invalid lifecycle transition from "${progress.lifecycleStatus}" to "${lifecycleStatus}"`
      );
    }
    progress.lifecycleStatus = lifecycleStatus;

    await createNotification({
      recipient: progress.student,
      title: `Internship Status: ${lifecycleStatus}`,
      message: `Your internship for ${progress.internship?.title} at ${progress.internship?.companyName} is now marked as "${lifecycleStatus}".`,
      type: 'internship',
      relatedEntity: { model: 'InternshipProgress', id: progress._id },
      sentBy: req.user._id
    });
  }

  if (earlyCompletionApproved !== undefined) {
    if (!isAdmin) {
      throw new ApiError(403, 'Only administrators can approve early completion');
    }
    progress.earlyCompletionApproved = earlyCompletionApproved;
  }

  if (actualEndDate !== undefined) progress.actualEndDate = actualEndDate;
  if (supervisorName !== undefined) progress.supervisorName = supervisorName;
  if (supervisorEmail !== undefined) progress.supervisorEmail = supervisorEmail;

  if (milestone) {
    progress.milestones.push({
      title: milestone.title,
      description: milestone.description || '',
      targetDate: milestone.targetDate || undefined,
      completed: false
    });
  }

  if (progressLog) {
    progress.progressLogs.push({
      date: new Date(),
      summary: progressLog.summary,
      hoursLogged: progressLog.hoursLogged || 0
    });
  }

  await progress.save();

  await logActivity({
    actor: req.user._id,
    action: 'PROGRESS_UPDATED',
    entityType: 'InternshipProgress',
    entityId: progress._id,
    summary: `Updated internship progress for ${progress.internship?.title}`,
    ipAddress: req.ip
  });

  return sendSuccess(res, 200, 'Internship progress updated', progress);
});

export const toggleMilestone = asyncHandler(async (req, res) => {
  const { id, milestoneId } = req.params;
  const progress = await InternshipProgress.findById(id);
  if (!progress) {
    throw new ApiError(404, 'Internship progress record not found');
  }

  if (req.user.role !== 'admin' && String(progress.student) !== String(req.user._id)) {
    throw new ApiError(403, 'Not authorized to update milestones');
  }

  const milestone = progress.milestones.id(milestoneId);
  if (!milestone) {
    throw new ApiError(404, 'Milestone not found');
  }

  milestone.completed = !milestone.completed;
  milestone.completedAt = milestone.completed ? new Date() : undefined;
  if (req.body?.studentUpdate !== undefined) {
    milestone.studentUpdate = req.body.studentUpdate;
  }

  await progress.save();
  return sendSuccess(res, 200, 'Milestone updated', progress);
});
