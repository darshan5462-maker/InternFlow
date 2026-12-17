import Application from '../models/Application.js';
import Internship from '../models/Internship.js';
import StudentProfile from '../models/StudentProfile.js';
import Interview from '../models/Interview.js';
import Offer from '../models/Offer.js';
import InternshipProgress from '../models/InternshipProgress.js';
import CompletionRecord from '../models/CompletionRecord.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import {
  VALID_APPLICATION_TRANSITIONS,
  WITHDRAWABLE_STATUSES
} from '../utils/constants.js';
import { closeExpiredInternships } from '../services/internshipLifecycleService.js';
import { createNotification } from '../services/notificationService.js';
import { logActivity } from '../services/activityLogService.js';
import { checkStudentEligibility } from './internshipController.js';

export const applyToInternship = asyncHandler(async (req, res) => {
  await closeExpiredInternships();

  const { internshipId, coverLetter } = req.body;
  const internship = await Internship.findById(internshipId);
  if (!internship) {
    throw new ApiError(404, 'Internship opportunity not found');
  }

  if (internship.status !== 'Open') {
    throw new ApiError(400, `Cannot apply: this opportunity is currently ${internship.status}`);
  }

  if (new Date(internship.deadline) < new Date()) {
    internship.status = 'Closed';
    await internship.save();
    throw new ApiError(400, 'Application deadline for this internship has already passed');
  }

  const existingApp = await Application.findOne({
    student: req.user._id,
    internship: internship._id
  });
  if (existingApp) {
    throw new ApiError(409, 'You have already applied for this internship opportunity');
  }

  const profile = await StudentProfile.findOne({ user: req.user._id });
  if (!profile || (!profile.resume?.url && !profile.resume?.localPath)) {
    throw new ApiError(
      400,
      'Please upload your PDF resume in My Profile before submitting an application'
    );
  }

  const eligibilityCheck = checkStudentEligibility(internship, profile);
  if (!eligibilityCheck.eligible) {
    throw new ApiError(
      400,
      `Eligibility criteria not met: ${eligibilityCheck.reasons.join('; ')}`
    );
  }

  const application = await Application.create({
    student: req.user._id,
    internship: internship._id,
    resumeSnapshot: {
      url: profile.resume.url,
      publicId: profile.resume.publicId,
      localPath: profile.resume.localPath,
      originalName: profile.resume.originalName,
      mimeType: profile.resume.mimeType,
      size: profile.resume.size
    },
    coverLetter,
    status: 'Applied',
    statusHistory: [
      {
        status: 'Applied',
        changedBy: req.user._id,
        note: 'Application submitted by student',
        changedAt: new Date()
      }
    ]
  });

  await createNotification({
    recipient: req.user._id,
    title: 'Application Submitted',
    message: `Your application for ${internship.title} at ${internship.companyName} has been submitted.`,
    type: 'application',
    relatedEntity: { model: 'Application', id: application._id }
  });

  await logActivity({
    actor: req.user._id,
    action: 'APPLICATION_SUBMITTED',
    entityType: 'Application',
    entityId: application._id,
    summary: `${req.user.name} applied for ${internship.title} at ${internship.companyName}`,
    ipAddress: req.ip
  });

  const populated = await Application.findById(application._id)
    .populate('internship', 'title companyName location workMode stipend deadline status')
    .populate('student', 'name email');

  return sendSuccess(res, 201, 'Application submitted successfully', populated);
});

export const listApplications = asyncHandler(async (req, res) => {
  const { status, internshipId, studentId, q, sortBy = 'newest', page = 1, limit = 15 } = req.query;

  const filter = {};
  if (req.user.role === 'student') {
    filter.student = req.user._id;
  } else if (studentId) {
    filter.student = studentId;
  }

  if (status) filter.status = status;
  if (internshipId) filter.internship = internshipId;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 15));
  const skip = (pageNum - 1) * limitNum;

  const sortOption = sortBy === 'oldest' ? { submittedAt: 1 } : { submittedAt: -1 };

  let query = Application.find(filter)
    .populate('student', 'name email avatar')
    .populate(
      'internship',
      'title companyName companyLogo companyLogoUrl location workMode stipend duration deadline status'
    )
    .sort(sortOption);

  if (q) {
    const allMatching = await query.exec();
    const qLower = q.toLowerCase();
    const filtered = allMatching.filter(
      (app) =>
        app.student?.name?.toLowerCase().includes(qLower) ||
        app.student?.email?.toLowerCase().includes(qLower) ||
        app.internship?.title?.toLowerCase().includes(qLower) ||
        app.internship?.companyName?.toLowerCase().includes(qLower)
    );
    const total = filtered.length;
    const paged = filtered.slice(skip, skip + limitNum);
    return sendSuccess(res, 200, 'Applications fetched', paged, {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum)
    });
  }

  const [applications, total] = await Promise.all([
    query.skip(skip).limit(limitNum),
    Application.countDocuments(filter)
  ]);

  return sendSuccess(res, 200, 'Applications fetched', applications, {
    total,
    page: pageNum,
    limit: limitNum,
    totalPages: Math.ceil(total / limitNum)
  });
});

