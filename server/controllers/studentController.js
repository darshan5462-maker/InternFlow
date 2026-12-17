import User from '../models/User.js';
import StudentProfile from '../models/StudentProfile.js';
import Application from '../models/Application.js';
import CompletionRecord from '../models/CompletionRecord.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { uploadFileAsset } from '../services/storageService.js';
import { logActivity } from '../services/activityLogService.js';

export const getMyProfile = asyncHandler(async (req, res) => {
  let profile = await StudentProfile.findOne({ user: req.user._id });
  if (!profile) {
    profile = await StudentProfile.create({ user: req.user._id });
  }

  const verifiedCompletions = await CompletionRecord.find({
    student: req.user._id,
    verificationStatus: 'Approved'
  })
    .populate('internship', 'title companyName duration category')
    .sort({ verifiedAt: -1 });

  return sendSuccess(res, 200, 'Student profile fetched', {
    user: req.user.toJSON(),
    profile,
    verifiedCompletions
  });
});

export const updateMyProfile = asyncHandler(async (req, res) => {
  const { name, ...profileFields } = req.body;

  let user = req.user;
  if (name) {
    user = await User.findByIdAndUpdate(
      req.user._id,
      { name },
      { new: true, runValidators: true }
    );
  }

  let profile = await StudentProfile.findOne({ user: req.user._id });
  if (!profile) {
    profile = new StudentProfile({ user: req.user._id });
  }

  const updatable = [
    'phone',
    'location',
    'bio',
    'university',
    'degree',
    'department',
    'enrollmentNumber',
    'graduationYear',
    'cgpa',
    'education',
    'skills',
    'links'
  ];

  for (const field of updatable) {
    if (profileFields[field] !== undefined) {
      profile[field] = profileFields[field];
    }
  }

  await profile.save();

  await logActivity({
    actor: req.user._id,
    action: 'PROFILE_UPDATED',
    entityType: 'StudentProfile',
    entityId: profile._id,
    summary: `${user.name} updated their student profile`,
    ipAddress: req.ip
  });

  return sendSuccess(res, 200, 'Profile updated successfully', {
    user: user.toJSON(),
    profile
  });
});

export const uploadResume = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please upload a PDF resume file');
  }

  const asset = await uploadFileAsset(req.file, 'resumes');
  let profile = await StudentProfile.findOne({ user: req.user._id });
  if (!profile) {
    profile = new StudentProfile({ user: req.user._id });
  }

  profile.resume = {
    ...asset,
    uploadedAt: new Date()
  };
  await profile.save();

  await logActivity({
    actor: req.user._id,
    action: 'RESUME_UPLOADED',
    entityType: 'StudentProfile',
    entityId: profile._id,
    summary: `${req.user.name} uploaded a new resume (${req.file.originalname})`,
    ipAddress: req.ip
  });

  return sendSuccess(res, 200, 'Resume uploaded successfully', {
    profile,
    resume: profile.resume
  });
});

export const listStudents = asyncHandler(async (req, res) => {
  const { q, department, graduationYear, minCgpa, skill, isActive, page = 1, limit = 15 } = req.query;

  const userFilter = { role: 'student' };
  if (isActive !== undefined && isActive !== '') {
    userFilter.isActive = isActive === 'true';
  }
  if (q) {
    userFilter.$or = [
      { name: { $regex: q, $options: 'i' } },
      { email: { $regex: q, $options: 'i' } }
    ];
  }

  const matchingUsers = await User.find(userFilter).select('_id');
  const matchingUserIds = matchingUsers.map((u) => u._id);

  const profileFilter = { user: { $in: matchingUserIds } };
  if (department) {
    profileFilter.department = { $regex: department, $options: 'i' };
  }
  if (graduationYear) {
    profileFilter.graduationYear = Number(graduationYear);
  }
  if (minCgpa) {
    profileFilter.cgpa = { $gte: Number(minCgpa) };
  }
  if (skill) {
    profileFilter['skills.name'] = { $regex: skill, $options: 'i' };
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 15));
  const skip = (pageNum - 1) * limitNum;

  const [profiles, total] = await Promise.all([
    StudentProfile.find(profileFilter)
      .populate('user', 'name email avatar isActive createdAt lastLoginAt')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    StudentProfile.countDocuments(profileFilter)
  ]);

  const studentIds = profiles.map((p) => p.user?._id).filter(Boolean);
  const appCounts = await Application.aggregate([
    { $match: { student: { $in: studentIds } } },
    { $group: { _id: '$student', count: { $sum: 1 } } }
  ]);
  const countMap = new Map(appCounts.map((a) => [String(a._id), a.count]));

  const items = profiles.map((p) => ({
    ...p.toObject(),
    applicationCount: countMap.get(String(p.user?._id)) || 0
  }));

  return sendSuccess(res, 200, 'Students fetched', items, {
    total,
    page: pageNum,
    limit: limitNum,
    totalPages: Math.ceil(total / limitNum)
  });
});

export const getStudentById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const user = await User.findOne({ _id: id, role: 'student' });
  if (!user) {
    throw new ApiError(404, 'Student not found');
  }

  const [profile, applications, completions] = await Promise.all([
    StudentProfile.findOne({ user: id }),
    Application.find({ student: id })
      .populate('internship', 'title companyName status deadline workMode')
      .sort({ createdAt: -1 }),
    CompletionRecord.find({ student: id })
      .populate('internship', 'title companyName duration')
      .sort({ createdAt: -1 })
  ]);

  return sendSuccess(res, 200, 'Student details fetched', {
    user: user.toJSON(),
    profile,
    applications,
    completions
  });
});
