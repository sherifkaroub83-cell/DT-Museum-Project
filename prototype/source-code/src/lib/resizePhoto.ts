import { MAX_PHOTO_BASE64_LENGTH } from '../../shared/artistPhotos.ts';

const LONGEST_SIDE = 800;

/**
 * Makes a small JPEG copy in the browser. Hidden details of the original file,
 * such as the place where it was taken, are not copied.
 */
export async function resizePhoto(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    for (const [side, quality] of [
      [LONGEST_SIDE, 0.82],
      [LONGEST_SIDE, 0.65],
      [560, 0.65],
      [400, 0.6],
    ]) {
      const scale = Math.min(1, side / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext('2d');
      if (!context) break;
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const base64 = canvas.toDataURL('image/jpeg', quality).split(',')[1] ?? '';
      if (base64 && base64.length <= MAX_PHOTO_BASE64_LENGTH) return base64;
    }
    throw new Error('Photo too large');
  } finally {
    URL.revokeObjectURL(url);
  }
}
