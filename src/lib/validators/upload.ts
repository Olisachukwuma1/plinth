import { z } from "zod";
import { UPLOAD_CONTENT_TYPES, UPLOAD_MAX_BYTES } from "@/lib/upload-constants";

/** What the browser declares about the file it wants a signature for. */
export const uploadSignRequestSchema = z.object({
  contentType: z.enum(UPLOAD_CONTENT_TYPES, "Only JPEG, PNG and WebP images are allowed"),
  size: z
    .number("Send the file size in bytes")
    .int()
    .min(1, "The file is empty")
    .max(UPLOAD_MAX_BYTES, "Images must be 5 MB or smaller"),
});
