export type ShareResult = 'shared' | 'copied' | 'cancelled' | 'failed';

/**
 * Uses the phone's native Web Share sheet when available.
 * Otherwise copies the URL to the clipboard so the caller can show "Link copied".
 */
export async function shareOrCopyUrl(options: {
  title: string;
  text?: string;
  url: string;
}): Promise<ShareResult> {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: options.title,
        text: options.text,
        url: options.url,
      });
      return 'shared';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return 'cancelled';
      }
      // Fall through to clipboard copy if share API is blocked in an iframe or unsupported
    }
  }

  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(options.url);
      return 'copied';
    }
  } catch {
    // Fall through to legacy textarea copy
  }

  try {
    if (typeof document !== 'undefined') {
      const input = document.createElement('textarea');
      input.value = options.url;
      input.setAttribute('readonly', '');
      input.style.position = 'fixed';
      input.style.opacity = '0';
      document.body.appendChild(input);
      input.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(input);
      return ok ? 'copied' : 'failed';
    }
  } catch {
    // Ignore
  }

  return 'failed';
}
