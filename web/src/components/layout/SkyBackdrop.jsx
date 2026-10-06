import { asset } from '../../lib/env.js';

const S = 'public/images/swag/';

/** The teal night sky behind every page. On home the hero draws its own peaks, so these stay off. */
export default function SkyBackdrop({ peaks = true }) {
  return (
    <div className="sky" aria-hidden="true">
      <img className="sky-cloud sky-cloud--l" src={asset(`${S}cloud-a.webp`)} alt="" />
      <img className="sky-cloud sky-cloud--r" src={asset(`${S}cloud-b.webp`)} alt="" />
      {peaks && (
        <>
          <img className="sky-mtn sky-mtn--l" src={asset(`${S}mountain-a-band.webp`)} alt="" />
          <img className="sky-mtn sky-mtn--c" src={asset(`${S}mountain-b-band.webp`)} alt="" />
          <img className="sky-mtn sky-mtn--r" src={asset(`${S}mountain-a-band.webp`)} alt="" />
        </>
      )}
    </div>
  );
}
