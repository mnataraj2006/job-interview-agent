import { v2 as cloudinary, UploadApiResponse } from 'cloudinary';
import { config } from './env.config';
import { logger } from '../utils/logger';

// ─── Cloudinary Configuration ──────────────────────────────────────────────────
cloudinary.config({
  cloud_name: config.CLOUDINARY_CLOUD_NAME,
  api_key: config.CLOUDINARY_API_KEY,
  api_secret: config.CLOUDINARY_API_SECRET,
  secure: true,
});

// ─── Upload Options ────────────────────────────────────────────────────────────
export interface CloudinaryUploadOptions {
  folder?: string;
  publicId?: string;
  resourceType?: 'raw' | 'image' | 'video' | 'auto';
  tags?: string[];
}

// ─── Upload Buffer ─────────────────────────────────────────────────────────────
/**
 * Uploads a file buffer to Cloudinary.
 * We use raw upload for PDFs/DOCX to preserve the original file format.
 */
export const uploadBufferToCloudinary = (
  buffer: Buffer,
  options: CloudinaryUploadOptions = {},
): Promise<UploadApiResponse> => {
  return new Promise((resolve, reject) => {
    const uploadOptions = {
      folder: options.folder ?? 'careerpilot/resumes',
      public_id: options.publicId,
      resource_type: (options.resourceType ?? 'raw') as 'raw',
      tags: options.tags ?? ['resume'],
      use_filename: false,
      unique_filename: true,
    };

    const uploadStream = cloudinary.uploader.upload_stream(
      uploadOptions,
      (error, result) => {
        if (error) {
          logger.error('Cloudinary upload error:', error);
          reject(new Error(`Cloudinary upload failed: ${error.message}`));
          return;
        }
        if (!result) {
          reject(new Error('Cloudinary upload returned no result'));
          return;
        }
        resolve(result);
      },
    );

    uploadStream.end(buffer);
  });
};

// ─── Delete File ───────────────────────────────────────────────────────────────
/**
 * Deletes a file from Cloudinary by its public ID.
 */
export const deleteFromCloudinary = async (
  publicId: string,
  resourceType: 'raw' | 'image' = 'raw',
): Promise<void> => {
  try {
    await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType,
    });
    logger.info(`Cloudinary file deleted: ${publicId}`);
  } catch (error) {
    logger.error(`Failed to delete Cloudinary file ${publicId}:`, error);
    throw error;
  }
};

export { cloudinary };
