// The PHP shell (index.php) tells the app where it lives: "/aura_store/" on XAMPP, "/" in development.
const boot = (typeof window !== 'undefined' && window.__AURA__) || {};

export const BASE = boot.base || '/';
export const ROUTER_BASENAME = BASE.replace(/\/$/, '') || '/';
export const BOOT_USER = boot.user || null;

/** Absolute URL for a project-relative path such as "media/products/x/front-800.webp". */
export function asset(path) {
  if (!path) return '';
  if (/^(https?:)?\/\//.test(path) || path.startsWith('data:')) return path;
  return BASE + path.replace(/^\/+/, '');
}

/** "media/x-480.webp 480w, media/x-800.webp 800w" → same list with absolute URLs. */
export function assetSrcSet(srcSet) {
  if (!srcSet) return undefined;
  return srcSet
    .split(',')
    .map((part) => {
      const [url, w] = part.trim().split(/\s+/);
      return `${asset(url)} ${w}`;
    })
    .join(', ');
}
