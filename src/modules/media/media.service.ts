import "server-only";
import { getServerEnv } from "@/config/env";
import { AppError } from "@/lib/action-result";
import { getAdminClient } from "@/lib/supabase/admin";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/svg+xml": "svg",
  "image/avif": "avif",
};

export class MediaService {
  private get bucket() {
    return getServerEnv().mediaBucket;
  }

  async uploadImage(file: File, folder: string): Promise<string> {
    const ext = ALLOWED[file.type];
    if (!ext) throw new AppError("Only PNG, JPG, WEBP, GIF, SVG or AVIF images allowed.");
    if (file.size > MAX_BYTES) throw new AppError("Image must be under 5MB.");

    const safeFolder = folder.replace(/[^a-z0-9-]/gi, "").toLowerCase() || "misc";
    const path = `${safeFolder}/${crypto.randomUUID()}.${ext}`;
    const db = getAdminClient();

    const { error } = await db.storage.from(this.bucket).upload(path, file, {
      contentType: file.type,
      cacheControl: "31536000",
      upsert: false,
    });
    if (error) throw new Error(`[storage] ${error.message}`);

    return db.storage.from(this.bucket).getPublicUrl(path).data.publicUrl;
  }
}

export const mediaService = new MediaService();
