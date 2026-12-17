import CompletionRecord from '../models/CompletionRecord.js';
import InternshipProgress from '../models/InternshipProgress.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { uploadFileAsset } from '../services/storageService.js';
import { createNotification } from '../services/notificationService.js';
import { logActivity } from '../services/activityLogService.js';

export const submitCompletion = asyncHandler(async (req, res) => {
  const {
    progressId,
    startDate,
    endDate,
    companySupervisor,
    supervisorEmail,
    completionDescription,
    skillsLearned,
    studentFeedback
  } = req.body;

  const progress = await InternshipProgress.findById(progressId).populate(
    'internship',
    'title companyName endDate'
  );
  if (!progress) {
    throw new ApiError(404, 'Internship progress record not found');
  }

  if (String(progress.student) !== String(req.user._id)) {
    throw new ApiError(403, 'You can only submit completion records for your own internships');
  }

  if (['Cancelled', 'Verified'].includes(progress.lifecycleStatus)) {
    throw new ApiError(
      400,
      `Completion cannot be submitted when internship status is "${progress.lifecycleStatus}"`
    );
  }

  const existing = await CompletionRecord.findOne({ progress: progress._id });
  if (existing && existing.verificationStatus !== 'Rejected') {
    throw new ApiError(
      409,
      'A completion record has already been submitted for this internship'
    );
  }

  const now = new Date();
  const expectedEnd = new Date(progress.expectedEndDate || progress.internship?.endDate);
  if (now < expectedEnd && !progress.earlyCompletionApproved) {
    throw new ApiError(
      400,
      `Completion cannot be submitted before the internship end date (${expectedEnd.toISOString().slice(0, 10)}) unless early completion is approved by an administrator`
    );
  }

  if (new Date(endDate) < new Date(startDate)) {
    throw new ApiError(400, 'Completion end date cannot be earlier than start date');
  }

  let certificateAsset = existing?.certificate || {};
  if (req.file) {
    certificateAsset = await uploadFileAsset(req.file, 'certificates');
  } else if (!certificateAsset?.url && !certificateAsset?.localPath) {
    throw new ApiError(400, 'Please upload your internship completion certificate (PDF or image)');
  }

  let record;
  if (existing && existing.verificationStatus === 'Rejected') {
    existing.startDate = startDate;
    existing.endDate = endDate;
    existing.companySupervisor = companySupervisor;
    existing.supervisorEmail = supervisorEmail || '';
    existing.completionDescription = completionDescription;
    existing.skillsLearned = skillsLearned;
    existing.certificate = certificateAsset;
    existing.studentFeedback = studentFeedback || '';
    existing.verificationStatus = 'Pending';
    existing.adminRemarks = '';
    existing.verifiedBy = undefined;
    existing.verifiedAt = undefined;
    record = await existing.save();
  } else {
    record = await CompletionRecord.create({
      progress: progress._id,
      application: progress.application,
      student: req.user._id,
      internship: progress.internship._id,
      startDate,
      endDate,
      companySupervisor,
      supervisorEmail: supervisorEmail || '',
      completionDescription,
      skillsLearned,
      certificate: certificateAsset,
      studentFeedback: studentFeedback || '',
      verificationStatus: 'Pending'
    });
  }

  progress.lifecycleStatus = 'Completion Pending Verification';
  progress.actualEndDate = endDate;
  await progress.save();

  await createNotification({
    recipient: req.user._id,
    title: 'Completion Record Submitted',
    message: `Your completion record and certificate for ${progress.internship?.title} have been submitted for admin verification.`,
    type: 'completion',
    relatedEntity: { model: 'CompletionRecord', id: record._id }
  });

  await logActivity({
    actor: req.user._id,
    action: 'COMPLETION_SUBMITTED',
    entityType: 'CompletionRecord',
    entityId: record._id,
    summary: `${req.user.name} submitted completion certificate for ${progress.internship?.title}`,
    ipAddress: req.ip
  });

  return sendSuccess(res, 201, 'Completion record submitted for verification', record);
});

