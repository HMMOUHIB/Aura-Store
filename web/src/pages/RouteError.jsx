import { useRouteError, isRouteErrorResponse } from 'react-router-dom';
import '../styles/store.css';
import { BASE } from '../lib/env.js';

/** Last line of defence: a crash in a page never leaves a blank screen. */
export default function RouteError() {
  const error = useRouteError();
  const chunk = /Failed to fetch dynamically imported module|Importing a module script failed/i.test(String(error?.message || ''));
  if (import.meta.env.DEV) console.error(error);
  return (
    <main className="wrap notfound" id="main">
      <p className="meta">{isRouteErrorResponse(error) ? `Error ${error.status}` : 'Something broke'}</p>
      <h1 className="display">{chunk ? 'A new version is out' : 'This page hit a snag'}</h1>
      <p className="lead">{chunk ? 'The store was updated while you were browsing. Reload to get the latest version.' : 'It’s on our side, not yours. Reload the page; if it keeps happening, the rest of the store still works.'}</p>
      <div className="row">
        <button type="button" className="btn btn--primary btn--md" onClick={() => window.location.reload()}><span className="btn-label">Reload</span></button>
        <a className="btn btn--ghost btn--md" href={BASE}><span className="btn-label">Home</span></a>
      </div>
    </main>
  );
}
