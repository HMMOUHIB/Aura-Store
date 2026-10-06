// Instant client-side search over the catalog (a few dozen products, so no index server is needed).
// Scores name matches above collection / category / material / tags, tolerates one typo in longer words.

const norm = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const words = (s) => norm(s).split(/[^a-z0-9]+/).filter(Boolean);

function close(a, b) {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1 || a.length < 4) return false;
  let i = 0, j = 0, edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++edits > 1) return false;
    if (a.length > b.length) i++;
    else if (b.length > a.length) j++;
    else { i++; j++; }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

function fieldScore(queryWord, fieldWords, weight) {
  let best = 0;
  for (const w of fieldWords) {
    if (w === queryWord) best = Math.max(best, weight);
    else if (w.startsWith(queryWord)) best = Math.max(best, weight * 0.8);
    else if (close(queryWord, w.slice(0, queryWord.length + 1)) || close(queryWord, w)) best = Math.max(best, weight * 0.5);
  }
  return best;
}

export function searchProducts(products, query, { collections = [], categories = [] } = {}) {
  const q = words(query);
  if (!q.length) return [];
  const colName = Object.fromEntries(collections.map((c) => [c.slug, c.name]));
  const catName = Object.fromEntries(categories.map((c) => [c.slug, c.name]));
  const scored = [];
  for (const p of products) {
    const fields = [
      [words(p.name), 10],
      [words(colName[p.collection] || p.collection), 6],
      [words(catName[p.category] || p.category), 6],
      [words((p.tags || []).join(' ')), 4],
      [words((p.colors || []).map((c) => c.name).join(' ')), 3],
      [words(p.material || ''), 2],
      [words(p.shortDescription || ''), 1],
    ];
    let total = 0;
    let all = true;
    for (const w of q) {
      let s = 0;
      for (const [f, weight] of fields) s = Math.max(s, fieldScore(w, f, weight));
      if (!s) { all = false; break; }
      total += s;
    }
    if (all) scored.push([total + (p.stockStatus === 'out' ? -2 : 0) + (p.isBestseller ? 1 : 0), p]);
  }
  return scored.sort((a, b) => b[0] - a[0]).map(([, p]) => p);
}

export function searchGroups(query, { collections = [], categories = [] }) {
  const q = norm(query.trim());
  if (q.length < 2) return { collections: [], categories: [] };
  const hit = (s) => norm(s).includes(q) || norm(s).split(' ').some((w) => w.startsWith(q));
  return {
    collections: collections.filter((c) => hit(c.name) || hit(c.tagline || '')),
    categories: categories.filter((c) => hit(c.name)),
  };
}
