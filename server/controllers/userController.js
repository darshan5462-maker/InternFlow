import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { uploadFileAsset } from '../services/storageService.js';
import { logActivity } from '../services/activityLogService.js';

export const updateAccount = asyncHandler(async (req, res) => {
  const { name, notificationPreferences } = req.body;
  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  if (name) user.name = name;
  if (notificationPreferences) {
    user.notificationPreferences = {
      ...user.notificationPreferences.toObject(),
      ...notificationPreferences
    };
  }

  await user.save();

  return sendSuccess(res, 200, 'Account settings updated', {
    user: user.toJSON()
  });
});

export const uploadAvatar = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please upload an image file (JPG, PNG, or WEBP)');
  }

  const asset = await uploadFileAsset(req.file, 'avatars');
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { avatar: asset },
    { new: true }
  );

  await logActivity({
    actor: req.user._id,
    action: 'AVATAR_UPDATED',
    entityType: 'User',
    entityId: req.user._id,
    summary: `${user.name} updated their profile picture`,
    ipAddress: req.ip
  });

  return sendSuccess(res, 200, 'Profile picture updated', {
    user: user.toJSON(),
    avatar: user.avatar
  });
});

export const getAllUsers = asyncHandler(async (req, res) => {
  const { role, isActive, q, page = 1, limit = 20 } = req.query;
  const filter = {};

  if (role) filter.role = role;
  if (isActive !== undefined && isActive !== '') {
    filter.isActive = isActive === 'true';
  }
  if (q) {
    filter.$or = [
      { name: { $regex: q, $options: 'i' } },
      { email: { $regex: q, $options: 'i' } }
    ];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
    User.countDocuments(filter)
  ]);

  return sendSuccess(res, 200, 'Users fetched', users, {
    total,
    page: pageNum,
    limit: limitNum,
    totalPages: Math.ceil(total / limitNum)
  });
});

export const toggleUserStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (id === String(req.user._id)) {
    throw new ApiError(400, 'You cannot deactivate your own admin account');
  }

  const user = await User.findById(id);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  user.isActive = !user.isActive;
  await user.save();

  await logActivity({
    actor: req.user._id,
    action: user.isActive ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
    entityType: 'User',
    entityId: user._id,
    summary: `Admin ${user.isActive ? 'activated' : 'deactivated'} user ${user.email}`,
    ipAddress: req.ip
  });

  return sendSuccess(
    res,
    200,
    `User account ${user.isActive ? 'activated' : 'deactivated'}`,
    user.toJSON()
  );
});
