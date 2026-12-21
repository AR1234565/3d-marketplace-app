// Shared file type validation constants
/**
 * Extensions a creator may upload. Only .glb/.gltf render in the browser
 * viewer; the rest are delivered as downloads and shown by their thumbnail.
 * Keep this list in sync with the format checkboxes in app/marketplace.
 */
export const ALLOWED_MODEL_EXTENSIONS = [
  '.glb',
  '.gltf',
  '.obj',
  '.fbx',
  '.stl',
  '.blend',
  '.3ds',
  '.zip',
] as const;
export const ALLOWED_MODEL_MIME_TYPES = [
  'model/gltf-binary',
  'model/gltf+json', 
  'application/zip',
  'application/x-zip-compressed',
  'application/octet-stream',
  'text/plain'
] as const;

export const ALLOWED_THUMBNAIL_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp'] as const;
export const ALLOWED_THUMBNAIL_MIME_TYPES = [
  'image/png',
  'image/jpeg', 
  'image/webp'
] as const;

export const FILE_SIZE_LIMITS = {
  MODEL_MAX_SIZE: 50 * 1024 * 1024, // 50 MB
  THUMBNAIL_MAX_SIZE: 5 * 1024 * 1024, // 5 MB
} as const;

export const FILE_SIZE_LIMITS_MB = {
  MODEL_MAX_SIZE_MB: 50,
  THUMBNAIL_MAX_SIZE_MB: 5,
} as const;

export const SIGNED_URL_TTL = {
  THUMBNAIL_TTL: 60 * 60, // 1 hour
  VIEWER_TTL: 60 * 60, // 1 hour  
  DOWNLOAD_TTL: 15 * 60, // 15 minutes
} as const;

export const STORAGE_PATHS = {
  BUCKET: "models",
  ORIGINAL_FOLDER: "original",
  OPTIMIZED_FOLDER: "optimized", 
  TEXTURES_FOLDER: "textures",
  THUMBNAIL_PREFIX: "thumbnail",
} as const;

// Helper functions
export function getFileExtension(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase();
  return ext ? `.${ext}` : '';
}

export function isValidModelFile(file: File): { valid: boolean; error?: string } {
  const extension = getFileExtension(file.name);
  
  // Check size first
  if (file.size > FILE_SIZE_LIMITS.MODEL_MAX_SIZE) {
    const sizeMB = (file.size / (1024 * 1024)).toFixed(1);
    return {
      valid: false,
      error: `File is ${sizeMB} MB; max is ${FILE_SIZE_LIMITS_MB.MODEL_MAX_SIZE_MB} MB`
    };
  }
  
  // Check extension
  if (!ALLOWED_MODEL_EXTENSIONS.includes(extension as any)) {
    return {
      valid: false,
      error: `Invalid file type. Please select a ${ALLOWED_MODEL_EXTENSIONS.join(', ')} file.`
    };
  }
  
  // Check MIME type (optional - extension is primary)
  const mimeValid = !file.type || ALLOWED_MODEL_MIME_TYPES.includes(file.type as any);
  if (!mimeValid) {
    // Log warning but don't reject - extension is the source of truth
    console.warn(`MIME type ${file.type} not in allowed list, but extension ${extension} is valid`);
  }
  
  return { valid: true };
}

export function isValidThumbnailFile(file: File): { valid: boolean; error?: string } {
  const extension = getFileExtension(file.name);
  
  // Check size first
  if (file.size > FILE_SIZE_LIMITS.THUMBNAIL_MAX_SIZE) {
    const sizeMB = (file.size / (1024 * 1024)).toFixed(1);
    return {
      valid: false,
      error: `File is ${sizeMB} MB; max is ${FILE_SIZE_LIMITS_MB.THUMBNAIL_MAX_SIZE_MB} MB`
    };
  }
  
  // Check extension
  if (!ALLOWED_THUMBNAIL_EXTENSIONS.includes(extension as any)) {
    return {
      valid: false,
      error: `Invalid file type. Please select a ${ALLOWED_THUMBNAIL_EXTENSIONS.join(', ')} file.`
    };
  }
  
  // Check MIME type (optional - extension is primary)
  const mimeValid = !file.type || ALLOWED_THUMBNAIL_MIME_TYPES.includes(file.type as any);
  if (!mimeValid) {
    console.warn(`MIME type ${file.type} not in allowed list, but extension ${extension} is valid`);
  }
  
  return { valid: true };
}

export function getFormatFromExtension(filename: string): string {
  const extension = getFileExtension(filename);
  return extension.substring(1).toUpperCase(); // Remove dot and uppercase
}

// Storage path helpers
export function sanitizeFilename(filename: string): string {
  // Remove path separators and other dangerous characters
  return filename.replace(/[\/\\:*?"<>|]/g, '_');
}

export function buildStoragePath(creatorId: string, modelId: string, fileType: 'original' | 'thumbnail' | 'optimized' | 'texture', filename: string): string {
  const sanitizedFilename = sanitizeFilename(filename);
  
  switch (fileType) {
    case 'original':
      return `${creatorId}/${modelId}/${STORAGE_PATHS.ORIGINAL_FOLDER}/${sanitizedFilename}`;
    case 'thumbnail':
      const ext = getFileExtension(filename);
      return `${creatorId}/${modelId}/${STORAGE_PATHS.THUMBNAIL_PREFIX}${ext}`;
    case 'optimized':
      return `${creatorId}/${modelId}/${STORAGE_PATHS.OPTIMIZED_FOLDER}/${sanitizedFilename}`;
    case 'texture':
      return `${creatorId}/${modelId}/${STORAGE_PATHS.TEXTURES_FOLDER}/${sanitizedFilename}`;
    default:
      throw new Error(`Invalid file type: ${fileType}`);
  }
}

export function getFileSizeMB(bytes: number): number {
  return Math.round((bytes / (1024 * 1024)) * 100) / 100; // Round to 2 decimal places
}
