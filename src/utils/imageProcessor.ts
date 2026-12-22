import imageCompression from 'browser-image-compression';

export interface ProcessedPhoto {
  id: string;
  file: File;
  originalName: string;
  originalSizeBytes: number;
  optimizedSizeBytes: number;
  previewUrl: string;
  width: number;
  height: number;
  rotation: number;
  croppedSquare: boolean;
  convertedFromHeic: boolean;
}

const ACCEPTED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'heic', 'heif'];
const ACCEPTED_MIMES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
];

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function validatePhotoFile(file: File, maxUploadMb: number): string | null {
  const ext = file.name.toLowerCase().split('.').pop() || '';
  const mime = file.type.toLowerCase();
  const isHeic = ext === 'heic' || ext === 'heif' || mime === 'image/heic' || mime === 'image/heif';
  const validFormat = ACCEPTED_MIMES.includes(mime) || ACCEPTED_EXTENSIONS.includes(ext);

  if (!validFormat && !isHeic) {
    return `"${file.name}" is not a supported format. Please use JPG, PNG, WEBP, or HEIC/HEIF.`;
  }

  const maxBytes = maxUploadMb * 1024 * 1024;
  if (file.size > maxBytes) {
    return `"${file.name}" is ${formatBytes(file.size)}, which exceeds the ${maxUploadMb} MB per-photo limit. Please choose a smaller photo.`;
  }

  return null;
}

/**
 * Converts HEIC/HEIF in the browser if needed, auto-orients & strips EXIF metadata
 * via canvas re-encoding, resizes long edge to 2048px, and compresses toward ~2 MB.
 */
export async function processPhotoForScan(rawFile: File): Promise<ProcessedPhoto> {
  const originalSizeBytes = rawFile.size;
  const ext = rawFile.name.toLowerCase().split('.').pop() || '';
  const isHeic =
    ext === 'heic' ||
    ext === 'heif' ||
    rawFile.type.toLowerCase() === 'image/heic' ||
    rawFile.type.toLowerCase() === 'image/heif';

  let workingFile: File = rawFile;
  let convertedFromHeic = false;

  if (isHeic) {
    const heic2anyModule = await import('heic2any');
    const heic2any = heic2anyModule.default || heic2anyModule;
    const converted = await heic2any({
      blob: rawFile,
      toType: 'image/jpeg',
      quality: 0.88,
    });
    const blob = Array.isArray(converted) ? converted[0] : converted;
    workingFile = new File(
      [blob],
      rawFile.name.replace(/\.(heic|heif)$/i, '.jpg'),
      { type: 'image/jpeg' }
    );
    convertedFromHeic = true;
  }

  // Resize long edge to 2048px & compress toward ~2 MB while stripping EXIF via canvas
  const compressed = await imageCompression(workingFile, {
    maxSizeMB: 1.9,
    maxWidthOrHeight: 2048,
    useWebWorker: true,
    exifOrientation: 1,
    fileType: 'image/jpeg',
  });

  const bitmap = await createImageBitmap(compressed);
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.drawImage(bitmap, 0, 0);
  }
  const cleanBlob: Blob = await new Promise((resolve) =>
    canvas.toBlob((b) => resolve(b || compressed), 'image/jpeg', 0.86)
  );
  bitmap.close();

  const finalFile = new File(
    [cleanBlob],
    rawFile.name.replace(/\.[^.]+$/, '.jpg'),
    { type: 'image/jpeg' }
  );

  const previewUrl = URL.createObjectURL(finalFile);

  return {
    id: `ph-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    file: finalFile,
    originalName: rawFile.name,
    originalSizeBytes,
    optimizedSizeBytes: finalFile.size,
    previewUrl,
    width: canvas.width,
    height: canvas.height,
    rotation: 0,
    croppedSquare: false,
    convertedFromHeic,
  };
}

export async function transformProcessedPhoto(
  photo: ProcessedPhoto,
  rotateDelta: number,
  toggleCropSquare: boolean
): Promise<ProcessedPhoto> {
  const newRotation = (photo.rotation + rotateDelta + 360) % 360;
  const newCrop = toggleCropSquare ? !photo.croppedSquare : photo.croppedSquare;

  const img = new Image();
  img.src = photo.previewUrl;
  await new Promise((resolve, reject) => {
    img.onload = resolve;
    img.onerror = reject;
  });

  const side = Math.min(img.width, img.height);
  const sx = newCrop ? (img.width - side) / 2 : 0;
  const sy = newCrop ? (img.height - side) / 2 : 0;
  const sw = newCrop ? side : img.width;
  const sh = newCrop ? side : img.height;

  const swap = rotateDelta % 180 !== 0;
  const canvas = document.createElement('canvas');
  canvas.width = swap ? sh : sw;
  canvas.height = swap ? sw : sh;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((rotateDelta * Math.PI) / 180);
    ctx.drawImage(img, sx, sy, sw, sh, -sw / 2, -sh / 2, sw, sh);
  }

  const blob: Blob = await new Promise((resolve) =>
    canvas.toBlob((b) => resolve(b || photo.file), 'image/jpeg', 0.88)
  );
  const updatedFile = new File([blob], photo.file.name, { type: 'image/jpeg' });
  const newUrl = URL.createObjectURL(updatedFile);

  return {
    ...photo,
    file: updatedFile,
    previewUrl: newUrl,
    optimizedSizeBytes: updatedFile.size,
    width: canvas.width,
    height: canvas.height,
    rotation: newRotation,
    croppedSquare: newCrop,
  };
}
