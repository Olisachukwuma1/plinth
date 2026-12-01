import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin/api-guard";
import { jsonError, serverError, tooManyRequests, validationError } from "@/lib/api";
import { getCloudinaryConfig, signParams } from "@/lib/cloudinary";
import { checkRateLimits } from "@/lib/rate-limit";
import { UPLOAD_ALLOWED_FORMATS, UPLOAD_FOLDER } from "@/lib/upload-constants";
import { uploadSignRequestSchema } from "@/lib/validators/upload";

export const runtime = "nodejs";

/**
 * Admin-only. Returns a signature for one direct browser-to-Cloudinary upload.
 * The signed params pin the folder and allowed formats, so they cannot be changed
 * client-side. The API secret stays on the server.
 */
export async function POST(req: NextRequest) {
  const guard = await requireAdminApi();
  if (!guard.ok) return guard.response;

  const limited = await checkRateLimits([["uploadSign", `user:${guard.userId}`]]);
  if (!limited.ok) return tooManyRequests(limited.retryAfterSeconds);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError(400, "Request body must be valid JSON");
  }
  const parsed = uploadSignRequestSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);

  const config = getCloudinaryConfig();
  if (!config) return jsonError(503, "Image uploads are not configured");

  try {
    const params = {
      allowed_formats: UPLOAD_ALLOWED_FORMATS,
      folder: UPLOAD_FOLDER,
      timestamp: Math.floor(Date.now() / 1000),
    };
    return NextResponse.json(
      {
        cloudName: config.cloudName,
        apiKey: config.apiKey,
        uploadUrl: `https://api.cloudinary.com/v1_1/${config.cloudName}/image/upload`,
        params,
        signature: signParams(params, config.apiSecret),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (err) {
    return serverError(err);
  }
}
