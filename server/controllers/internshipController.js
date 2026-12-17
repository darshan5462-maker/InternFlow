import Internship from '../models/Internship.js';
import Application from '../models/Application.js';
import StudentProfile from '../models/StudentProfile.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { closeExpiredInternships } from '../services/internshipLifecycleService.js';
import { uploadFileAsset } from '../services/storageService.js';
import { logActivity } from '../services/activityLogService.js';

export const checkStudentEligibility = (internship, profile) => {
  const reasons = [];
  const eligibility = internship.eligibility || {};

  if (eligibility.minCgpa > 0) {
    if (!profile || !profile.cgpa || profile.cgpa < eligibility.minCgpa) {
      reasons.push(`Minimum CGPA required: ${eligibility.minCgpa}`);
    }
  }

  if (
    Array.isArray(eligibility.eligibleDepartments) &&
    eligibility.eligibleDepartments.length > 0
  ) {
    const allowedDepts = eligibility.eligibleDepartments.map((d) => d.toLowerCase());
    if (
      !profile ||
      !profile.department ||
      !allowedDepts.includes(profile.department.toLowerCase())
    ) {
      reasons.push(
        `Eligible departments: ${eligibility.eligibleDepartments.join(', ')}`
      );
    }
  }

  if (
    Array.isArray(eligibility.eligibleGraduationYears) &&
    eligibility.eligibleGraduationYears.length > 0
  ) {
    if (
      !profile ||
      !profile.graduationYear ||
      !eligibility.eligibleGraduationYears.includes(Number(profile.graduationYear))
    ) {
      reasons.push(
        `Eligible graduation years: ${eligibility.eligibleGraduationYears.join(', ')}`
      );
    }
  }

  return {
    eligible: reasons.length === 0,
    reasons
  };
};

export const listInternships = asyncHandler(async (req, res) => {
  await closeExpiredInternships();

  const {
    q,
    category,
    workMode,
    isPaid,
    location,
    skill,
    status,
    deadlineBefore,
    sortBy = 'newest',
    page = 1,
    limit = 12
  } = req.query;

  const filter = {};

  if (req.user?.role === 'admin') {
    if (status) filter.status = status;
  } else {
    filter.status = status && status !== 'Draft' ? status : { $in: ['Open', 'Closed'] };
    if (!status) filter.status = 'Open';
  }

  if (q) {
    filter.$or = [
      { title: { $regex: q, $options: 'i' } },
      { companyName: { $regex: q, $options: 'i' } },
      { location: { $regex: q, $options: 'i' } },
      { category: { $regex: q, $options: 'i' } },
      { requiredSkills: { $elemMatch: { $regex: q, $options: 'i' } } }
    ];
  }

  if (category) filter.category = category;
  if (workMode) filter.workMode = workMode;
  if (isPaid !== undefined && isPaid !== '') {
    filter.isPaid = isPaid === 'true';
  }
  if (location) {
    filter.location = { $regex: location, $options: 'i' };
  }
  if (skill) {
    filter.requiredSkills = { $elemMatch: { $regex: skill, $options: 'i' } };
  }
  if (deadlineBefore) {
    const dt = new Date(deadlineBefore);
    if (!Number.isNaN(dt.getTime())) {
      filter.deadline = { $lte: dt };
    }
  }

  let sortOption = { postedDate: -1 };
  if (sortBy === 'deadline') sortOption = { deadline: 1 };
  else if (sortBy === 'stipend') sortOption = { 'stipend.amount': -1 };
  else if (sortBy === 'oldest') sortOption = { postedDate: 1 };

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [internships, total] = await Promise.all([
    Internship.find(filter).sort(sortOption).skip(skip).limit(limitNum),
    Internship.countDocuments(filter)
  ]);

  let appliedIds = new Set();
  if (req.user?.role === 'student') {
    const apps = await Application.find({
      student: req.user._id,
      internship: { $in: internships.map((i) => i._id) }
    }).select('internship status');
    appliedIds = new Map(apps.map((a) => [String(a.internship), a.status]));
  }

  const enriched = internships.map((item) => {
    const obj = item.toObject();
    if (appliedIds instanceof Map) {
      obj.myApplicationStatus = appliedIds.get(String(item._id)) || null;
    }
    return obj;
  });

  return sendSuccess(res, 200, 'Internships fetched', enriched, {
    total,
    page: pageNum,
    limit: limitNum,
    totalPages: Math.ceil(total / limitNum)
  });
});

