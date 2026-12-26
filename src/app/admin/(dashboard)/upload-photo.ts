const MAX_BYTES = 200 * 1024;

/**
 * Crops a photo to 4:5, compresses it to WebP under 200 KB and uploads it.
 * Phone photos are several megabytes, which would make the shop slow.
 */
export async function uploadPhoto(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) throw new Error("That file is not a photo this browser can read. Try a JPG or PNG.");
  const cropW = Math.min(bitmap.width, bitmap.height * 0.8);
  const cropH = cropW / 0.8;
  const canvas = document.createElement("canvas");
  canvas.width = Math.min(1100, Math.round(cropW));
  canvas.height = Math.round(canvas.width / 0.8);
  canvas.getContext("2d")!.drawImage(
    bitmap, (bitmap.width - cropW) / 2, (bitmap.height - cropH) / 2, cropW, cropH, 0, 0, canvas.width, canvas.height
  );
  bitmap.close();

  let blob: Blob | null = null;
  for (let q = 0.86; q > 0.3; q -= 0.1) {
    blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", q));
    if (blob && blob.size <= MAX_BYTES) break;
  }
  if (!blob) throw new Error("The photo could not be compressed.");

  const data = new FormData();
  data.append("file", new File([blob], "photo.webp", { type: blob.type }));
  const res = await fetch("/api/upload", { method: "POST", body: data });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.url) throw new Error(json.error || "The photo did not upload.");
  return json.url;
}
