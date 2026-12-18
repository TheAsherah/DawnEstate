/**
 * Automatically optimizes large images (> 2.5 MB) in the browser using Canvas
 * so high-res DSLR/phone photos (10MB-30MB) never hit Cloudinary's 10MB limit
 * and upload 5-10x faster with crisp luxury visual quality.
 */
export async function optimizeImageForUpload(
  file,
  { maxDimension = 2400, maxBytes = 2.5 * 1024 * 1024, quality = 0.86 } = {}
) {
  if (!file || typeof window === "undefined") return file;
  if (!file.type || !file.type.startsWith("image/")) return file;
  // Keep small files untouched
  if (file.size <= maxBytes) return file;

  try {
    const bitmapUrl = URL.createObjectURL(file);
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = bitmapUrl;
    });
    URL.revokeObjectURL(bitmapUrl);

    let { width, height } = img;
    if (width > maxDimension || height > maxDimension) {
      const scale = Math.min(maxDimension / width, maxDimension / height);
      width = Math.round(width * scale);
      height = Math.round(height * scale);
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(img, 0, 0, width, height);

    // Try high quality first, step down slightly if still above 8MB
    const outputType = file.type === "image/png" ? "image/jpeg" : file.type === "image/webp" ? "image/webp" : "image/jpeg";
    const ext = outputType === "image/webp" ? "webp" : "jpg";
    const baseName = file.name.replace(/\.[^.]+$/, "");

    let currentQuality = quality;
    let blob = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      blob = await new Promise((resolve) =>
        canvas.toBlob(resolve, outputType, currentQuality)
      );
      if (blob && blob.size <= 8.5 * 1024 * 1024) break;
      currentQuality = Math.max(0.6, currentQuality - 0.12);
    }

    if (!blob || blob.size >= file.size) return file;

    return new File([blob], `${baseName}.${ext}`, {
      type: outputType,
      lastModified: Date.now(),
    });
  } catch {
    return file;
  }
}

export async function optimizeImagesForUpload(files, options) {
  return Promise.all(
    Array.from(files || []).map((f) => optimizeImageForUpload(f, options))
  );
}
