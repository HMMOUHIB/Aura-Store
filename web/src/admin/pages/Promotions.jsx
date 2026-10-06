import { useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { m } from 'motion/react';
import { useAdmin, useAdminAction } from '../api.js';
import { PageHead, Confirm } from '../components.jsx';
import { Badge, Button, Checkbox, EmptyState, ErrorState, Field, Input, Segmented, Skeleton, Switch } from '../../components/ui/index.jsx';
import { Dialog } from '../../components/ui/Overlay.jsx';
import { money, number, dateShort } from '../../lib/format.js';
import { ease } from '../../motion/tokens.js';

const STATE_TONE = { live: 'ok', scheduled: 'info', expired: 'default', paused: 'warn', 'used up': 'default' };
const toLocal = (s) => (s ? s.replace(' ', 'T').slice(0, 16) : '');
const BLANK = { id: 0, code: '', description: '', type: 'percent', value: '', minSubtotal: '', startsAt: '', endsAt: '', usageLimit: '', newCustomersOnly: false, active: true };

function PromoForm({ initial, onClose }) {
  const [f, setF] = useState(initial);
  const [err, setErr] = useState({});
  const save = useAdminAction('promo_save', { success: initial.id ? 'Code updated' : 'Code created', onSuccess: onClose });
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e?.target ? e.target.value : e }));
  return (
    <Dialog open onClose={onClose} title={initial.id ? `Edit ${initial.code}` : 'New promotion code'} size="md"
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="accent" loading={save.isPending}
        onClick={() => save.mutate(f, { onError: (e) => e.field && setErr({ [e.field]: e.message }) })}>{initial.id ? 'Save' : 'Create code'}</Button></>}>
      <div className="stack" style={{ '--stack': '16px' }}>
        <div className="cc-form-row">
          <Field label="Code" htmlFor="pr-code" error={err.code} hint="Letters, numbers and dashes."><Input id="pr-code" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase() })} invalid={!!err.code} data-autofocus /></Field>
          <Field label="Discount" htmlFor="pr-val" error={err.value}>
            <span className="row"><Segmented size="sm" label="Type" value={f.type} onChange={set('type')} options={[{ value: 'percent', label: '%' }, { value: 'fixed', label: '€' }]} />
              <Input id="pr-val" type="number" min="0" value={f.value} onChange={set('value')} invalid={!!err.value} /></span>
          </Field>
        </div>
        <Field label="Description" htmlFor="pr-desc" optional hint="Shown to the customer at checkout."><Input id="pr-desc" value={f.description || ''} onChange={set('description')} /></Field>
        <div className="cc-form-row">
          <Field label="Minimum order (€)" htmlFor="pr-min" optional><Input id="pr-min" type="number" min="0" value={f.minSubtotal} onChange={set('minSubtotal')} /></Field>
          <Field label="Use limit" htmlFor="pr-lim" optional hint="Total uses across all customers."><Input id="pr-lim" type="number" min="1" value={f.usageLimit ?? ''} onChange={set('usageLimit')} /></Field>
        </div>
        <div className="cc-form-row">
          <Field label="Starts" htmlFor="pr-s" optional><Input id="pr-s" type="datetime-local" value={toLocal(f.startsAt)} onChange={set('startsAt')} /></Field>
          <Field label="Ends" htmlFor="pr-e" optional><Input id="pr-e" type="datetime-local" value={toLocal(f.endsAt)} onChange={set('endsAt')} /></Field>
        </div>
        <Checkbox label="First order only" checked={!!f.newCustomersOnly} onChange={(e) => setF({ ...f, newCustomersOnly: e.target.checked })} />
        <label className="ftoggle"><span>Active</span><Switch checked={!!f.active} onChange={(v) => setF({ ...f, active: v })} label="Active" /></label>
      </div>
    </Dialog>
  );
}

