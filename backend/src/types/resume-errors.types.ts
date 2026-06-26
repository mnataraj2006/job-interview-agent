
// ─── Additional Error Codes for Resume Module ──────────────────────────────────
// These are added to the existing ErrorCode enum as string constants
// since we can't modify an existing enum after declaration.
export const ResumeErrorCode = {
  RESUME_NOT_FOUND: 'RESUME_NOT_FOUND',
  ANALYSIS_NOT_FOUND: 'ANALYSIS_NOT_FOUND',
  FILE_TOO_LARGE: 'FILE_TOO_LARGE',
  INVALID_FILE_TYPE: 'INVALID_FILE_TYPE',
  PARSE_FAILED: 'PARSE_FAILED',
  UPLOAD_FAILED: 'UPLOAD_FAILED',
  AI_ANALYSIS_FAILED: 'AI_ANALYSIS_FAILED',
  RESUME_ALREADY_PROCESSING: 'RESUME_ALREADY_PROCESSING',
  CLOUDINARY_DELETE_FAILED: 'CLOUDINARY_DELETE_FAILED',
  UNAUTHORIZED_RESUME_ACCESS: 'UNAUTHORIZED_RESUME_ACCESS',
} as const;

export type ResumeErrorCodeType = typeof ResumeErrorCode[keyof typeof ResumeErrorCode];
