import { useEffect, useState } from 'react';
import { Download, Send, Database, Mail, ShieldCheck, Trash2, RefreshCw } from 'lucide-react';
import { useAdmin, useAdminAction } from '../api.js';
import { PageHead, Confirm } from '../components.jsx';
import { Badge, Button, ErrorState, Field, Input, Skeleton, Textarea } from '../../components/ui/index.jsx';
import { post } from '../../lib/api.js';
import { useUI } from '../../state/ui.jsx';
import { number, dateTime, timeAgo, initials } from '../../lib/format.js';

export default function Settings() {
  const q = useAdmin('settings');
  const activity = useAdmin('activity');
  const ui = useUI();
  const d = q.data;
  const [store, setStore] = useState(null);
  const [bTitle, setBTitle] = useState('');
  const [bText, setBText] = useState('');
  const [confirm, setConfirm] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [allActivity, setAllActivity] = useState(false);

  useEffect(() => {
    if (d && !store) setStore({ shipping_fee: d.settings.shipping_fee, free_shipping_threshold: d.settings.free_shipping_threshold, low_stock_threshold: d.settings.low_stock_threshold, store_email: d.settings.store_email });
  }, [d, store]);
  useEffect(() => { if (window.location.hash === '#demo') setTimeout(() => document.getElementById('demo')?.scrollIntoView({ behavior: 'smooth' }), 300); }, []);

  const saveStore = useAdminAction('settings_save', { success: 'Settings saved', invalidate: ['admin', 'session'] });
  const broadcast = useAdminAction('broadcast', { success: 'Message sent to everyone', onSuccess: () => { setBTitle(''); setBText(''); } });
  const demoLoad = useAdminAction('demo_load', { success: (r) => `Demo store loaded: ${number(r.result.orders)} orders, ${number(r.result.customers)} customers`, onSuccess: () => setConfirm(null) });
  const demoRemove = useAdminAction('demo_remove', { success: 'Demo data removed', onSuccess: () => setConfirm(null) });

  const exportData = async () => {
    setExporting(true);
    try {
      const r = await post('admin.php', { action: 'export' });
      const blob = new Blob([JSON.stringify(r.export, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `aura-store-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    } catch (e) {
      ui.toast({ title: 'Export failed', message: e.message, tone: 'error' });
    } finally {
      setExporting(false);
    }
  };

  if (q.isError && !d) return <ErrorState error={q.error} onRetry={q.refetch} />;
  if (!d || !store) return <div className="cc-page"><Skeleton style={{ height: 420 }} /></div>;
  const demo = d.demo;

  return (
    <div className="cc-page">
      <PageHead kicker="Store" title="Settings" />
      <div className="cc-settings">
        <section className="cc-card cc-form-card">
          <h2 className="chart-title">Shipping &amp; stock</h2>
          <div className="cc-form-row">
            <Field label="Shipping fee (€)" htmlFor="st-fee"><Input id="st-fee" type="number" min="0" step="0.5" value={store.shipping_fee} onChange={(e) => setStore({ ...store, shipping_fee: e.target.value })} /></Field>
            <Field label="Free shipping from (€)" htmlFor="st-free"><Input id="st-free" type="number" min="0" step="1" value={store.free_shipping_threshold} onChange={(e) => setStore({ ...store, free_shipping_threshold: e.target.value })} /></Field>
          </div>
          <div className="cc-form-row">
            <Field label="Low-stock line" htmlFor="st-low" hint="Pieces at or below this count are flagged."><Input id="st-low" type="number" min="0" value={store.low_stock_threshold} onChange={(e) => setStore({ ...store, low_stock_threshold: e.target.value })} /></Field>
            <Field label="Store email" htmlFor="st-mail" hint="Shown to customers for returns."><Input id="st-mail" type="email" value={store.store_email} onChange={(e) => setStore({ ...store, store_email: e.target.value })} /></Field>
          </div>
          <div><Button variant="accent" loading={saveStore.isPending} onClick={() => saveStore.mutate(store)}>Save</Button></div>
        </section>

        <section className="cc-card cc-form-card">
          <h2 className="chart-title"><ShieldCheck size={16} /> Manager</h2>
          <ul className="cc-team">
            {d.team.map((t) => (
              <li key={t.id}>
                <span className="avatar avatar--sm" aria-hidden="true">{initials(t.name)}</span>
                <span className="grow cc-two-line"><b>{t.name}{t.id === d.me.id && <span className="dim"> · you</span>}</b><span className="meta dim cc-email">{t.email} · last seen {t.last_login_at ? timeAgo(t.last_login_at) : 'never'}</span></span>
                <Badge tone="accent">Manager</Badge>
              </li>
            ))}
          </ul>
          <p className="body-sm muted">Aura Store has one manager. Every other account is a buyer and only sees the store. The manager is set by <code>STORE_MANAGER_EMAIL</code> in <code>.env</code>.</p>
        </section>

        <section className="cc-card cc-form-card">
          <h2 className="chart-title"><Send size={16} /> Message every customer</h2>
          <p className="body-sm muted">Lands in every customer’s inbox on the site, including people who sign up later today.</p>
          <Field label="Title" htmlFor="st-bt"><Input id="st-bt" value={bTitle} onChange={(e) => setBTitle(e.target.value)} maxLength={180} placeholder="Drop 05 lands Friday at 18:00" /></Field>
          <Field label="Message" htmlFor="st-bm"><Textarea id="st-bm" value={bText} onChange={(e) => setBText(e.target.value)} rows={4} /></Field>
          <div><Button variant="ghost" disabled={!bTitle.trim() || !bText.trim()} onClick={() => setConfirm('broadcast')}>Send to everyone</Button></div>
        </section>

        <section className="cc-card cc-form-card" id="demo">
          <h2 className="chart-title"><Database size={16} /> Demo data</h2>
          {demo.active ? (
            <>
              <p className="body-sm">This store is showing a replay of a year of trading: <b>{number(demo.products)}</b> catalog pieces, <b>{number(demo.customers)}</b> fictional customers, <b>{number(demo.orders)}</b> orders and <b>{number(demo.reviews)}</b> reviews{demo.loadedAt ? `, loaded ${timeAgo(demo.loadedAt)}` : ''}.</p>
              <p className="body-sm muted">Every demo row is flagged, so removing it leaves your real accounts, products and orders exactly as they are.</p>
            </>
          ) : <p className="body-sm muted">No demo data is loaded. Loading it adds the Aura catalog plus a year of fictional customers, orders, reviews and traffic, all clearly flagged.</p>}
          <div className="row" style={{ flexWrap: 'wrap' }}>
            <Button variant="ghost" icon={<RefreshCw size={14} />} onClick={() => setConfirm('load')}>{demo.active ? 'Reload (refresh dates)' : 'Load demo data'}</Button>
            {demo.active && <Button variant="danger" icon={<Trash2 size={14} />} onClick={() => setConfirm('remove')}>Remove demo data</Button>}
          </div>
        </section>

        <section className="cc-card cc-form-card">
          <h2 className="chart-title"><Mail size={16} /> Email &amp; data</h2>
          <p className="body-sm">{d.mailEnabled ? <><Badge tone="ok" dot>On</Badge> Verification and reset codes are sent by email.</> : <><Badge tone="warn" dot>Off</Badge> No SMTP account is configured in <code>.env</code>: new accounts are created without a code and password reset by email is unavailable.</>}</p>
          <Button variant="ghost" icon={<Download size={14} />} loading={exporting} onClick={exportData}>Export products, orders and customers (JSON)</Button>
        </section>

        <section className="cc-card cc-form-card cc-settings-wide">
          <h2 className="chart-title">Activity log</h2>
          {activity.isLoading ? <Skeleton style={{ height: 160 }} /> : (
            <ul className="cc-activity">
              {(activity.data?.activity || []).slice(0, allActivity ? undefined : 12).map((a) => (
                <li key={a.id}><span className="cc-activity-dot" /><span className="grow"><b>{a.action}</b> <span className="muted">{a.details}</span> <span className="dim">· {a.name || 'Unknown'}</span></span><span className="meta dim">{dateTime(a.created_at)}</span></li>
              ))}
            </ul>
          )}
          {!allActivity && (activity.data?.activity?.length || 0) > 12 && (
            <div><Button size="sm" variant="quiet" onClick={() => setAllActivity(true)}>Show the last {activity.data.activity.length} entries</Button></div>
          )}
        </section>
      </div>

      <Confirm open={confirm === 'broadcast'} onClose={() => setConfirm(null)} title="Send to every customer?" tone="accent" confirmLabel="Send" busy={broadcast.isPending}
        onConfirm={() => { broadcast.mutate({ title: bTitle, message: bText }); setConfirm(null); }}>“{bTitle}” will appear in every customer’s inbox.</Confirm>
      <Confirm open={confirm === 'load'} onClose={() => setConfirm(null)} title={demo.active ? 'Reload the demo data?' : 'Load the demo data?'} tone="accent" confirmLabel={demo.active ? 'Reload' : 'Load'} busy={demoLoad.isPending}
        onConfirm={() => demoLoad.mutate({})}>Existing demo rows are replaced by a fresh replay ending today. Real data isn’t touched. This takes a few seconds.</Confirm>
      <Confirm open={confirm === 'remove'} onClose={() => setConfirm(null)} title="Remove all demo data?" confirmLabel="Remove" busy={demoRemove.isPending}
        onConfirm={() => demoRemove.mutate({})}>Deletes the {number(demo.orders)} demo orders, {number(demo.customers)} demo customers and the demo catalog. Demo pieces that real customers ordered are archived instead, so their orders stay complete.</Confirm>
    </div>
  );
}
