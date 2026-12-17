import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import cloudinary, { configureCloudinary, isCloudinaryConfigured } from '../config/cloudinary.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOADS_ROOT = path.resolve(__dirname, '../uploads');

const PRIVATE_FOLDERS = new Set(['resumes', 'offers', 'certificates']);

const sanitizeFilename = (name = 'file') => {
  return path
    .basename(name)
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .slice(0, 80);
};

/**
 * Upload buffer either to Cloudinary (when configured) or to local disk storage.
 */
export const uploadFileAsset = async (file, folder = 'general') => {
  if (!file || !file.buffer) {
    throw new Error('No file buffer provided for upload');
  }

  const safeName = sanitizeFilename(file.originalname);
  const uniquePrefix = crypto.randomBytes(8).toString('hex');
  const storedFilename = `${uniquePrefix}-${safeName}`;

  if (isCloudinaryConfigured()) {
    configureCloudinary();
    const isPdf = file.mimetype === 'application/pdf';
    const resourceType = isPdf ? 'raw' : 'image';
    const accessMode = PRIVATE_FOLDERS.has(folder) ? 'authenticated' : 'public';

    const result = await new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: `internship-manager/${folder}`,
          resource_type: resourceType,
          type: accessMode === 'authenticated' ? 'authenticated' : 'upload',
          public_id: `${uniquePrefix}-${path.parse(safeName).name}`
        },
        (err, res) => {
          if (err) return reject(err);
          return resolve(res);
        }
      );
      uploadStream.end(file.buffer);
    });

    return {
      url: result.secure_url,
      publicId: result.public_id,
      localPath: '',
      originalName: file.originalname,
      mimeType: file.mimetype,
      size: file.size
    };
  }

  const targetDir = path.join(UPLOADS_ROOT, folder);
  await fs.mkdir(targetDir, { recursive: true });
  const absolutePath = path.join(targetDir, storedFilename);
  await fs.writeFile(absolutePath, file.buffer);

  const relativePath = `${folder}/${storedFilename}`;
  const url = PRIVATE_FOLDERS.has(folder)
    ? `/api/files/private/${relativePath}`
    : `/api/files/public/${relativePath}`;

  return {
    url,
    publicId: '',
    localPath: relativePath,
    originalName: file.originalname,
    mimeType: file.mimetype,
    size: file.size
  };
};

export const getUploadsRoot = () => UPLOADS_ROOT;
