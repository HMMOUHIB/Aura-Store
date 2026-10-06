import { BASE } from './env.js';

let csrf = '';
export const setCsrf = (token) => { if (token) csrf = token; };

export class ApiError extends Error {
  constructor(message, { status = 0, code = null, field = null, data = null } = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.field = field;
    this.data = data;
  }
}

/**
 * Calls the PHP API. GET when there is no body, POST (JSON + CSRF header) otherwise.
 * Resolves with the JSON payload, rejects with ApiError carrying the server's message.
 */
export async function api(path, { body, signal, form } = {}) {
  const init = { credentials: 'same-origin', signal, headers: { Accept: 'application/json' } };
  if (body || form) {
    init.method = 'POST';
    init.headers['X-CSRF-Token'] = csrf;
    if (form) init.body = form;
    else {
      init.headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(body);
    }
  }
  let res;
  try {
    res = await fetch(BASE + 'api/' + path, init);
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw new ApiError('You seem to be offline. Check your connection and try again.', { code: 'network' });
  }
  let data = null;
  try {
    data = await res.json();
  } catch {
    throw new ApiError(res.status === 404 ? 'The store API wasn’t found. Is the PHP server running?' : 'The server sent an unexpected reply.', { status: res.status, code: 'bad_response' });
  }
  if (data && data.csrf) csrf = data.csrf;
  if (!res.ok || data.ok === false) {
    throw new ApiError(data?.error || 'Something went wrong.', { status: res.status, code: data?.code, field: data?.field, data });
  }
  return data;
}

export const get = (path, opts) => api(path, opts);
export const post = (path, body, opts) => api(path, { ...opts, body: body || {} });