export default function Promotions() {
  const q = useAdmin('promotions');
  const [edit, setEdit] = useState(null);
  const [del, setDel] = useState(null);
  const toggle = useAdminAction('promo_toggle', { success: 'Updated' });
  const remove = useAdminAction('promo_delete', { success: (r) => (/paused/.test(r.message) ? 'Paused' : 'Deleted'), onSuccess: () => setDel(null) });
  const list = q.data?.promotions || [];
  if (q.isError && !q.data) return <ErrorState error={q.error} onRetry={q.refetch} />;

  return (
    <div className="cc-page">
      <PageHead kicker="Marketing" title="Promotions" sub={q.data ? `${list.filter((p) => p.state === 'live').length} codes live · ${number(list.reduce((s, p) => s + p.uses, 0))} orders used a code` : ' '}>
        <Button variant="accent" icon={<Plus size={15} />} onClick={() => setEdit(BLANK)}>New code</Button>
      </PageHead>
      {q.isLoading ? <Skeleton style={{ height: 260 }} /> : list.length === 0 ? (
        <EmptyState title="No promotion codes yet" action={<Button onClick={() => setEdit(BLANK)}>Create the first code</Button>}>Codes can be a percentage or a fixed amount, limited in time, in uses or to first orders.</EmptyState>
      ) : (
        <div className="cc-promos">
          {list.map((p, i) => (
            <m.article key={p.id} className="cc-card cc-promo" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: ease.out, delay: i * 0.05 }}>
              <header className="spread">
                <code className="cc-promo-code">{p.code}</code>
                <Badge tone={STATE_TONE[p.state]} dot>{p.state}</Badge>
              </header>
              <p className="cc-promo-value">{p.type === 'percent' ? `${number(p.value)}% off` : `${money(p.value)} off`}</p>
              <p className="body-sm muted">{p.description || 'No description'}</p>
              <ul className="cc-promo-rules body-sm">
                {p.minSubtotal > 0 && <li>Orders over {money(p.minSubtotal)}</li>}
                {p.newCustomersOnly && <li>First order only</li>}
                {p.usageLimit && <li>Up to {number(p.usageLimit)} uses</li>}
                {(p.startsAt || p.endsAt) && <li>{p.startsAt ? dateShort(p.startsAt) : 'Now'} → {p.endsAt ? dateShort(p.endsAt) : 'no end'}</li>}
              </ul>
              <dl className="cc-promo-stats">
                <div><dt className="meta">Orders</dt><dd className="num">{number(p.uses)}</dd></div>
                <div><dt className="meta">Revenue</dt><dd className="num">{money(Math.round(p.revenue))}</dd></div>
                <div><dt className="meta">Discount</dt><dd className="num">{money(Math.round(p.discountTotal))}</dd></div>
              </dl>
              <footer className="cc-promo-foot">
                <label className="ftoggle"><span className="body-sm">{p.active ? 'Active' : 'Paused'}</span><Switch checked={p.active} onChange={() => toggle.mutate({ id: p.id })} label={`${p.code} active`} /></label>
                <span className="row" style={{ gap: 4 }}>
                  <button type="button" className="icon-btn" aria-label={`Edit ${p.code}`} onClick={() => setEdit(p)}><Pencil size={15} /></button>
                  <button type="button" className="icon-btn" aria-label={`Delete ${p.code}`} onClick={() => setDel(p)}><Trash2 size={15} /></button>
                </span>
              </footer>
            </m.article>
          ))}
        </div>
      )}
      {edit && <PromoForm initial={edit} onClose={() => setEdit(null)} />}
      <Confirm open={!!del} onClose={() => setDel(null)} title={`Delete ${del?.code}?`} confirmLabel="Delete" busy={remove.isPending} onConfirm={() => remove.mutate({ id: del.id })}>
        {del?.uses ? 'It has been used on orders, so it will be paused instead and kept for your reports.' : 'It has never been used and will be removed.'}
      </Confirm>
    </div>
  );
}
