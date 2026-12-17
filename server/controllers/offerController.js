import Offer from '../models/Offer.js';
import Application from '../models/Application.js';
import InternshipProgress from '../models/InternshipProgress.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { VALID_APPLICATION_TRANSITIONS } from '../utils/constants.js';
import { syncExpiredOffers } from '../services/internshipLifecycleService.js';
import { uploadFileAsset } from '../services/storageService.js';
import { createNotification } from '../services/notificationService.js';
import { logActivity } from '../services/activityLogService.js';

export const createOffer = asyncHandler(async (req, res) => {
  await syncExpiredOffers();

  const {
    applicationId,
    stipendAmount,
    stipendCurrency,
    stipendPeriod,
    duration,
    joiningDate,
    expirationDate,
    terms
  } = req.body;

  const application = await Application.findById(applicationId).populate('internship');
  if (!application) {
    throw new ApiError(404, 'Application not found');
  }

  const allowedNext = VALID_APPLICATION_TRANSITIONS[application.status] || [];
  if (!allowedNext.includes('Offer Released')) {
    throw new ApiError(
      400,
      `Application must be in "Selected" status before releasing an offer (current status: "${application.status}")`
    );
  }

  const existingOffer = await Offer.findOne({ application: application._id });
  if (existingOffer) {
    throw new ApiError(409, 'An offer has already been generated for this application');
  }

  const expDate = new Date(expirationDate);
  if (expDate <= new Date()) {
    throw new ApiError(400, 'Offer expiration date must be in the future');
  }

  let offerLetterAsset = {};
  if (req.file) {
    offerLetterAsset = await uploadFileAsset(req.file, 'offers');
  }

  const offer = await Offer.create({
    application: application._id,
    student: application.student,
    internship: application.internship._id,
    offeredStipend: {
      amount: Number(stipendAmount) || 0,
      currency: stipendCurrency || 'INR',
      period: stipendPeriod || 'Month'
    },
    duration,
    joiningDate: new Date(joiningDate),
    expirationDate: expDate,
    offerLetter: offerLetterAsset,
    terms: terms || '',
    status: 'Released',
    createdBy: req.user._id
  });

  application.status = 'Offer Released';
  application.statusHistory.push({
    status: 'Offer Released',
    changedBy: req.user._id,
    note: `Offer released (expires on ${expDate.toISOString().slice(0, 10)})`,
    changedAt: new Date()
  });
  await application.save();

  await createNotification({
    recipient: application.student,
    title: 'Internship Offer Released!',
    message: `Congratulations! You have received an offer for ${application.internship.title} at ${application.internship.companyName}. Please respond before ${expDate.toDateString()}.`,
    type: 'offer',
    relatedEntity: { model: 'Offer', id: offer._id },
    sentBy: req.user._id
  });

  await logActivity({
    actor: req.user._id,
    action: 'OFFER_RELEASED',
    entityType: 'Offer',
    entityId: offer._id,
    summary: `Released offer for ${application.internship.title} at ${application.internship.companyName}`,
    ipAddress: req.ip
  });

  const populated = await Offer.findById(offer._id)
    .populate('student', 'name email avatar')
    .populate('internship', 'title companyName location workMode startDate endDate');

  return sendSuccess(res, 201, 'Offer released successfully', populated);
});

export const listOffers = asyncHandler(async (req, res) => {
  await syncExpiredOffers();

  const { status, q, page = 1, limit = 15 } = req.query;
  const filter = {};
  if (req.user.role === 'student') {
    filter.student = req.user._id;
  }
  if (status) filter.status = status;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 15));
  const skip = (pageNum - 1) * limitNum;

  const offers = await Offer.find(filter)
    .populate('student', 'name email avatar')
    .populate('internship', 'title companyName location workMode startDate endDate contactInfo')
    .populate('application', 'status')
    .sort({ createdAt: -1 });

  let filtered = offers;
  if (q) {
    const qLower = q.toLowerCase();
    filtered = offers.filter(
      (o) =>
        o.student?.name?.toLowerCase().includes(qLower) ||
        o.internship?.title?.toLowerCase().includes(qLower) ||
        o.internship?.companyName?.toLowerCase().includes(qLower)
    );
  }

  const total = filtered.length;
  const paged = filtered.slice(skip, skip + limitNum);

  return sendSuccess(res, 200, 'Offers fetched', paged, {
    total,
    page: pageNum,
    limit: limitNum,
    totalPages: Math.ceil(total / limitNum)
  });
});

export const getOfferById = asyncHandler(async (req, res) => {
  await syncExpiredOffers();

  const offer = await Offer.findById(req.params.id)
    .populate('student', 'name email avatar')
    .populate('internship')
    .populate('application', 'status');

  if (!offer) {
    throw new ApiError(404, 'Offer not found');
  }

  if (req.user.role !== 'admin' && String(offer.student._id) !== String(req.user._id)) {
    throw new ApiError(403, 'You are not authorized to view this offer');
  }

  return sendSuccess(res, 200, 'Offer fetched', offer);
});

