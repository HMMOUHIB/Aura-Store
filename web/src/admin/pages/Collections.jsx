import { useState } from 'react';
import { m } from 'motion/react';
import { Pencil, ExternalLink, Plus } from 'lucide-react';
import { useAdmin, useAdminAction } from '../api.js';
import { PageHead } from '../components.jsx';
import { Badge, Button, ErrorState, Field, Input, Select, Skeleton, Textarea } from '../../components/ui/index.jsx';
import { Dialog } from '../../components/ui/Overlay.jsx';
import { Img } from '../../components/ui/Img.jsx';
import { asset } from '../../lib/env.js';
import { money, number, dateShort } from '../../lib/format.js';
import { ease } from '../../motion/tokens.js';

function CollectionForm({ initial, onClose }) {
  const [f, setF] = useState(initial);
  const save = useAdminAction('collection_save', { success: initial.id ? 'Collection updated' : 'Collection created', onSuccess: onClose });
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  return (
    <Dialog open onClose={onClose} title={initial.id ? `Edit ${initial.name}` : 'New collection'} size="md"
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="accent" loading={save.isPending} onClick={() => save.mutate(f)}>{initial.id ? 'Save' : 'Create'}</Button></>}>
      <div className="stack" style={{ '--stack': '16px' }}>
        <Field label="Name" htmlFor="cl-n"><Input id="cl-n" value={f.name} onChange={set('name')} data-autofocus /></Field>
        <Field label="Tagline" htmlFor="cl-t" hint="One line, shown under the name across the store."><Input id="cl-t" value={f.tagline || ''} onChange={set('tagline')} /></Field>
        <Field label="Description" htmlFor="cl-d"><Textarea id="cl-d" value={f.description || ''} onChange={set('description')} rows={4} /></Field>
        <div className="cc-form-row">
          <Field label="Accent" htmlFor="cl-a" hint="Glow and markers for this collection."><span className="row"><input id="cl-a" type="color" value={f.accent || '#8b6cff'} onChange={set('accent')} /><Input value={f.accent || ''} onChange={set('accent')} aria-label="Accent hex" /></span></Field>
          <Field label="Visibility" htmlFor="cl-s"><Select id="cl-s" value={f.status} onChange={set('status')}><option value="active">Visible</option><option value="hidden">Hidden</option></Select></Field>
        </div>
        <Field label="Order" htmlFor="cl-o" hint="Lower comes first in menus and on the homepage."><Input id="cl-o" type="number" value={f.sort} onChange={set('sort')} /></Field>
      </div>
    </Dialog>
  );
}

export default function Collections() {
  const q = useAdmin('collections');
  const [edit, setEdit] = useState(null);
  const list = q.data?.collections || [];
  const total = list.reduce((s, c) => s + c.revenue, 0) || 1;
  if (q.isError && !q.data) return <ErrorState error={q.error} onRetry={q.refetch} />;
  return (
    <div className="cc-page">
      <PageHead kicker="Catalog" title="Collections" sub="Lifetime revenue per collection, cancelled orders excluded.">
        <Button variant="accent" icon={<Plus size={15} />} onClick={() => setEdit({ id: 0, name: '', tagline: '', description: '', accent: '#8b6cff', status: 'active', sort: list.length })}>New collection</Button>
      </PageHead>
      {q.isLoading ? <Skeleton style={{ height: 300 }} /> : (
        <div className="cc-cols">
          {list.map((c, i) => (
            <m.article key={c.slug} className="cc-card cc-col" style={{ '--c-accent': c.accent }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: ease.out, delay: i * 0.06 }}>
              <div className="cc-col-media"><Img image={c.cover} ratio="16 / 9" sizes="(min-width: 1200px) 30vw, 90vw" /><span className="cc-col-num meta">{c.number}</span></div>
              <div className="cc-col-body">
                <div className="spread"><h2 className="h3">{c.name}</h2>{c.status === 'hidden' ? <Badge>Hidden</Badge> : <Badge tone="ok" dot>Visible</Badge>}</div>
                <p className="body-sm muted">{c.tagline}</p>
                <dl className="cc-promo-stats">
                  <div><dt className="meta">Revenue</dt><dd className="num">{money(Math.round(c.revenue))}</dd></div>
                  <div><dt className="meta">Units</dt><dd className="num">{number(c.units)}</dd></div>
                  <div><dt className="meta">Pieces</dt><dd className="num">{c.productCount}</dd></div>
                </dl>
                <div className="cc-col-share" aria-label={`${Math.round((c.revenue / total) * 100)}% of all collection revenue`}><span style={{ transform: `scaleX(${c.revenue / total})` }} /></div>
                <footer className="spread">
                  <span className="meta dim">Released {c.releasedAt ? dateShort(c.releasedAt) : '—'}</span>
                  <span className="row" style={{ gap: 4 }}>
                    <a className="icon-btn" href={asset(`collections/${c.slug}`)} target="_blank" rel="noreferrer" aria-label={`View ${c.name} in the store`}><ExternalLink size={15} /></a>
                    <button type="button" className="icon-btn" aria-label={`Edit ${c.name}`} onClick={() => setEdit(c)}><Pencil size={15} /></button>
                  </span>
                </footer>
              </div>
            </m.article>
          ))}
        </div>
      )}
      {edit && <CollectionForm initial={edit} onClose={() => setEdit(null)} />}
    </div>
  );
}
