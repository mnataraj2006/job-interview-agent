import multer, { FileFilterCallback } from 'multer';
import { Request } from 'express';
import { AppError, ErrorCode } from '../types/errors.types';
import { config } from './env.config';

// ─── Allowed MIME Types ────────────────────────────────────────────────────────
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // .docx
  'application/msword', // .doc (legacy)
]);

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.docx', '.doc']);

// ─── File Filter ───────────────────────────────────────────────────────────────
const fileFilter = (
  _req: Request,
  file: Express.Multer.File,
  callback: FileFilterCallback,
): void => {
  const ext = '.' + file.originalname.split('.').pop()?.toLowerCase();

  if (!ALLOWED_MIME_TYPES.has(file.mimetype) || !ALLOWED_EXTENSIONS.has(ext)) {
    callback(
      new AppError(
        `Invalid file type. Only PDF and DOCX files are accepted. Received: ${file.mimetype}`,
        400,
        ErrorCode.INVALID_INPUT,
      ),
    );
    return;
  }
  callback(null, true);
};

// ─── Multer Memory Storage ─────────────────────────────────────────────────────
// We use memoryStorage so the file buffer is available for:
// 1. Sending to Cloudinary
// 2. Passing to pdf-parse / mammoth directly
// File is never written to disk — important for serverless / container envs.
const storage = multer.memoryStorage();

// ─── Upload Middleware ─────────────────────────────────────────────────────────
export const resumeUpload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: config.MAX_FILE_SIZE_MB * 1024 * 1024, // Convert MB to bytes
    files: 1, // Only one file per upload
    fields: 5, // Limit form fields
  },
});

// ─── File Type Detection Helper ───────────────────────────────────────────────
export const getFileType = (mimetype: string): 'pdf' | 'docx' => {
  if (mimetype === 'application/pdf') return 'pdf';
  return 'docx';
};

// ─── Exported constants ────────────────────────────────────────────────────────
export const RESUME_FILE_CONSTRAINTS = {
  maxSizeMb: config.MAX_FILE_SIZE_MB,
  allowedTypes: Array.from(ALLOWED_MIME_TYPES),
  allowedExtensions: Array.from(ALLOWED_EXTENSIONS),
};
