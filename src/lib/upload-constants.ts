// Safe to import from client components: no Node-only modules here.

/** Image types an admin may upload, and the formats Cloudinary is told to accept. */
export const UPLOAD_CONTENT_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const UPLOAD_ALLOWED_FORMATS = "jpg,png,webp";
export const UPLOAD_MAX_BYTES = 5 * 1024 * 1024;
export const UPLOAD_MAX_FILES = 4;
export const UPLOAD_FOLDER = "plinth/products";
