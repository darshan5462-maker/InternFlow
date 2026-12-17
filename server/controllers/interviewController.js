import Interview from '../models/Interview.js';
import Application from '../models/Application.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { VALID_APPLICATION_TRANSITIONS } from '../utils/constants.js';
import { createNotification } from '../services/notificationService.js';
import { logActivity } from '../services/activityLogService.js';

const buildInterviewWindow = (scheduledDateStr, scheduledTimeStr, durationMinutes = 45) => {
  const datePart = String(scheduledDateStr).slice(0, 10);
  const startDateTime = new Date(`${datePart}T${scheduledTimeStr}:00`);
  if (Number.isNaN(startDateTime.getTime())) {
    throw new ApiError(400, 'Invalid interview date or time format');
  }
  const endDateTime = new Date(startDateTime.getTime() + durationMinutes * 60 * 1000);
  return {
    scheduledDate: new Date(`${datePart}T00:00:00.000Z`),
    startDateTime,
    endDateTime
  };
};

const checkConflicts = async ({
  studentId,
  interviewerName,
  startDateTime,
  endDateTime,
  excludeInterviewId = null
}) => {
  const baseFilter = {
    status: { $in: ['Scheduled', 'Rescheduled'] },
    startDateTime: { $lt: endDateTime },
    endDateTime: { $gt: startDateTime }
  };

  if (excludeInterviewId) {
    baseFilter._id = { $ne: excludeInterviewId };
  }

  const studentConflict = await Interview.findOne({
    ...baseFilter,
    student: studentId
  }).populate('internship', 'title companyName');

  if (studentConflict) {
    throw new ApiError(
      409,
      `Student already has an overlapping interview (${studentConflict.round} for ${
        studentConflict.internship?.title || 'another role'
      }) during this time slot`
    );
  }

  const escapedInterviewer = interviewerName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const interviewerConflict = await Interview.findOne({
    ...baseFilter,
    interviewerName: { $regex: `^${escapedInterviewer}$`, $options: 'i' }
  });

  if (interviewerConflict) {
    throw new ApiError(
      409,
      `Interviewer "${interviewerName}" already has another scheduled interview during this time slot`
    );
  }
};

export const scheduleInterview = asyncHandler(async (req, res) => {
  const {
    applicationId,
    round,
    scheduledDate,
    scheduledTime,
    durationMinutes,
    mode,
    meetingLinkOrLocation,
    interviewerName,
    interviewerEmail
  } = req.body;

  const application = await Application.findById(applicationId).populate(
    'internship',
    'title companyName'
  );
  if (!application) {
    throw new ApiError(404, 'Application not found');
  }

  if (['Rejected', 'Withdrawn', 'Offer Accepted', 'Offer Rejected'].includes(application.status)) {
    throw new ApiError(
      400,
      `Cannot schedule an interview for an application in "${application.status}" status`
    );
  }

  const window = buildInterviewWindow(scheduledDate, scheduledTime, durationMinutes);
  if (window.startDateTime <= new Date()) {
    throw new ApiError(400, 'Cannot schedule an interview in the past');
  }

  await checkConflicts({
    studentId: application.student,
    interviewerName,
    startDateTime: window.startDateTime,
    endDateTime: window.endDateTime
  });

  const interview = await Interview.create({
    application: application._id,
    student: application.student,
    internship: application.internship._id,
    round,
    scheduledDate: window.scheduledDate,
    scheduledTime,
    durationMinutes,
    startDateTime: window.startDateTime,
    endDateTime: window.endDateTime,
    mode,
    meetingLinkOrLocation,
    interviewerName,
    interviewerEmail: interviewerEmail || '',
    status: 'Scheduled',
    createdBy: req.user._id
  });

  const allowedNext = VALID_APPLICATION_TRANSITIONS[application.status] || [];
  if (allowedNext.includes('Interview Scheduled')) {
    application.status = 'Interview Scheduled';
    application.statusHistory.push({
      status: 'Interview Scheduled',
      changedBy: req.user._id,
      note: `${round} scheduled for ${scheduledDate} at ${scheduledTime}`,
      changedAt: new Date()
    });
    await application.save();
  }

  await createNotification({
    recipient: application.student,
    title: 'Interview Scheduled',
    message: `${round} for ${application.internship.title} at ${application.internship.companyName} is scheduled on ${scheduledDate} at ${scheduledTime} (${mode}).`,
    type: 'interview',
    relatedEntity: { model: 'Interview', id: interview._id },
    sentBy: req.user._id
  });

  await logActivity({
    actor: req.user._id,
    action: 'INTERVIEW_SCHEDULED',
    entityType: 'Interview',
    entityId: interview._id,
    summary: `Scheduled ${round} for ${application.internship.title}`,
    ipAddress: req.ip
  });

  const populated = await Interview.findById(interview._id)
    .populate('student', 'name email avatar')
    .populate('internship', 'title companyName');

  return sendSuccess(res, 201, 'Interview scheduled successfully', populated);
});

