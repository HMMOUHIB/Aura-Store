import { useEffect, useMemo, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUp, ArrowDown, Trash2, Upload, Plus, X, ExternalLink, Archive } from 'lucide-react';
import { Link, useNavigate } from '../../lib/nav.jsx';
import { api } from '../../lib/api.js';
import { asset } from '../../lib/env.js';
import { useAdmin, useAdminAction } from '../api.js';
import { PageHead, Confirm } from '../components.jsx';
import { Button, Field, Input, Textarea, Select, Switch, ErrorState, Skeleton, Badge } from '../../components/ui/index.jsx';
import { Img } from '../../components/ui/Img.jsx';
import { ProductCard } from '../../components/product/ProductCard.jsx';
import { useUI } from '../../state/ui.jsx';
import { money, number, dateTime, cx } from '../../lib/format.js';

const PRESET_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'One size'];
const EMPTY = {
  name: '', slug: '', sku: '', category: '', collection: '', price: '', compareAtPrice: '', status: 'draft', featured: false,
  description: '', shortDescription: '', colors: [{ name: 'Obsidian', hex: '#16161a' }], sizes: ['XS', 'S', 'M', 'L', 'XL'],
  fit: '', material: '', details: '', care: '', tags: '', badge: '', images: [], video: '', stock: 0, releasedAt: new Date().toISOString().slice(0, 10),
};

const toForm = (p) => ({
  name: p.name, slug: p.slug, sku: p.sku || '', category: p.category || '', collection: p.collection || '', price: p.price,
  compareAtPrice: p.compareAtPrice ?? '', status: p.status, featured: p.featured, description: p.description, shortDescription: p.shortDescription || '',
  colors: p.colors?.length ? p.colors : [], sizes: p.sizes || [], fit: p.fit || '', material: p.material || '',
  details: (p.details || []).join('\n'), care: (p.care || []).join('\n'), tags: (p.tags || []).join(', '), badge: p.badge || '',
  images: p.raw?.images || [], video: p.raw?.video || '', stock: p.stock, releasedAt: p.releasedAt || '',
});

function imageEntry(path, alt) {
  if (/\.(webp|jpe?g|png|avif|gif)$/i.test(path)) return { src: path.replace(/^(\.\.\/)+/, ''), srcSet: null, alt };
  return { src: `${path}-800.webp`, srcSet: `${path}-480.webp 480w, ${path}-800.webp 800w, ${path}-1200.webp 1200w`, alt };
}

