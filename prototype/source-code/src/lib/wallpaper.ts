import type { ArtworkItem } from '../../shared/catalog.ts';
import type { Language } from '../../shared/types.ts';

export const WALLPAPER_WIDTH = 1080;
export const WALLPAPER_HEIGHT = 1920;

async function loadImageFromUrl(url: string): Promise<HTMLImageElement> {
  // Fetch the local SVG text and create an object URL so drawing onto canvas never taints it
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error('Could not load artwork image.');
  }
  const svgText = await res.text();
  const svgBlob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
  const objectUrl = URL.createObjectURL(svgBlob);

  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not render artwork image.'));
    };
    img.src = objectUrl;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * Generates a 1080 x 1920 PNG phone wallpaper entirely in the browser for any museum artwork.
 */
export async function renderArtworkWallpaperBlob(
  artwork: ArtworkItem,
  lang: Language,
): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = WALLPAPER_WIDTH;
  canvas.height = WALLPAPER_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas is not available in this browser.');
  }

  // Deep museum teal background with subtle vertical gradient
  const grad = ctx.createLinearGradient(0, 0, 0, WALLPAPER_HEIGHT);
  grad.addColorStop(0, '#09525b');
  grad.addColorStop(0.55, '#0d6b76');
  grad.addColorStop(1, '#10282c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WALLPAPER_WIDTH, WALLPAPER_HEIGHT);

  // Thin warm frame accent
  ctx.strokeStyle = 'rgba(238, 246, 247, 0.22)';
  ctx.lineWidth = 4;
  drawRoundedRect(ctx, 48, 48, WALLPAPER_WIDTH - 96, WALLPAPER_HEIGHT - 96, 36);
  ctx.stroke();

  // Top museum header (below lock-screen clock space)
  ctx.fillStyle = '#eef6f7';
  ctx.textAlign = 'center';
  ctx.direction = lang === 'ar' ? 'rtl' : 'ltr';
  ctx.font = '600 34px Alexandria, system-ui, sans-serif';
  ctx.fillText(
    lang === 'ar' ? 'متحف الفنون' : 'ART MUSEUM',
    WALLPAPER_WIDTH / 2,
    460,
  );

  // White matte frame around artwork (4:3 aspect)
  const frameX = 88;
  const frameY = 530;
  const frameW = WALLPAPER_WIDTH - 176; // 904
  const frameH = Math.round((frameW * 3) / 4); // 678

  ctx.fillStyle = '#ffffff';
  drawRoundedRect(ctx, frameX - 20, frameY - 20, frameW + 40, frameH + 40, 28);
  ctx.fill();

  const img = await loadImageFromUrl(artwork.imageUrl);
  ctx.save();
  drawRoundedRect(ctx, frameX, frameY, frameW, frameH, 16);
  ctx.clip();
  ctx.drawImage(img, frameX, frameY, frameW, frameH);
  ctx.restore();

  // Accent bar below frame
  ctx.fillStyle = '#e8604a';
  drawRoundedRect(ctx, WALLPAPER_WIDTH / 2 - 56, frameY + frameH + 86, 112, 10, 5);
  ctx.fill();

  // Artwork title
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 54px Alexandria, system-ui, sans-serif';
  ctx.fillText(artwork.title[lang], WALLPAPER_WIDTH / 2, frameY + frameH + 178, WALLPAPER_WIDTH - 160);

  // Subtitle / tagline
  ctx.fillStyle = 'rgba(238, 246, 247, 0.85)';
  ctx.font = '400 32px Alexandria, system-ui, sans-serif';
  ctx.fillText(
    lang === 'ar' ? 'شاهد. العب. شارك.' : 'See it. Play it. Share it.',
    WALLPAPER_WIDTH / 2,
    frameY + frameH + 246,
  );

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Could not export PNG wallpaper.'));
        return;
      }
      resolve(blob);
    }, 'image/png');
  });
}

export async function downloadArtworkWallpaper(
  artwork: ArtworkItem,
  lang: Language,
): Promise<void> {
  const blob = await renderArtworkWallpaperBlob(artwork, lang);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `art-museum-${artwork.id}-1080x1920.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