export const respondToOffer = asyncHandler(async (req, res) => {
  await syncExpiredOffers();

  const { decision, responseNote } = req.body;
  const offer = await Offer.findById(req.params.id).populate('internship');
  if (!offer) {
    throw new ApiError(404, 'Offer not found');
  }

  if (String(offer.student) !== String(req.user._id)) {
    throw new ApiError(403, 'You can only respond to your own offers');
  }

  if (offer.status === 'Withdrawn') {
    throw new ApiError(400, 'This offer has been withdrawn and can no longer be accepted');
  }
  if (offer.status === 'Expired' || new Date(offer.expirationDate) < new Date()) {
    offer.status = 'Expired';
    await offer.save();
    throw new ApiError(400, 'This offer has expired and can no longer be accepted');
  }
  if (offer.status !== 'Released') {
    throw new ApiError(400, `Offer has already been marked as ${offer.status}`);
  }

  offer.status = decision;
  offer.respondedAt = new Date();
  offer.responseNote = responseNote || '';
  await offer.save();

  const nextAppStatus = decision === 'Accepted' ? 'Offer Accepted' : 'Offer Rejected';
  const application = await Application.findById(offer.application);
  if (application) {
    application.status = nextAppStatus;
    application.statusHistory.push({
      status: nextAppStatus,
      changedBy: req.user._id,
      note: responseNote || `Offer ${decision.toLowerCase()} by student`,
      changedAt: new Date()
    });
    await application.save();
  }

  let progress = null;
  if (decision === 'Accepted') {
    const hasStarted = new Date(offer.joiningDate) <= new Date();
    progress = await InternshipProgress.create({
      application: offer.application,
      offer: offer._id,
      student: offer.student,
      internship: offer.internship._id,
      lifecycleStatus: hasStarted ? 'Ongoing' : 'Not Started',
      joiningDate: offer.joiningDate,
      expectedEndDate: offer.internship.endDate,
      supervisorName: offer.internship.contactInfo?.name || '',
      supervisorEmail: offer.internship.contactInfo?.email || '',
      milestones: [
        {
          title: 'Onboarding & Orientation',
          description: 'Complete onboarding paperwork and team introduction',
          targetDate: offer.joiningDate,
          completed: hasStarted
        },
        {
          title: 'Mid-Internship Review',
          description: 'Submit mid-term progress summary and mentor check-in',
          targetDate: new Date(
            (new Date(offer.joiningDate).getTime() +
              new Date(offer.internship.endDate).getTime()) /
              2
          ),
          completed: false
        },
        {
          title: 'Final Project Presentation & Handover',
          description: 'Deliver final internship work and prepare completion certificate submission',
          targetDate: offer.internship.endDate,
          completed: false
        }
      ]
    });

    await createNotification({
      recipient: offer.student,
      title: hasStarted ? 'Internship Started' : 'Offer Accepted — Onboarding Ready',
      message: `You accepted the offer for ${offer.internship.title} at ${offer.internship.companyName}. Track your internship progress from the Internship Progress portal.`,
      type: 'offer',
      relatedEntity: { model: 'InternshipProgress', id: progress._id }
    });
  } else {
    await createNotification({
      recipient: offer.student,
      title: 'Offer Declined',
      message: `You have declined the offer for ${offer.internship.title} at ${offer.internship.companyName}.`,
      type: 'offer',
      relatedEntity: { model: 'Offer', id: offer._id }
    });
  }

  await logActivity({
    actor: req.user._id,
    action: decision === 'Accepted' ? 'OFFER_ACCEPTED' : 'OFFER_REJECTED',
    entityType: 'Offer',
    entityId: offer._id,
    summary: `${req.user.name} ${decision.toLowerCase()} offer for ${offer.internship.title}`,
    ipAddress: req.ip
  });

  return sendSuccess(res, 200, `Offer ${decision.toLowerCase()} successfully`, {
    offer,
    progress
  });
});

export const withdrawOffer = asyncHandler(async (req, res) => {
  const offer = await Offer.findById(req.params.id).populate('internship', 'title companyName');
  if (!offer) {
    throw new ApiError(404, 'Offer not found');
  }

  if (offer.status === 'Accepted') {
    throw new ApiError(400, 'Cannot withdraw an offer that has already been accepted');
  }

  offer.status = 'Withdrawn';
  await offer.save();

  await createNotification({
    recipient: offer.student,
    title: 'Offer Withdrawn',
    message: `The offer for ${offer.internship?.title} at ${offer.internship?.companyName} has been withdrawn by administration.`,
    type: 'offer',
    relatedEntity: { model: 'Offer', id: offer._id },
    sentBy: req.user._id
  });

  await logActivity({
    actor: req.user._id,
    action: 'OFFER_WITHDRAWN',
    entityType: 'Offer',
    entityId: offer._id,
    summary: `Withdrew offer for ${offer.internship?.title}`,
    ipAddress: req.ip
  });

  return sendSuccess(res, 200, 'Offer withdrawn', offer);
});

export const uploadOfferLetter = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please upload a PDF offer letter');
  }

  const offer = await Offer.findById(req.params.id);
  if (!offer) {
    throw new ApiError(404, 'Offer not found');
  }

  offer.offerLetter = await uploadFileAsset(req.file, 'offers');
  await offer.save();

  return sendSuccess(res, 200, 'Offer letter uploaded', offer);
});
