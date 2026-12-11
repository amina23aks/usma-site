import { MAX_IMAGE_EDGE, MAX_SOURCE_BYTES, MAX_UPLOAD_BYTES } from "./types";

export async function preparePhoto(file: File, maximumEdge = MAX_IMAGE_EDGE) {
  if (!Number.isInteger(maximumEdge) || maximumEdge < 64 || maximumEdge > MAX_IMAGE_EDGE) throw new Error("Dimension de préparation invalide.");
  if (!file.size || file.size > MAX_SOURCE_BYTES) {
    throw new Error("Choisissez une photo de 20 Mo maximum avant préparation.");
  }
  const header = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const jpeg = header[0] === 255 && header[1] === 216 && header[2] === 255;
  const png = [137, 80, 78, 71, 13, 10, 26, 10].every((byte, index) => header[index] === byte);
  const webp = String.fromCharCode(...header.slice(0, 4)) === "RIFF" && String.fromCharCode(...header.slice(8, 12)) === "WEBP";
  if ((!jpeg && !png && !webp) || !["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Utilisez une photo JPG, PNG ou WebP. Les SVG, GIF et documents ne sont pas acceptés.");
  }
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => {
    throw new Error("Cette image ne peut pas être lue. Essayez une autre photo JPG, PNG ou WebP.");
  });
  try {
    if (!bitmap.width || !bitmap.height || bitmap.width * bitmap.height > 48000000) {
      throw new Error("La photo doit contenir au maximum 48 mégapixels avant préparation.");
    }
    const ratio = Math.min(1, maximumEdge / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * ratio));
    canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("La préparation de la photo est indisponible dans ce navigateur.");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const encode = (quality: number) => new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Impossible de préparer cette photo.")), "image/webp", quality);
    });
    let blob = await encode(0.84);
    if (blob.size > MAX_UPLOAD_BYTES) blob = await encode(0.7);
    if (!blob.size || blob.size > MAX_UPLOAD_BYTES) {
      throw new Error("La photo reste trop volumineuse. Choisissez un fichier plus petit ; la limite après préparation est de 5 Mo.");
    }
    const extension = blob.type === "image/webp" ? "webp" : blob.type === "image/png" ? "png" : "jpg";
    const name = file.name.replace(/\.[^.]+$/, "").replace(/[\x00-\x1f\x7f/\\]/g, "-").slice(0, 100) || "photo";
    return { blob, name: `${name}.${extension}`, width: canvas.width, height: canvas.height, preview: URL.createObjectURL(blob) };
  } finally { bitmap.close(); }
}
