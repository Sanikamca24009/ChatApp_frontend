import axios from "axios";
import imageCompression from "browser-image-compression";

// Dedicated clean Axios instance for direct third-party uploads (Cloudinary).
// Avoids global axios interceptors that attach the auth `token` header (which triggers Cloudinary CORS failure).
const cloudinaryAxios = axios.create({ baseURL: "" });

export const ALLOWED_DOC_EXTENSIONS = [
  "pdf", "doc", "docx", "xls", "xlsx", "ppt", "pptx", "txt", "zip"
];

export const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10MB
export const MAX_VIDEO_SIZE = 25 * 1024 * 1024; // 25MB
export const MAX_DOC_SIZE = 20 * 1024 * 1024;   // 20MB
export const MAX_AUDIO_SIZE = 20 * 1024 * 1024; // 20MB
export const ALLOWED_AUDIO_EXTENSIONS = [
  "mp3", "wav", "ogg", "m4a", "aac", "webm", "flac"
];

/**
 * Validates a single file before attempting compression or upload.
 * Returns null if valid, or an error string if invalid.
 */
export function validateFileForUpload(file) {
  if (!file) return "No file selected";

  const fileName = file.name || "";
  const ext = (fileName.split('.').pop() || "").toLowerCase();
  const mime = file.type || "";

  if (mime.startsWith("image/")) {
    if (file.size > MAX_IMAGE_SIZE) {
      return `Image exceeds 10MB limit (${(file.size / (1024 * 1024)).toFixed(1)}MB)`;
    }
    return null;
  }

  if (mime.startsWith("video/")) {
    if (file.size > MAX_VIDEO_SIZE) {
      return `Video exceeds 25MB limit (${(file.size / (1024 * 1024)).toFixed(1)}MB)`;
    }
    return null;
  }

  if (mime.startsWith("audio/") || ALLOWED_AUDIO_EXTENSIONS.includes(ext)) {
    if (file.size > MAX_AUDIO_SIZE) {
      return `Audio exceeds 20MB limit (${(file.size / (1024 * 1024)).toFixed(1)}MB)`;
    }
    return null;
  }

  // Treat as document
  if (!ALLOWED_DOC_EXTENSIONS.includes(ext)) {
    return `Disallowed file type (.${ext || 'unknown'}). Allowed: ${ALLOWED_DOC_EXTENSIONS.join(', ')}`;
  }

  if (file.size > MAX_DOC_SIZE) {
    return `Document exceeds 20MB limit (${(file.size / (1024 * 1024)).toFixed(1)}MB)`;
  }

  return null;
}

/**
 * Determine Cloudinary resource_type from file
 */
export function getCloudinaryResourceType(file) {
  const mime = file.type || "";
  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("video/")) return "video";
  if (mime.startsWith("audio/")) return "audio";
  return "raw";
}

/**
 * Compresses an image file before upload.
 */
export async function compressImageIfApplicable(file) {
  if (!file.type?.startsWith("image/") || file.type === "image/gif" || file.type === "image/svg+xml") {
    return file;
  }

  try {
    const options = {
      maxSizeMB: 5,
      maxWidthOrHeight: 1600,
      useWebWorker: true,
      initialQuality: 0.8,
    };
    const compressedBlob = await imageCompression(file, options);
    // Retain original filename
    return new File([compressedBlob], file.name, { type: compressedBlob.type || file.type });
  } catch (err) {
    console.warn("Image compression skipped/failed, using original file:", err);
    return file;
  }
}

/**
 * Performs a signed direct upload to Cloudinary.
 * The Render server NEVER buffers file bytes!
 */
export async function uploadFileToCloudinary({
  file,
  backendAxios,
  onProgress,
  signal,
}) {
  const resourceType = getCloudinaryResourceType(file);

  // 1. Ask backend for short-lived upload signature
  const sigRes = await backendAxios.post("/api/messages/media-signature", {
    resourceType,
    fileName: file.name
  });

  if (!sigRes.data?.success) {
    throw new Error(sigRes.data?.message || "Failed to obtain upload signature");
  }

  const { signature, timestamp, apiKey, cloudName, folder, allowed_formats, resourceType: uploadResourceType } = sigRes.data;

  // 2. Compress image if applicable
  const fileToUpload = (resourceType === "image")
    ? await compressImageIfApplicable(file)
    : file;

  // 3. Build FormData for direct Cloudinary upload
  const formData = new FormData();
  formData.append("file", fileToUpload);
  formData.append("api_key", apiKey);
  formData.append("timestamp", timestamp);
  formData.append("signature", signature);
  formData.append("folder", folder);
  if (allowed_formats && resourceType !== 'raw') {
    formData.append("allowed_formats", allowed_formats);
  }

  // In Cloudinary, audio uploads to /video/upload endpoint
  const targetEndpointType = uploadResourceType || (resourceType === 'audio' ? 'video' : resourceType);
  const cloudinaryUrl = `https://api.cloudinary.com/v1_1/${cloudName}/${targetEndpointType}/upload`;

  // 4. Direct upload with progress tracking and abort signal
  const uploadRes = await cloudinaryAxios.post(cloudinaryUrl, formData, {
    signal,
    onUploadProgress: (progressEvent) => {
      if (onProgress && progressEvent.total) {
        const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
        onProgress(Math.min(100, Math.max(0, percent)));
      }
    },
  });

  const data = uploadRes.data;

  return {
    mediaUrl: data.secure_url,
    mediaPublicId: data.public_id,
    resourceType: resourceType === 'audio' ? 'audio' : data.resource_type,
    messageType: resourceType === 'audio' ? 'audio' : (data.resource_type === 'raw' ? 'document' : data.resource_type),
    fileName: file.name,
    fileSize: data.bytes || fileToUpload.size,
    mimeType: file.type || (resourceType === 'image' ? 'image/jpeg' : (resourceType === 'audio' ? 'audio/webm' : 'application/octet-stream')),
    duration: data.duration,
    width: data.width,
    height: data.height,
  };
}