export const listCompletions = asyncHandler(async (req, res) => {
  const { verificationStatus, q, page = 1, limit = 15 } = req.query;
  const filter = {};
  if (req.user.role === 'student') {
    filter.student = req.user._id;
  }
  if (verificationStatus) {
    filter.verificationStatus = verificationStatus;
  }

  const records = await CompletionRecord.find(filter)
    .populate('student', 'name email avatar')
    .populate('internship', 'title companyName duration category location')
    .populate('verifiedBy', 'name email')
    .sort({ createdAt: -1 });

  let filtered = records;
  if (q) {
    const qLower = q.toLowerCase();
    filtered = records.filter(
      (r) =>
        r.student?.name?.toLowerCase().includes(qLower) ||
        r.internship?.title?.toLowerCase().includes(qLower) ||
        r.internship?.companyName?.toLowerCase().includes(qLower) ||
        r.companySupervisor?.toLowerCase().includes(qLower)
    );
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 15));
  const skip = (pageNum - 1) * limitNum;

  return sendSuccess(
    res,
    200,
    'Completion records fetched',
    filtered.slice(skip, skip + limitNum),
    {
      total: filtered.length,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(filtered.length / limitNum)
    }
  );
});

export const getCompletionById = asyncHandler(async (req, res) => {
  const record = await CompletionRecord.findById(req.params.id)
    .populate('student', 'name email avatar')
    .populate('internship')
    .populate('progress')
    .populate('verifiedBy', 'name email');

  if (!record) {
    throw new ApiError(404, 'Completion record not found');
  }

  if (req.user.role !== 'admin' && String(record.student._id) !== String(req.user._id)) {
    throw new ApiError(403, 'You are not authorized to view this completion record');
  }

  return sendSuccess(res, 200, 'Completion record fetched', record);
});

export const verifyCompletion = asyncHandler(async (req, res) => {
  const { verificationStatus, adminRemarks } = req.body;
  const record = await CompletionRecord.findById(req.params.id).populate(
    'internship',
    'title companyName'
  );

  if (!record) {
    throw new ApiError(404, 'Completion record not found');
  }

  record.verificationStatus = verificationStatus;
  record.adminRemarks = adminRemarks || '';
  record.verifiedBy = req.user._id;
  record.verifiedAt = new Date();
  await record.save();

  const progress = await InternshipProgress.findById(record.progress);
  if (progress) {
    progress.lifecycleStatus =
      verificationStatus === 'Approved' ? 'Verified' : 'Completed';
    if (verificationStatus === 'Approved') {
      progress.actualEndDate = record.endDate;
    }
    await progress.save();
  }

  await createNotification({
    recipient: record.student,
    title:
      verificationStatus === 'Approved'
        ? 'Completion Certificate Approved'
        : 'Completion Verification Returned',
    message:
      verificationStatus === 'Approved'
        ? `Your completion certificate for ${record.internship?.title} at ${record.internship?.companyName} has been verified and approved!`
        : `Your completion submission for ${record.internship?.title} requires revision. Remarks: ${
            adminRemarks || 'Please check details and resubmit.'
          }`,
    type: 'completion',
    relatedEntity: { model: 'CompletionRecord', id: record._id },
    sentBy: req.user._id
  });

  await logActivity({
    actor: req.user._id,
    action:
      verificationStatus === 'Approved' ? 'COMPLETION_APPROVED' : 'COMPLETION_REJECTED',
    entityType: 'CompletionRecord',
    entityId: record._id,
    summary: `${verificationStatus} completion record for ${record.internship?.title}`,
    ipAddress: req.ip
  });

  return sendSuccess(
    res,
    200,
    `Completion record ${verificationStatus.toLowerCase()}`,
    record
  );
});
