import { withDeadline } from './deadline.js';

// JSON draft persistence turns a Blob into {}. Never send that object as an
// upload body or record a public URL before real image bytes are available.
const photoTypes = new Set(['image/webp', 'image/png', 'image/jpeg']);

export async function restoreSubmissionPhotoBlob(photo, fetchData = fetch) {
  if (photo.blob instanceof Blob && photo.blob.size > 0 && photoTypes.has(photo.blob.type)) return photo.blob;
  const type = typeof photo.dataUrl === 'string' && photo.dataUrl.match(/^data:(image\/\w+);base64,/)?.[1];
  if (photoTypes.has(type)) {
    const response = await fetchData(photo.dataUrl);
    if (response.ok) {
      const blob = await response.blob();
      if (blob.size > 0 && blob.type === type) return blob;
    }
  }
  throw new Error('This photo could not be restored. Please remove it and add it again.');
}

// Fresh photos came from the canvas encoder. Restored drafts may instead
// contain truncated bytes even when their data URL has a valid media type.
export async function prepareSubmissionPhoto(photo, number) {
  const message = `Photo ${number} could not be restored. Please remove it and add it again.`;
  try {
    const blob = await withDeadline(15000, message, async signal => {
      const bytes = await restoreSubmissionPhotoBlob(photo, url => fetch(url, { signal }));
      if (bytes === photo.blob) return bytes;
      const image = new Image();
      const url = URL.createObjectURL(bytes);
      try {
        image.src = url;
        await image.decode();
        return bytes;
      } finally {
        URL.revokeObjectURL(url);
      }
    });
    return { blob, name: photo.name, caption: photo.caption };
  } catch (cause) {
    throw new Error(message, { cause });
  }
}
