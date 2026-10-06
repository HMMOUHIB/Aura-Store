import { useLayoutEffect, useRef, useState } from 'react';
import { asset, assetSrcSet } from '../../lib/env.js';
import { cx } from '../../lib/format.js';
import { Mark } from './index.jsx';

/**
 * Responsive image with a quiet placeholder and a fade-in once decoded.
 * `image` comes from the API: { src, srcSet, alt }. The frame keeps its aspect ratio, so nothing shifts.
 */
export function Img({ image, sizes = '(min-width: 1024px) 25vw, 50vw', ratio, className, imgClassName, priority, fit = 'cover', alt, onLoad }) {
  const [state, setState] = useState('loading');
  const ref = useRef(null);
  const src = image?.src;
  // an image already in the cache is shown at once (no fade), so page transitions never capture a blank frame
  useLayoutEffect(() => { if (ref.current?.complete && ref.current.naturalWidth) setState('loaded'); }, [src]);
  return (
    <span className={cx('img', `img--${fit}`, state === 'loaded' && 'is-loaded', className)} style={ratio ? { aspectRatio: ratio } : undefined}>
      {src && state !== 'error' ? (
        <img
          ref={ref}
          src={asset(src)}
          srcSet={assetSrcSet(image.srcSet)}
          sizes={image.srcSet ? sizes : undefined}
          alt={alt ?? image.alt ?? ''}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          fetchpriority={priority ? 'high' : undefined}
          className={imgClassName}
          onLoad={(e) => { setState('loaded'); onLoad?.(e); }}
          onError={() => setState('error')}
        />
      ) : (
        <span className="img-fallback" role={alt || image?.alt ? 'img' : undefined} aria-label={alt || image?.alt || undefined}>
          <Mark size={28} />
        </span>
      )}
    </span>
  );
}