export const getApplicationById = asyncHandler(async (req, res) => {
  const application = await Application.findById(req.params.id)
    .populate('student', 'name email avatar')
    .populate('internship')
    .populate('statusHistory.changedBy', 'name role');

  if (!application) {
    throw new ApiError(404, 'Application not found');
  }

  if (
    req.user.role !== 'admin' &&
    String(application.student._id) !== String(req.user._id)
  ) {
    throw new ApiError(403, 'You are not authorized to view this application');
  }

  const [studentProfile, interviews, offer, progress, completion] = await Promise.all([
    StudentProfile.findOne({ user: application.student._id }),
    Interview.find({ application: application._id }).sort({ startDateTime: 1 }),
    Offer.findOne({ application: application._id }),
    InternshipProgress.findOne({ application: application._id }),
    CompletionRecord.findOne({ application: application._id })
  ]);

  return sendSuccess(res, 200, 'Application details fetched', {
    application,
    studentProfile,
    interviews,
    offer,
    progress,
    completion
  });
});

export const updateApplicationStatus = asyncHandler(async (req, res) => {
  const { status, note, adminNotes } = req.body;
  const application = await Application.findById(req.params.id).populate(
    'internship',
    'title companyName'
  );

  if (!application) {
    throw new ApiError(404, 'Application not found');
  }

  if (status === 'Withdrawn') {
    throw new ApiError(400, 'Only the applicant student can withdraw an application');
  }

  const allowedNext = VALID_APPLICATION_TRANSITIONS[application.status] || [];
  if (application.status !== status && !allowedNext.includes(status)) {
    throw new ApiError(
      400,
      `Invalid status transition from "${application.status}" to "${status}". Allowed next statuses: ${
        allowedNext.length ? allowedNext.join(', ') : 'None (terminal state)'
      }`
    );
  }

  if (application.status !== status) {
    application.status = status;
    application.statusHistory.push({
      status,
      changedBy: req.user._id,
      note: note || `Status updated to ${status}`,
      changedAt: new Date()
    });
  }

  if (adminNotes !== undefined) {
    application.adminNotes = adminNotes;
  }

  await application.save();

  await createNotification({
    recipient: application.student,
    title: `Application ${status}`,
    message: `Your application for ${application.internship?.title} at ${application.internship?.companyName} is now "${status}".${
      note ? ` Note: ${note}` : ''
    }`,
    type: 'application',
    relatedEntity: { model: 'Application', id: application._id },
    sentBy: req.user._id
  });

  await logActivity({
    actor: req.user._id,
    action: 'APPLICATION_STATUS_UPDATED',
    entityType: 'Application',
    entityId: application._id,
    summary: `Updated application status to ${status} for ${application.internship?.title}`,
    ipAddress: req.ip
  });

  return sendSuccess(res, 200, `Application status updated to ${status}`, application);
});

export const withdrawApplication = asyncHandler(async (req, res) => {
  const application = await Application.findById(req.params.id).populate(
    'internship',
    'title companyName'
  );
  if (!application) {
    throw new ApiError(404, 'Application not found');
  }

  if (String(application.student) !== String(req.user._id)) {
    throw new ApiError(403, 'You can only withdraw your own applications');
  }

  if (!WITHDRAWABLE_STATUSES.includes(application.status)) {
    throw new ApiError(
      400,
      `Applications in "${application.status}" status cannot be withdrawn`
    );
  }

  application.status = 'Withdrawn';
  application.statusHistory.push({
    status: 'Withdrawn',
    changedBy: req.user._id,
    note: req.body?.note || 'Withdrawn by student',
    changedAt: new Date()
  });
  await application.save();

  await Interview.updateMany(
    {
      application: application._id,
      status: { $in: ['Scheduled', 'Rescheduled'] }
    },
    {
      $set: {
        status: 'Cancelled',
        adminFeedback: 'Automatically cancelled because student withdrew application'
      }
    }
  );

  await logActivity({
    actor: req.user._id,
    action: 'APPLICATION_WITHDRAWN',
    entityType: 'Application',
    entityId: application._id,
    summary: `${req.user.name} withdrew application for ${application.internship?.title}`,
    ipAddress: req.ip
  });

  return sendSuccess(res, 200, 'Application withdrawn successfully', application);
});
