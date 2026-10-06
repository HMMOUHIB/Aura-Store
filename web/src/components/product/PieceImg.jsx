import { Img } from '../ui/Img.jsx';
import { asset } from '../../lib/env.js';
import { cx } from '../../lib/format.js';

/**
 * How a piece is shown across the store: the model standing on a grey tile (a close-up portrait fills it).
 * Pieces without a cut-out (older uploads) fall back to their first photograph.
 */
export function PieceImg({ product, ratio = '4 / 5', sizes, className, priority }) {
  if (product?.cutout) {
    return (
      <span className={cx('piece-tile', className)} style={{ aspectRatio: ratio }}>
        <img className={product.cutout.fit === 'fill' ? 'is-fill' : undefined} src={asset(product.cutout.src)} alt={product.cutout.alt || product.name} loading={priority ? 'eager' : 'lazy'} decoding="async" />
      </span>
    );
  }
  return product?.images?.[0] ? <Img image={product.images[0]} ratio={ratio} sizes={sizes} priority={priority} className={className} /> : null;
}