export const listInterviews = asyncHandler(async (req, res) => {
  const { status, result, mode, upcoming, q, page = 1, limit = 20 } = req.query;

  const filter = {};
  if (req.user.role === 'student') {
    filter.student = req.user._id;
  }

  if (status) filter.status = status;
  if (result) filter.result = result;
  if (mode) filter.mode = mode;
  if (upcoming === 'true') {
    filter.startDateTime = { $gte: new Date() };
    filter.status = { $in: ['Scheduled', 'Rescheduled'] };
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const items = await Interview.find(filter)
    .populate('student', 'name email avatar')
    .populate('internship', 'title companyName location workMode')
    .populate('application', 'status')
    .sort({ startDateTime: 1 });

  let filtered = items;
  if (q) {
    const qLower = q.toLowerCase();
    filtered = items.filter(
      (i) =>
        i.student?.name?.toLowerCase().includes(qLower) ||
        i.internship?.title?.toLowerCase().includes(qLower) ||
        i.internship?.companyName?.toLowerCase().includes(qLower) ||
        i.interviewerName?.toLowerCase().includes(qLower) ||
        i.round?.toLowerCase().includes(qLower)
    );
  }

  const total = filtered.length;
  const paged = filtered.slice(skip, skip + limitNum);

  return sendSuccess(res, 200, 'Interviews fetched', paged, {
    total,
    page: pageNum,
    limit: limitNum,
    totalPages: Math.ceil(total / limitNum)
  });
});

export const getInterviewById = asyncHandler(async (req, res) => {
  const interview = await Interview.findById(req.params.id)
    .populate('student', 'name email avatar')
    .populate('internship', 'title companyName location workMode')
    .populate('application', 'status');

  if (!interview) {
    throw new ApiError(404, 'Interview not found');
  }

  if (
    req.user.role !== 'admin' &&
    String(interview.student._id) !== String(req.user._id)
  ) {
    throw new ApiError(403, 'You are not authorized to view this interview');
  }

  return sendSuccess(res, 200, 'Interview details fetched', interview);
});

export const updateInterview = asyncHandler(async (req, res) => {
  const interview = await Interview.findById(req.params.id).populate(
    'internship',
    'title companyName'
  );
  if (!interview) {
    throw new ApiError(404, 'Interview not found');
  }

  const {
    round,
    scheduledDate,
    scheduledTime,
    durationMinutes,
    mode,
    meetingLinkOrLocation,
    interviewerName,
    interviewerEmail,
    status,
    adminFeedback,
    result
  } = req.body;

  const scheduleChanged = Boolean(scheduledDate || scheduledTime || durationMinutes || interviewerName);
  const nextStatus = status || (scheduledDate || scheduledTime ? 'Rescheduled' : interview.status);

  if (scheduleChanged && nextStatus !== 'Cancelled' && nextStatus !== 'Completed') {
    const dateStr = scheduledDate || interview.scheduledDate.toISOString().slice(0, 10);
    const timeStr = scheduledTime || interview.scheduledTime;
    const dur = durationMinutes || interview.durationMinutes;
    const nextInterviewer = interviewerName || interview.interviewerName;

    const window = buildInterviewWindow(dateStr, timeStr, dur);
    if (window.startDateTime <= new Date()) {
      throw new ApiError(400, 'Cannot reschedule an interview to a past date or time');
    }

    await checkConflicts({
      studentId: interview.student,
      interviewerName: nextInterviewer,
      startDateTime: window.startDateTime,
      endDateTime: window.endDateTime,
      excludeInterviewId: interview._id
    });

    interview.scheduledDate = window.scheduledDate;
    interview.scheduledTime = timeStr;
    interview.durationMinutes = dur;
    interview.startDateTime = window.startDateTime;
    interview.endDateTime = window.endDateTime;
  }

  if (round !== undefined) interview.round = round;
  if (mode !== undefined) interview.mode = mode;
  if (meetingLinkOrLocation !== undefined) {
    interview.meetingLinkOrLocation = meetingLinkOrLocation;
  }
  if (interviewerName !== undefined) interview.interviewerName = interviewerName;
  if (interviewerEmail !== undefined) interview.interviewerEmail = interviewerEmail;
  if (adminFeedback !== undefined) interview.adminFeedback = adminFeedback;
  if (result !== undefined) interview.result = result;
  interview.status = nextStatus;

  await interview.save();

  if (interview.status === 'Completed') {
    const application = await Application.findById(interview.application);
    if (application && application.status === 'Interview Scheduled') {
      application.status = 'Interview Completed';
      application.statusHistory.push({
        status: 'Interview Completed',
        changedBy: req.user._id,
        note: `${interview.round} completed (${interview.result})`,
        changedAt: new Date()
      });
      await application.save();
    }
  }

  let notifTitle = 'Interview Updated';
  if (interview.status === 'Rescheduled') notifTitle = 'Interview Rescheduled';
  else if (interview.status === 'Cancelled') notifTitle = 'Interview Cancelled';
  else if (interview.status === 'Completed') notifTitle = 'Interview Result Updated';

  await createNotification({
    recipient: interview.student,
    title: notifTitle,
    message: `${interview.round} for ${interview.internship?.title} (${interview.internship?.companyName}) — Status: ${interview.status}, Result: ${interview.result}.`,
    type: 'interview',
    relatedEntity: { model: 'Interview', id: interview._id },
    sentBy: req.user._id
  });

  await logActivity({
    actor: req.user._id,
    action: 'INTERVIEW_UPDATED',
    entityType: 'Interview',
    entityId: interview._id,
    summary: `Updated ${interview.round} (${interview.status}) for ${interview.internship?.title}`,
    ipAddress: req.ip
  });

  return sendSuccess(res, 200, 'Interview updated successfully', interview);
});

export const updateStudentNotes = asyncHandler(async (req, res) => {
  const interview = await Interview.findById(req.params.id);
  if (!interview) {
    throw new ApiError(404, 'Interview not found');
  }

  if (String(interview.student) !== String(req.user._id)) {
    throw new ApiError(403, 'You can only update notes for your own interviews');
  }

  interview.studentNotes = req.body.studentNotes;
  await interview.save();

  return sendSuccess(res, 200, 'Interview notes saved', interview);
});
