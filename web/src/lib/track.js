import { BASE } from './env.js';

// Funnel events for the admin analytics. The server counts each stage once per session per day,
// so calling these more than once is harmless. Failures are ignored: tracking never blocks a page.
const sent = new Set();

export function track(event) {
  if (sent.has(event)) return;
  sent.add(event);
  try {
    fetch(BASE + 'api/track.php', {
      method: 'POST',
      credentials: 'same-origin',
      keepalive: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event }),
    }).catch(() => {});
  } catch {
    /* ignore */
  }
}
