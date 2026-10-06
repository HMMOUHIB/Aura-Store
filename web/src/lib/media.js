/**
 * Image entry for a path: a single file ("….jpg") is used as is; a rendered set without an
 * extension expands to its -480/-800/-1200 WebP sources.
 */
export const responsive = (base, alt = '') => (/\.(jpe?g|png|webp|avif)$/i.test(base)
  ? { src: base, srcSet: null, alt }
  : { src: `${base}-800.webp`, srcSet: `${base}-480.webp 480w, ${base}-800.webp 800w, ${base}-1200.webp 1200w`, alt });
