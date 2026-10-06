// localStorage can be missing or throw (private mode, blocked site data): every access is guarded,
// and callers always get a usable default.
export function load(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function save(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable: the state still lives for this visit */
  }
}
