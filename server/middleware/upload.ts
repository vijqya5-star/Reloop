import multer from 'multer';
import sharp from 'sharp';
import type { Request, Response, NextFunction } from 'express';

const DEFAULT_MAX_UPLOAD_MB = 15;
const HARD_CAP_UPLOAD_MB = 25;

export function getMaxUploadMb(): number {
  const parsed = Number(process.env.MAX_UPLOAD_MB || DEFAULT_MAX_UPLOAD_MB);
  if (!Number.isFinite(parsed) || parsed <= 0) return DEFAULT_MAX_UPLOAD_MB;
  return Math.min(Math.floor(parsed), HARD_CAP_UPLOAD_MB);
}

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
  'application/octet-stream', // fallback when some browsers label HEIC as octet-stream
]);

export function createUploadMiddleware() {
  const maxMb = getMaxUploadMb();
  return multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: maxMb * 1024 * 1024,
      files: 4,
    },
    fileFilter: (_req, file, cb) => {
      const ext = file.originalname.toLowerCase().split('.').pop() || '';
      const validExt = ['jpg', 'jpeg', 'png', 'webp', 'heic', 'heif'].includes(ext);
      if (ALLOWED_MIME_TYPES.has(file.mimetype.toLowerCase()) && validExt) {
        cb(null, true);
      } else if (ALLOWED_MIME_TYPES.has(file.mimetype.toLowerCase()) && file.mimetype !== 'application/octet-stream') {
        cb(null, true);
      } else {
        cb(new Error('Unsupported file type. Please upload JPG, PNG, WEBP, or HEIC/HEIF photos.'));
      }
    },
  });
}

export function handleUploadErrors(err: unknown, _req: Request, res: Response, next: NextFunction) {
  if (!err) {
    next();
    return;
  }
  const maxMb = getMaxUploadMb();
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      res.status(413).json({
        error: 'FILE_TOO_LARGE',
        message: `One of your photos exceeds the ${maxMb} MB per-photo upload limit. Please compress or choose a smaller file (max ${maxMb} MB).`,
        maxUploadMb: maxMb,
      });
      return;
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      res.status(400).json({
        error: 'TOO_MANY_FILES',
        message: 'You can scan up to 4 photos at once.',
      });
      return;
    }
  }
  const message = err instanceof Error ? err.message : 'Upload failed.';
  res.status(400).json({ error: 'UPLOAD_ERROR', message });
}

export interface SanitizedImage {
  base64: string;
  mimeType: string;
  width: number;
  height: number;
  originalBytes: number;
  processedBytes: number;
  isLikelyBlurryOrDark: boolean;
  qualityNote?: string;
}

/**
 * Validates uploaded image buffer with sharp, strips EXIF/location metadata,
 * auto-rotates, resizes long edge to 1600px for fast reliable AI vision calls,
 * and checks simple brightness/sharpness heuristics.
 */
export async function sanitizeImageForVision(buffer: Buffer): Promise<SanitizedImage> {
  const originalBytes = buffer.length;
  const image = sharp(buffer, { failOn: 'none' });
  const meta = await image.metadata();

  if (!meta.width || !meta.height) {
    throw new Error('Could not read image dimensions. Please upload a valid JPG, PNG, WEBP, or HEIC photo.');
  }

  const rotated = sharp(buffer, { failOn: 'none' })
    .rotate() // auto-rotate using EXIF then strip all metadata on re-encode
    .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true });

  const stats = await rotated.clone().stats();
  const meanBrightness =
    stats.channels.length >= 3
      ? (stats.channels[0].mean + stats.channels[1].mean + stats.channels[2].mean) / 3
      : stats.channels[0]?.mean ?? 128;

  const avgStdDev =
    stats.channels.length >= 3
      ? (stats.channels[0].stdev + stats.channels[1].stdev + stats.channels[2].stdev) / 3
      : stats.channels[0]?.stdev ?? 40;

  let isLikelyBlurryOrDark = false;
  let qualityNote: string | undefined;
  if (meanBrightness < 26) {
    isLikelyBlurryOrDark = true;
    qualityNote = 'This photo appears very dark. Try moving closer to natural light and retaking.';
  } else if (avgStdDev < 9) {
    isLikelyBlurryOrDark = true;
    qualityNote = 'This photo looks flat or out of focus. Hold steady and tap to focus before retaking.';
  }

  const output = await rotated.jpeg({ quality: 84, mozjpeg: true }).toBuffer({ resolveWithObject: true });

  return {
    base64: output.data.toString('base64'),
    mimeType: 'image/jpeg',
    width: output.info.width,
    height: output.info.height,
    originalBytes,
    processedBytes: output.data.length,
    isLikelyBlurryOrDark,
    qualityNote,
  };
}
