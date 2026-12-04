/**
 * Client-side image compression for blog uploads (Part 4 of the guide):
 * shrink the image and re-encode it before uploading, targeting under 300 KB.
 * Only JPG / PNG / WEBP are accepted; output is WEBP (fallback JPEG).
 */

export const BLOG_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const BLOG_IMAGE_ACCEPT = BLOG_IMAGE_TYPES.join(",");
export const BLOG_IMAGE_MAX_KB = 300;
export const COVER_MAX_WIDTH = 1200;
export const COVER_MAX_HEIGHT = 630;

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read that image."));
    };
    img.src = url;
  });
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), type, quality));
}

/**
 * Compress an image File/Blob.
 * @returns {Promise<{file: Blob, width: number, height: number, originalBytes: number, bytes: number}>}
 */
export async function compressImage(file, options = {}) {
  const { maxWidth = 1600, maxHeight = 1600, targetBytes = BLOG_IMAGE_MAX_KB * 1024, type } = options;

  const originalBytes = file.size || 0;
  let img;
  try {
    img = await loadImage(file);
  } catch {
    // Could not decode locally; return the original file untouched.
    return { file, width: 0, height: 0, originalBytes, bytes: originalBytes };
  }

  const naturalW = img.naturalWidth || img.width;
  const naturalH = img.naturalHeight || img.height;
  let width = naturalW;
  let height = naturalH;
  const scale = Math.min(1, maxWidth / width, maxHeight / height);
  width = Math.max(1, Math.round(width * scale));
  height = Math.max(1, Math.round(height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return { file, width: naturalW, height: naturalH, originalBytes, bytes: originalBytes };
  // White background so transparent PNGs don't turn black in JPEG.
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  const outputType = type || (canvas.toDataURL("image/webp").startsWith("data:image/webp") ? "image/webp" : "image/jpeg");
  const extension = outputType === "image/webp" ? ".webp" : ".jpg";

  let quality = 0.85;
  let blob = await canvasToBlob(canvas, outputType, quality);
  // Reduce quality until under target (down to a floor), then shrink dimensions.
  while (blob && blob.size > targetBytes && quality > 0.4) {
    quality -= 0.1;
    blob = await canvasToBlob(canvas, outputType, quality);
  }
  while (blob && blob.size > targetBytes && width > 400 && height > 400) {
    width = Math.round(width * 0.85);
    height = Math.round(height * 0.85);
    canvas.width = width;
    canvas.height = height;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    blob = await canvasToBlob(canvas, outputType, quality);
  }

  if (!blob) return { file, width: naturalW, height: naturalH, originalBytes, bytes: originalBytes };

  const name = (file.name || "image").replace(/\.[^.]+$/, "") + extension;
  const out = new File([blob], name, { type: outputType });
  return { file: out, width, height, originalBytes, bytes: blob.size };
}