export const getRecommendedInternships = asyncHandler(async (req, res) => {
  await closeExpiredInternships();

  const [profile, openInternships, myApps] = await Promise.all([
    StudentProfile.findOne({ user: req.user._id }),
    Internship.find({ status: 'Open', deadline: { $gte: new Date() } }).limit(50),
    Application.find({ student: req.user._id }).select('internship')
  ]);

  const appliedSet = new Set(myApps.map((a) => String(a.internship)));
  const studentSkills = new Set(
    (profile?.skills || []).map((s) => s.name.toLowerCase().trim())
  );

  const scored = openInternships
    .filter((i) => !appliedSet.has(String(i._id)))
    .map((internship) => {
      const reqSkills = internship.requiredSkills || [];
      const matchedSkills = reqSkills.filter((sk) =>
        studentSkills.has(sk.toLowerCase().trim())
      );
      const eligibilityCheck = checkStudentEligibility(internship, profile);
      const score =
        matchedSkills.length * 10 + (eligibilityCheck.eligible ? 5 : 0) + (internship.isPaid ? 1 : 0);

      return {
        ...internship.toObject(),
        matchedSkills,
        matchScore: score,
        eligibilityCheck
      };
    })
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 6);

  return sendSuccess(res, 200, 'Recommended internships fetched', scored);
});

export const getInternshipById = asyncHandler(async (req, res) => {
  await closeExpiredInternships();

  const internship = await Internship.findById(req.params.id).populate(
    'createdBy',
    'name email'
  );
  if (!internship) {
    throw new ApiError(404, 'Internship opportunity not found');
  }

  let myApplication = null;
  let eligibilityCheck = { eligible: true, reasons: [] };

  if (req.user?.role === 'student') {
    const [app, profile] = await Promise.all([
      Application.findOne({ student: req.user._id, internship: internship._id }),
      StudentProfile.findOne({ user: req.user._id })
    ]);
    myApplication = app;
    eligibilityCheck = checkStudentEligibility(internship, profile);
  }

  const applicantCount = await Application.countDocuments({
    internship: internship._id,
    status: { $ne: 'Withdrawn' }
  });

  return sendSuccess(res, 200, 'Internship details fetched', {
    internship,
    myApplication,
    eligibilityCheck,
    applicantCount
  });
});

export const createInternship = asyncHandler(async (req, res) => {
  const payload = { ...req.body, createdBy: req.user._id };

  if (req.file) {
    payload.companyLogo = await uploadFileAsset(req.file, 'logos');
  }

  const internship = await Internship.create(payload);

  await logActivity({
    actor: req.user._id,
    action: 'INTERNSHIP_CREATED',
    entityType: 'Internship',
    entityId: internship._id,
    summary: `Created internship "${internship.title}" at ${internship.companyName}`,
    ipAddress: req.ip
  });

  return sendSuccess(res, 201, 'Internship opportunity created', internship);
});

export const updateInternship = asyncHandler(async (req, res) => {
  const internship = await Internship.findById(req.params.id);
  if (!internship) {
    throw new ApiError(404, 'Internship opportunity not found');
  }

  const updates = { ...req.body };
  const nextStart = updates.startDate ? new Date(updates.startDate) : internship.startDate;
  const nextEnd = updates.endDate ? new Date(updates.endDate) : internship.endDate;
  if (nextEnd <= nextStart) {
    throw new ApiError(400, 'Internship end date must be after start date');
  }

  Object.assign(internship, updates);
  if (req.file) {
    internship.companyLogo = await uploadFileAsset(req.file, 'logos');
  }

  await internship.save();

  await logActivity({
    actor: req.user._id,
    action: 'INTERNSHIP_UPDATED',
    entityType: 'Internship',
    entityId: internship._id,
    summary: `Updated internship "${internship.title}" at ${internship.companyName}`,
    ipAddress: req.ip
  });

  return sendSuccess(res, 200, 'Internship opportunity updated', internship);
});

export const archiveOrDeleteInternship = asyncHandler(async (req, res) => {
  const internship = await Internship.findById(req.params.id);
  if (!internship) {
    throw new ApiError(404, 'Internship opportunity not found');
  }

  const mode = req.query.mode || 'archive';
  const existingAppsCount = await Application.countDocuments({ internship: internship._id });

  if (mode === 'delete' && existingAppsCount === 0) {
    await internship.deleteOne();
    await logActivity({
      actor: req.user._id,
      action: 'INTERNSHIP_DELETED',
      entityType: 'Internship',
      entityId: internship._id,
      summary: `Deleted internship "${internship.title}"`,
      ipAddress: req.ip
    });
    return sendSuccess(res, 200, 'Internship opportunity deleted permanently');
  }

  internship.status = 'Archived';
  await internship.save();

  await logActivity({
    actor: req.user._id,
    action: 'INTERNSHIP_ARCHIVED',
    entityType: 'Internship',
    entityId: internship._id,
    summary: `Archived internship "${internship.title}" (${existingAppsCount} applications preserved)`,
    ipAddress: req.ip
  });

  return sendSuccess(
    res,
    200,
    existingAppsCount > 0 && mode === 'delete'
      ? 'Internship has existing applications and was archived to preserve records'
      : 'Internship opportunity archived',
    internship
  );
});
