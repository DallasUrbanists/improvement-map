function readDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reader.onabort = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(blob);
  });
}

export async function resizeImage(file, maxWidth = 1920, maxHeight = 1080, quality = 0.82) {
  const url = URL.createObjectURL(file);
  const img = new Image();
  const canvas = document.createElement('canvas');
  let timer;
  try {
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('Image processing timed out')), 30000);
    });
    img.src = url;
    await Promise.race([img.decode(), timeout]);
    if (!img.naturalWidth || !img.naturalHeight) throw new Error('Empty image');
    const scale = Math.min(1, maxWidth / img.naturalWidth, maxHeight / img.naturalHeight);
    const width = canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    ctx.drawImage(img, 0, 0, width, height);

    // Browsers without WebP encoding may return PNG. Preserve the actual MIME
    // type and persist the exact same bytes that will be sent on upload.
    const encoded = new Promise(resolve => canvas.toBlob(resolve, 'image/webp', quality));
    const blob = await Promise.race([encoded, timeout]);
    if (!blob?.size) throw new Error('Canvas image conversion failed');
    const dataUrl = await Promise.race([readDataUrl(blob), timeout]);
    return { blob, width, height, dataUrl, name: file.name };
  } finally {
    clearTimeout(timer);
    URL.revokeObjectURL(url);
    canvas.width = canvas.height = 0;
  }
}