export const uploadFileDirectlyToCloudinary = uploadFileToCloudinary;

/**
 * Concurrency Queue Manager (Upload at most 3 files concurrently)
 */
export class UploadQueueManager {
  constructor({ maxConcurrent = 3, backendAxios, onFileUpdate, onAllCompleted }) {
    this.maxConcurrent = maxConcurrent;
    this.backendAxios = backendAxios;
    this.onFileUpdate = onFileUpdate;
    this.onAllCompleted = onAllCompleted;
    this.queue = [];
    this.activeCount = 0;
    this.aborted = false;
  }

  addFiles(files) {
    const items = files.map((file) => {
      const error = validateFileForUpload(file);
      return {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
        file,
        name: file.name,
        size: file.size,
        type: file.type,
        resourceType: getCloudinaryResourceType(file),
        previewUrl: file.type.startsWith("image/") ? URL.createObjectURL(file) : null,
        status: error ? "error" : "pending", // 'pending' | 'uploading' | 'completed' | 'error' | 'cancelled'
        progress: 0,
        error: error || null,
        result: null,
        abortController: null,
      };
    });

    this.queue.push(...items);
    items.forEach(item => this.onFileUpdate?.(item));
    this.processQueue();
    return items;
  }

  processQueue() {
    if (this.aborted) return;

    while (this.activeCount < this.maxConcurrent) {
      const nextItem = this.queue.find(item => item.status === "pending");
      if (!nextItem) break;
      this.startUpload(nextItem);
    }

    // Check if all are settled
    const allDone = this.queue.every(item =>
      ["completed", "error", "cancelled"].includes(item.status)
    );
    if (allDone && this.queue.length > 0 && this.activeCount === 0) {
      this.onAllCompleted?.(this.queue);
    }
  }

  async startUpload(item) {
    this.activeCount++;
    item.status = "uploading";
    item.progress = 0;
    item.abortController = new AbortController();
    this.onFileUpdate?.(item);

    try {
      const result = await uploadFileToCloudinary({
        file: item.file,
        backendAxios: this.backendAxios,
        onProgress: (percent) => {
          item.progress = percent;
          this.onFileUpdate?.(item);
        },
        signal: item.abortController.signal,
      });

      item.status = "completed";
      item.progress = 100;
      item.result = result;
      this.onFileUpdate?.(item);
    } catch (err) {
      if (axios.isCancel(err) || item.abortController?.signal?.aborted) {
        item.status = "cancelled";
        item.error = "Upload cancelled";
      } else {
        item.status = "error";
        item.error = err.response?.data?.error?.message || err.response?.data?.message || err.message || "Upload failed";
      }
      this.onFileUpdate?.(item);
    } finally {
      this.activeCount--;
      this.processQueue();
    }
  }

  cancelFile(itemId) {
    const item = this.queue.find(i => i.id === itemId);
    if (!item) return;

    if (item.status === "uploading" && item.abortController) {
      item.abortController.abort();
    } else if (item.status === "pending") {
      item.status = "cancelled";
      item.error = "Upload cancelled";
      this.onFileUpdate?.(item);
      this.processQueue();
    }
  }

  retryFile(itemId) {
    const item = this.queue.find(i => i.id === itemId);
    if (!item) return;
    const validationError = validateFileForUpload(item.file);
    if (validationError) {
      item.error = validationError;
      item.status = "error";
      this.onFileUpdate?.(item);
      return;
    }
    item.status = "pending";
    item.error = null;
    item.progress = 0;
    this.onFileUpdate?.(item);
    this.processQueue();
  }

  removeFile(itemId) {
    const item = this.queue.find(i => i.id === itemId);
    if (item && item.status === "uploading" && item.abortController) {
      item.abortController.abort();
    }
    if (item?.previewUrl) {
      URL.revokeObjectURL(item.previewUrl);
    }
    this.queue = this.queue.filter(i => i.id !== itemId);
    this.processQueue();
  }

  clear() {
    this.aborted = true;
    this.queue.forEach(item => {
      if (item.status === "uploading" && item.abortController) {
        item.abortController.abort();
      }
      if (item.previewUrl) {
        URL.revokeObjectURL(item.previewUrl);
      }
    });
    this.queue = [];
    this.activeCount = 0;
  }
}
