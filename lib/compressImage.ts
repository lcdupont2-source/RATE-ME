// COMPRESSION D'IMAGE OPTIMISEE : 840 px max, WebP adaptatif (~40-100 Ko par portrait)
async function loadHtmlImage(file: File): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  try {
    return await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Compression impossible'));
      img.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function compressImage(
  file: File,
  maxSize = 840,
  quality = 0.78,
  targetMaxBytes = 120 * 1024
): Promise<{ blob: Blob; extension: string }> {
  const canvas = document.createElement('canvas');

  let bitmap: ImageBitmap | null = null;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    bitmap = null;
  }

  if (bitmap) {
    try {
      const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
      const width = Math.round(bitmap.width * scale);
      const height = Math.round(bitmap.height * scale);

      canvas.width = width;
      canvas.height = height;

      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Compression impossible');

      ctx.drawImage(bitmap, 0, 0, width, height);
    } finally {
      bitmap.close();
    }
  } else {
    const img = await loadHtmlImage(file);
    const scale = Math.min(1, maxSize / Math.max(img.naturalWidth, img.naturalHeight));
    const width = Math.round(img.naturalWidth * scale);
    const height = Math.round(img.naturalHeight * scale);

    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Compression impossible');

    ctx.drawImage(img, 0, 0, width, height);
  }

  const toBlob = (type: string, q: number) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, q));

  try {
    let mimeType = 'image/webp';
    let extension = 'webp';
    let blob = await toBlob(mimeType, quality);

    if (!blob || blob.type !== 'image/webp') {
      mimeType = 'image/jpeg';
      extension = 'jpg';
      blob = await toBlob(mimeType, quality);
    }

    // Si l'image depasse encore 120 Ko, on reduit legerement la qualite (imperceptible sur mobile)
    if (blob && blob.size > targetMaxBytes) {
      const lighter = await toBlob(mimeType, Math.max(0.62, quality - 0.12));
      if (lighter && lighter.size < blob.size) {
        blob = lighter;
      }
    }

    if (!blob) throw new Error('Compression impossible');

    return { blob, extension };
  } finally {
    // Libère immédiatement le buffer RGBA du canvas sur les téléphones à faible RAM
    canvas.width = 0;
    canvas.height = 0;
  }
}
