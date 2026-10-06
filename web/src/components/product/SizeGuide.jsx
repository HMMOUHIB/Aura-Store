import { Dialog } from '../ui/Overlay.jsx';
import { Segmented } from '../ui/index.jsx';
import { useState } from 'react';

// Garment measurements in centimetres, taken flat. Longline and cropped styles note the difference on their product page.
export const SIZE_TABLES = {
  tops: {
    title: 'Hoodies & T-shirts',
    cols: ['Chest width', 'Body length', 'Sleeve'],
    rows: { XS: [55, 68, 60], S: [58, 70, 61.5], M: [61, 72, 63], L: [64, 74, 64.5], XL: [67, 76, 66] },
  },
  outerwear: {
    title: 'Jackets',
    cols: ['Chest width', 'Back length', 'Sleeve'],
    rows: { XS: [59, 70, 61], S: [62, 72, 62.5], M: [65, 74, 64], L: [68, 76, 65.5], XL: [71, 78, 67] },
  },
  pants: {
    title: 'Pants',
    cols: ['Waist', 'Inseam', 'Leg opening'],
    rows: { XS: [72, 78, 22], S: [76, 79, 23], M: [80, 80, 24], L: [84, 81, 25], XL: [88, 82, 26] },
  },
};

export const tableFor = (category) => (category === 'jackets' ? 'outerwear' : category === 'pants' ? 'pants' : 'tops');

export function SizeTable({ kind, highlight }) {
  const t = SIZE_TABLES[kind];
  return (
    <div className="size-table-wrap">
      <table className="size-table">
        <caption className="sr-only">{t.title} measurements in centimetres</caption>
        <thead><tr><th scope="col">Size</th>{t.cols.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
        <tbody>
          {Object.entries(t.rows).map(([size, vals]) => (
            <tr key={size} className={size === highlight ? 'is-on' : undefined}>
              <th scope="row">{size}</th>
              {vals.map((v, i) => <td key={i} className="num">{v}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function SizeGuide({ open, onClose, category, fit, selected }) {
  const [kind, setKind] = useState(tableFor(category));
  return (
    <Dialog open={open} onClose={onClose} title="Size guide" description="Garment measurements in centimetres, measured flat." size="md">
      <div className="size-guide">
        <Segmented
          label="Garment type"
          value={kind}
          onChange={setKind}
          options={[{ value: 'tops', label: 'Tops' }, { value: 'outerwear', label: 'Jackets' }, { value: 'pants', label: 'Pants' }]}
          size="sm"
        />
        {fit && <p className="size-guide-fit body-sm"><span className="meta">This piece</span> {fit}</p>}
        <SizeTable kind={kind} highlight={selected} />
        <div className="size-guide-how body-sm muted">
          <p><b>Chest width:</b> lay the garment flat and measure straight across, 2 cm below the armholes.</p>
          <p><b>Length:</b> from the highest point of the shoulder to the hem.</p>
          <p><b>Between two sizes?</b> Take the smaller one for a closer fit, the larger for the intended drape.</p>
        </div>
      </div>
    </Dialog>
  );
}
