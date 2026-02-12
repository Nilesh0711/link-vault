import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const uploadDir = path.join(__dirname, '..', process.env.UPLOAD_DIR || 'uploads');

const blockedMimeTypes = new Set(
  (process.env.BLOCKED_MIME_TYPES ||
    'application/x-msdownload,application/x-msdos-program,application/x-bat,application/x-sh')
    .split(',')
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean)
);

const allowedMimePatterns = (process.env.ALLOWED_MIME_TYPES || '*')
  .split(',')
  .map((value) => value.trim().toLowerCase())
  .filter(Boolean);

const allowedFileExtensions = (process.env.ALLOWED_FILE_EXTENSIONS || '*')
  .split(',')
  .map((value) => value.trim().toLowerCase())
  .filter(Boolean);

function matchesMimePattern(mimeType, pattern) {
  if (pattern === '*') {
    return true;
  }

  if (pattern.endsWith('/*')) {
    const prefix = pattern.slice(0, pattern.indexOf('/'));
    return mimeType.startsWith(`${prefix}/`);
  }

  return mimeType === pattern;
}

function isMimeTypeAllowed(mimeType) {
  if (!mimeType) {
    return false;
  }

  const normalized = mimeType.toLowerCase();
  if (blockedMimeTypes.has(normalized)) {
    return false;
  }

  return allowedMimePatterns.some((pattern) => matchesMimePattern(normalized, pattern));
}

function isExtensionAllowed(fileName) {
  if (allowedFileExtensions.includes('*')) {
    return true;
  }

  const extension = path.extname(fileName || '').toLowerCase();
  return extension !== '' && allowedFileExtensions.includes(extension);
}

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
  console.log('Created uploads directory:', uploadDir);
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const sanitizedFilename = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
    cb(null, uniqueSuffix + '-' + sanitizedFilename);
  }
});

const fileFilter = (req, file, cb) => {
  const mimeType = (file.mimetype || '').toLowerCase();

  if (!isMimeTypeAllowed(mimeType)) {
    const error = new Error(`File type "${file.mimetype || 'unknown'}" is not allowed`);
    error.statusCode = 400;
    return cb(error, false);
  }

  if (!isExtensionAllowed(file.originalname)) {
    const error = new Error(`File extension for "${file.originalname}" is not allowed`);
    error.statusCode = 400;
    return cb(error, false);
  }

  return cb(null, true);
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024,
  }
});

export default upload;