export default function ProductEditor() {
  const { id } = useParams();
  const isNew = !id;
  const navigate = useNavigate();
  const ui = useUI();
  const q = useAdmin('product', { id }, { enabled: !isNew });
  const meta = useAdmin('products', {}, { enabled: isNew });
  const [form, setForm] = useState(EMPTY);
  const [base, setBase] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [uploading, setUploading] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => { if (q.data?.product) { const f = toForm(q.data.product); setForm(f); setBase(f); } }, [q.data]);
  const dirty = JSON.stringify(form) !== JSON.stringify(base);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const categories = q.data?.categories || meta.data?.categories || [];
  const collections = q.data?.collections || meta.data?.collections || [];
  const set = (k) => (e) => { setForm((f) => ({ ...f, [k]: e?.target ? (e.target.type === 'checkbox' ? e.target.checked : e.target.value) : e })); setErrors((x) => ({ ...x, [k]: null })); };

  const save = useAdminAction('product_save', {
    success: () => (isNew ? 'Product created' : 'Changes saved'),
    onSuccess: (r) => { const f = { ...form }; setBase(f); if (isNew) navigate(`/admin/products/${r.product.id}`, { replace: true }); },
  });
  const remove = useAdminAction('product_delete', { success: (r) => (r.archived ? 'Archived' : 'Deleted'), onSuccess: () => navigate('/admin/products') });

  const submit = (e) => {
    e?.preventDefault();
    const errs = {};
    if (!form.name.trim()) errs.name = 'Give the product a name.';
    if (!(+form.price > 0)) errs.price = 'Set a price above zero.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const lines = (s) => s.split('\n').map((x) => x.trim()).filter(Boolean);
    save.mutate({
      id: isNew ? 0 : +id, ...form, price: +form.price, compareAtPrice: form.compareAtPrice === '' ? null : +form.compareAtPrice,
      stock: +form.stock, details: lines(form.details), care: lines(form.care), tags: form.tags.split(',').map((x) => x.trim()).filter(Boolean),
    }, { onError: (err) => err.field && setErrors({ [err.field]: err.message }) });
  };

  const upload = async (files) => {
    const list = [...files].slice(0, 6);
    if (!list.length) return;
    setUploading(true);
    try {
      for (const file of list) {
        const fd = new FormData();
        fd.append('file', file);
        const r = await api('admin.php?action=upload', { form: fd });
        setForm((f) => ({ ...f, images: [...f.images, r.path] }));
      }
    } catch (err) {
      ui.toast({ title: 'Upload failed', message: err.message, tone: 'error' });
    } finally {
      setUploading(false);
    }
  };
  const moveImage = (i, d) => setForm((f) => { const a = [...f.images]; const j = i + d; if (j < 0 || j >= a.length) return f; [a[i], a[j]] = [a[j], a[i]]; return { ...f, images: a }; });

  // live preview: the same card the storefront renders
  const preview = useMemo(() => ({
    id: +id || 0, slug: form.slug || 'preview', name: form.name || 'Untitled product', category: form.category, collection: form.collection,
    price: +form.price || 0, compareAtPrice: form.compareAtPrice === '' ? null : +form.compareAtPrice, colors: form.colors, sizes: form.sizes,
    images: form.images.map((p) => imageEntry(p, form.name)), stock: +form.stock, stockStatus: +form.stock <= 0 ? 'out' : +form.stock <= 10 ? 'low' : 'in',
    isNew: false, isBestseller: false, badge: form.badge || null, tags: [], sold90: 0,
  }), [form, id]);

  if (!isNew && q.isError) return <ErrorState error={q.error} onRetry={q.refetch} title="This product couldn’t be loaded" />;
  if (!isNew && !q.data) return <div className="cc-page"><Skeleton style={{ height: 480 }} /></div>;
  const p = q.data?.product;

  return (
    <form className="cc-page" onSubmit={submit} noValidate>
      <Link to="/admin/products" className="link-btn body-sm"><ArrowLeft size={14} /> Products</Link>
      <PageHead kicker={isNew ? 'New product' : form.sku || 'Product'} title={form.name || 'Untitled product'}
        sub={!isNew && p ? `${number(p.unitsSold)} sold · ${p.reviewCount} reviews${p.rating ? ` · ${p.rating} ★` : ''}` : 'Fill in the details, then save as a draft or publish.'}>
        {!isNew && form.status === 'active' && <Button variant="ghost" href={asset(`product/${form.slug}`)} target="_blank" icon={<ExternalLink size={14} />}>View in store</Button>}
        <Button type="submit" variant="accent" loading={save.isPending} disabled={!dirty && !isNew}>{isNew ? 'Create product' : 'Save changes'}</Button>
      </PageHead>

      <div className="cc-editor">
        <div className="cc-editor-main">
          <section className="cc-card cc-form-card">
            <h2 className="chart-title">Basics</h2>
            <Field label="Name" htmlFor="pe-name" error={errors.name}><Input id="pe-name" value={form.name} onChange={set('name')} invalid={!!errors.name} /></Field>
            <div className="cc-form-row">
              <Field label="URL slug" htmlFor="pe-slug" hint="Left empty, it’s made from the name."><Input id="pe-slug" value={form.slug} onChange={set('slug')} /></Field>
              <Field label="SKU" htmlFor="pe-sku" error={errors.sku}><Input id="pe-sku" value={form.sku} onChange={set('sku')} invalid={!!errors.sku} /></Field>
            </div>
            <Field label="Short description" htmlFor="pe-short" hint="One line, shown on cards and in search."><Input id="pe-short" value={form.shortDescription} onChange={set('shortDescription')} maxLength={200} /></Field>
            <Field label="Description" htmlFor="pe-desc"><Textarea id="pe-desc" value={form.description} onChange={set('description')} rows={5} /></Field>
          </section>

          <section className="cc-card cc-form-card">
            <div className="spread"><h2 className="chart-title">Media</h2><span className="body-sm muted">{form.images.length} images · first one is the cover</span></div>
            <ul className="cc-media">
              {form.images.map((path, i) => (
                <li key={path + i} className="cc-media-item">
                  <Img image={imageEntry(path, '')} ratio="4 / 5" sizes="140px" />
                  <div className="cc-media-tools">
                    <button type="button" className="icon-btn" onClick={() => moveImage(i, -1)} disabled={i === 0} aria-label="Move earlier"><ArrowUp size={14} /></button>
                    <button type="button" className="icon-btn" onClick={() => moveImage(i, 1)} disabled={i === form.images.length - 1} aria-label="Move later"><ArrowDown size={14} /></button>
                    <button type="button" className="icon-btn" onClick={() => setForm((f) => ({ ...f, images: f.images.filter((_, k) => k !== i) }))} aria-label="Remove image"><Trash2 size={14} /></button>
                  </div>
                  {i === 0 && <span className="cc-media-cover meta">Cover</span>}
                </li>
              ))}
              <li>
                <button type="button" className={cx('cc-drop', uploading && 'is-busy')} onClick={() => fileRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); upload(e.dataTransfer.files); }}>
                  <Upload size={18} /><span className="body-sm">{uploading ? 'Uploading…' : 'Add images'}</span><span className="meta dim">JPG, PNG, WebP · 8 MB</span>
                </button>
                <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple hidden onChange={(e) => { upload(e.target.files); e.target.value = ''; }} />
              </li>
            </ul>
            <Field label="Film" htmlFor="pe-video" optional hint="A path under media/, e.g. media/video/products/eclipse-bomber (without extension)."><Input id="pe-video" value={form.video} onChange={set('video')} placeholder="media/video/products/…" /></Field>
          </section>

          <section className="cc-card cc-form-card">
            <h2 className="chart-title">Variants</h2>
            <fieldset>
              <legend className="field-label">Colours</legend>
              <ul className="cc-colors">
                {form.colors.map((c, i) => (
                  <li key={i} className="cc-color-row">
                    <input type="color" value={c.hex} aria-label={`Colour ${i + 1}`} onChange={(e) => setForm((f) => ({ ...f, colors: f.colors.map((x, k) => (k === i ? { ...x, hex: e.target.value } : x)) }))} />
                    <Input value={c.name} aria-label={`Colour ${i + 1} name`} onChange={(e) => setForm((f) => ({ ...f, colors: f.colors.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)) }))} />
                    <button type="button" className="icon-btn" aria-label="Remove colour" onClick={() => setForm((f) => ({ ...f, colors: f.colors.filter((_, k) => k !== i) }))}><X size={15} /></button>
                  </li>
                ))}
              </ul>
              <Button variant="quiet" size="sm" icon={<Plus size={13} />} onClick={() => setForm((f) => ({ ...f, colors: [...f.colors, { name: '', hex: '#2b2b30' }] }))}>Add colour</Button>
            </fieldset>
            <fieldset>
              <legend className="field-label">Sizes</legend>
              <div className="row" style={{ flexWrap: 'wrap', marginTop: 8 }}>
                {[...new Set([...PRESET_SIZES, ...form.sizes])].map((s) => {
                  const on = form.sizes.includes(s);
                  return <button key={s} type="button" className={cx('chip', on && 'is-on')} aria-pressed={on}
                    onClick={() => setForm((f) => ({ ...f, sizes: on ? f.sizes.filter((x) => x !== s) : [...f.sizes, s] }))}>{s}</button>;
                })}
              </div>
            </fieldset>
            <div className="cc-form-row">
              <Field label="Fit" htmlFor="pe-fit"><Input id="pe-fit" value={form.fit} onChange={set('fit')} placeholder="Oversized. Size down for a closer fit." /></Field>
              <Field label="Material" htmlFor="pe-mat"><Input id="pe-mat" value={form.material} onChange={set('material')} placeholder="100% organic cotton, 450 GSM" /></Field>
            </div>
            <div className="cc-form-row">
              <Field label="Details" htmlFor="pe-details" hint="One per line."><Textarea id="pe-details" value={form.details} onChange={set('details')} rows={5} /></Field>
              <Field label="Care" htmlFor="pe-care" hint="One per line."><Textarea id="pe-care" value={form.care} onChange={set('care')} rows={5} /></Field>
            </div>
          </section>
        </div>

        <aside className="cc-editor-side">
          <section className="cc-card cc-form-card">
            <h2 className="chart-title">Status</h2>
            <Select value={form.status} onChange={set('status')} aria-label="Status">
              <option value="active">Active · visible in the store</option>
              <option value="draft">Draft · hidden</option>
              <option value="archived">Archived · hidden, kept in reports</option>
            </Select>
            <label className="ftoggle"><span>Featured on the homepage</span><Switch checked={form.featured} onChange={(v) => setForm((f) => ({ ...f, featured: v }))} label="Featured" /></label>
            <Field label="Release date" htmlFor="pe-rel"><Input id="pe-rel" type="date" value={form.releasedAt} onChange={set('releasedAt')} /></Field>
          </section>

          <section className="cc-card cc-form-card">
            <h2 className="chart-title">Price &amp; stock</h2>
            <div className="cc-form-row">
              <Field label="Price (€)" htmlFor="pe-price" error={errors.price}><Input id="pe-price" type="number" min="0" step="0.01" value={form.price} onChange={set('price')} invalid={!!errors.price} /></Field>
              <Field label="Compare at (€)" htmlFor="pe-cmp" optional hint="Shows as a markdown."><Input id="pe-cmp" type="number" min="0" step="0.01" value={form.compareAtPrice} onChange={set('compareAtPrice')} /></Field>
            </div>
            <Field label="In stock" htmlFor="pe-stock" hint={isNew ? 'Logged as opening stock.' : 'Changes are logged in the stock history.'}><Input id="pe-stock" type="number" min="0" step="1" value={form.stock} onChange={set('stock')} /></Field>
            {p?.history?.length > 0 && (
              <ul className="cc-history">
                {p.history.slice(0, 5).map((h, i) => (
                  <li key={i}><span className={cx('num', h.delta > 0 ? 'cc-up' : 'cc-down')}>{h.delta > 0 ? '+' : ''}{h.delta}</span><span className="grow muted">{h.reason}{h.note ? ` · ${h.note}` : ''}</span><span className="meta dim">{dateTime(h.created_at)}</span></li>
                ))}
              </ul>
            )}
          </section>

          <section className="cc-card cc-form-card">
            <h2 className="chart-title">Organisation</h2>
            <Field label="Category" htmlFor="pe-cat"><Select id="pe-cat" value={form.category} onChange={set('category')}><option value="">None</option>{categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</Select></Field>
            <Field label="Collection" htmlFor="pe-col"><Select id="pe-col" value={form.collection} onChange={set('collection')}><option value="">None</option>{collections.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</Select></Field>
            <Field label="Badge" htmlFor="pe-badge" optional hint="Limited, Archive… New and Bestseller are automatic."><Input id="pe-badge" value={form.badge} onChange={set('badge')} maxLength={30} /></Field>
            <Field label="Tags" htmlFor="pe-tags" optional hint="Comma separated. Used by search."><Input id="pe-tags" value={form.tags} onChange={set('tags')} /></Field>
          </section>

          <section className="cc-card cc-form-card cc-preview">
            <h2 className="chart-title">Store preview</h2>
            <div className="cc-preview-card"><ProductCard product={preview} sizes="260px" /></div>
            <p className="body-sm muted">{money(+form.price || 0)} · {form.sizes.length ? form.sizes.join(' / ') : 'No sizes'} {+form.stock <= 0 && <Badge tone="danger">Sold out</Badge>}</p>
          </section>

          {!isNew && (
            <Button variant="danger" block icon={<Archive size={14} />} onClick={() => setConfirm(true)}>{p?.unitsSold ? 'Archive product' : 'Delete product'}</Button>
          )}
        </aside>
      </div>

      {dirty && (
        <div className="cc-savebar" role="status">
          <span className="body-sm">You have unsaved changes.</span>
          <Button variant="ghost" size="sm" onClick={() => setForm(base)}>Discard</Button>
          <Button variant="accent" size="sm" type="submit" loading={save.isPending}>{isNew ? 'Create product' : 'Save'}</Button>
        </div>
      )}

      <Confirm open={confirm} onClose={() => setConfirm(false)} title={p?.unitsSold ? `Archive ${form.name}?` : `Delete ${form.name}?`}
        confirmLabel={p?.unitsSold ? 'Archive' : 'Delete'} busy={remove.isPending} onConfirm={() => remove.mutate({ id: +id })}>
        {p?.unitsSold
          ? `It appears in ${number(p.unitsSold)} sold pieces, so it will be archived: hidden from the store and kept in your reports and past orders.`
          : 'It has never been ordered, so it will be deleted permanently.'}
      </Confirm>
    </form>
  );
}
