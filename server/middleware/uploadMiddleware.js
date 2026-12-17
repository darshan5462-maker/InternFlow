import multer from 'multer';
import path from 'path';
import { ApiError } from '../utils/ApiError.js';

const memoryStorage = multer.memoryStorage();

const createFileFilter = ({ allowedMimeTypes, allowedExtensions, label }) => {
  return (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const mimeOk = allowedMimeTypes.includes(file.mimetype);
    const extOk = allowedExtensions.includes(ext);

    if (!mimeOk || !extOk) {
      return cb(
        new ApiError(
          400,
          `Invalid ${label} file format. Allowed: ${allowedExtensions.join(', ')}`
        )
      );
    }
    return cb(null, true);
  };
};

export const uploadImage = multer({
  storage: memoryStorage,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB
  fileFilter: createFileFilter({
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    allowedExtensions: ['.jpg', '.jpeg', '.png', '.webp'],
    label: 'image'
  })
});

export const uploadPdf = multer({
  storage: memoryStorage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: createFileFilter({
    allowedMimeTypes: ['application/pdf'],
    allowedExtensions: ['.pdf'],
    label: 'PDF'
  })
});

export const uploadCertificate = multer({
  storage: memoryStorage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: createFileFilter({
    allowedMimeTypes: ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'],
    allowedExtensions: ['.pdf', '.jpg', '.jpeg', '.png', '.webp'],
    label: 'certificate'
  })
});
