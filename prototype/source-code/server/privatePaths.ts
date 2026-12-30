import { posix } from 'node:path';

/**
 * In preview, the development server can serve any project file by its path.
 * These files hold the game answers, staff emails and build notes, so visitors must never get them.
 */
export function isPrivateProjectPath(rawUrl: string): boolean {
  let path = rawUrl.split(/[?#]/)[0];
  for (let i = 0; i < 3; i++) {
    try {
      const decoded = decodeURIComponent(path);
      if (decoded === path) break;
      path = decoded;
    } catch {
      return true;
    }
  }
  path = posix.normalize(path.replace(/\\/g, '/')).toLowerCase();
  if (path.startsWith('/api/')) return false;
  if (path.includes('/node_modules/')) return false;
  return (
    /(^|\/)server(\/|\.ts$)/.test(path) ||
    /(^|\/)__tests__(\/|$)/.test(path) ||
    /(^|\/)assets\/aistudio(\/|$)/.test(path) ||
    /(^|\/)\.(env|aistudio|git)/.test(path) ||
    /\/(firebase-blueprint\.json|firestore\.rules|package\.json|bun\.lock|readme\.md)$/.test(path)
  );
}
