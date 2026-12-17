import fs from 'fs';
import path from 'path';
import StudentProfile from '../models/StudentProfile.js';
import Offer from '../models/Offer.js';
import CompletionRecord from '../models/CompletionRecord.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getUploadsRoot } from '../services/storageService.js';

const resolveSafeUploadPath = (folder, filename) => {
  const root = getUploadsRoot();
  const safeFolder = path.basename(folder);
  const safeFile = path.basename(filename);
  const fullPath = path.resolve(root, safeFolder, safeFile);

  if (!fullPath.startsWith(root)) {
    throw new ApiError(400, 'Invalid file path');
  }
  if (!fs.existsSync(fullPath)) {
    throw new ApiError(404, 'Requested file not found');
  }
  return { fullPath, relativePath: `${safeFolder}/${safeFile}` };
};

export const servePublicFile = asyncHandler(async (req, res) => {
  const { folder, filename } = req.params;
  if (!['avatars', 'logos'].includes(folder)) {
    throw new ApiError(403, 'Access denied for this folder');
  }

  const { fullPath } = resolveSafeUploadPath(folder, filename);
  return res.sendFile(fullPath);
});

export const servePrivateFile = asyncHandler(async (req, res) => {
  const { folder, filename } = req.params;
  if (!['resumes', 'offers', 'certificates'].includes(folder)) {
    throw new ApiError(403, 'Invalid private file category');
  }

  const { fullPath, relativePath } = resolveSafeUploadPath(folder, filename);

  // Admins have authorized access to review student resumes, offer letters, and certificates
  if (req.user.role !== 'admin') {
    let authorized = false;

    if (folder === 'resumes') {
      const ownProfile = await StudentProfile.findOne({
        user: req.user._id,
        'resume.localPath': relativePath
      });
      authorized = Boolean(ownProfile);
    } else if (folder === 'offers') {
      const ownOffer = await Offer.findOne({
        student: req.user._id,
        'offerLetter.localPath': relativePath
      });
      authorized = Boolean(ownOffer);
    } else if (folder === 'certificates') {
      const ownCompletion = await CompletionRecord.findOne({
        student: req.user._id,
        'certificate.localPath': relativePath
      });
      authorized = Boolean(ownCompletion);
    }

    if (!authorized) {
      throw new ApiError(403, 'You are not authorized to access this private document');
    }
  }

  return res.sendFile(fullPath);
});
