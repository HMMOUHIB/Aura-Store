import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { m, AnimatePresence } from 'motion/react';
import { get, post } from '../../lib/api.js';
import { useTitle } from '../../hooks/index.js';
import { useSession } from '../../state/session.jsx';
import { Button, EmptyState, ErrorState, Segmented, Skeleton } from '../../components/ui/index.jsx';
import { timeAgo, dateTime, cx } from '../../lib/format.js';
import { ease } from '../../motion/tokens.js';

export default function Inbox() {
  useTitle('Inbox');
  const qc = useQueryClient();
  const { setSession } = useSession();
  const [filter, setFilter] = useState('all');
  const [open, setOpen] = useState(null);
  const q = useQuery({ queryKey: ['account', 'inbox'], queryFn: () => get('account.php?action=inbox') });
  const sync = (r) => { setSession({ unread: r.unread }); qc.invalidateQueries({ queryKey: ['account'] }); };
  const read = useMutation({ mutationFn: (id) => post('account.php', { action: 'read', id }), onSuccess: sync });
  const readAll = useMutation({ mutationFn: () => post('account.php', { action: 'read_all' }), onSuccess: sync });
  const list = (q.data?.messages || []).filter((n) => filter === 'all' || !n.read);
  const unread = q.data?.unread || 0;

  return (
    <div>
      <header className="acc-head spread" style={{ alignItems: 'flex-end', flexWrap: 'wrap' }}>
        <div><p className="meta">{unread ? `${unread} unread` : 'All caught up'}</p><h1 className="h1">Inbox</h1></div>
        <div className="row">
          <Segmented size="sm" label="Show" value={filter} onChange={setFilter} options={[{ value: 'all', label: 'All' }, { value: 'unread', label: 'Unread' }]} />
          <Button variant="ghost" size="sm" disabled={!unread} loading={readAll.isPending} onClick={() => readAll.mutate()}>Mark all read</Button>
        </div>
      </header>
      {q.isError ? <ErrorState error={q.error} onRetry={q.refetch} /> : q.isLoading ? (
        <div className="stack">{[0, 1, 2, 3].map((i) => <Skeleton key={i} style={{ height: 64 }} />)}</div>
      ) : !list.length ? (
        <EmptyState title={filter === 'unread' ? 'Nothing unread' : 'No messages yet'}>Order updates, restock alerts and notes from the studio land here.</EmptyState>
      ) : (
        <ul className="inbox-list">
          {list.map((n) => (
            <li key={n.id} className={cx('inbox-item', !n.read && 'is-unread', open === n.id && 'is-open')}>
              <button type="button" className="inbox-head" aria-expanded={open === n.id}
                onClick={() => { setOpen(open === n.id ? null : n.id); if (!n.read) read.mutate(n.id); }}>
                <span className="inbox-dot" aria-hidden="true" />
                <span className="grow inbox-title">{n.title}</span>
                {n.broadcast && <span className="meta dim">Studio</span>}
                <span className="meta dim">{timeAgo(n.date)}</span>
              </button>
              <AnimatePresence initial={false}>
                {open === n.id && (
                  <m.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3, ease: ease.out }} style={{ overflow: 'hidden' }}>
                    <div className="inbox-body"><p>{n.message}</p><p className="meta dim">{dateTime(n.date)}</p></div>
                  </m.div>
                )}
              </AnimatePresence>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
