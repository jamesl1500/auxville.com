import { createClient } from "./supabase/client";

const AUDIO_TYPES: Record<string, string> = {
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  aac: "audio/aac",
  wav: "audio/wav",
  ogg: "audio/ogg",
};
export const AUDIO_ACCEPT = Object.keys(AUDIO_TYPES)
  .map((ext) => `.${ext}`)
  .join(",");
export const IMAGE_ACCEPT = "image/jpeg,image/png,image/webp,image/gif";

const MB = 1024 * 1024;

async function send(bucket: "images" | "audio", file: Blob, ext: string, type: string) {
  const supabase = createClient();
  const { data } = await supabase.auth.getSession();
  if (!data.session) throw new Error("You're signed out. Log in again, then retry.");
  const path = `${data.session.user.id}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage
    .from(bucket)
    .upload(path, file, { contentType: type, cacheControl: "31536000" });
  if (error) throw new Error(`The upload didn't finish: ${error.message}`);
  return path;
}

/**
 * Redraws photos before upload. That shrinks them, and drops hidden metadata such as
 * the GPS location phones add. GIFs go up as they are, to keep them moving.
 */
export async function uploadImage(file: File, maxSide: number) {
  if (file.type === "image/gif") {
    if (file.size > 8 * MB) throw new Error("GIFs can be up to 8 MB.");
    return send("images", file, "gif", "image/gif");
  }
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error("That image can't be opened. Try a JPG, PNG or WebP.");
  }
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  // Browsers that can't write WebP return a PNG here, so name the file by what came back.
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/webp", 0.86));
  if (!blob) throw new Error("That image can't be opened. Try a JPG, PNG or WebP.");
  if (blob.size > 8 * MB) throw new Error("That image is too big. Try a smaller one.");
  return send("images", blob, blob.type === "image/webp" ? "webp" : "png", blob.type);
}

export async function uploadAudio(file: File) {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  const type = AUDIO_TYPES[ext];
  if (!type) throw new Error("Use an MP3, M4A, AAC, WAV or OGG file.");
  if (file.size > 30 * MB) throw new Error("Tracks can be up to 30 MB. An MP3 will be smaller.");
  return send("audio", file, ext, type);
}

/** Cleans up files whose post or profile change didn't save. */
export async function removeUploads(bucket: "images" | "audio", paths: (string | undefined)[]) {
  const found = paths.filter((path) => path !== undefined);
  if (found.length) await createClient().storage.from(bucket).remove(found);
}
