export function getSearchParams(url) {
  try {
    return new URL(url ?? '', 'http://localhost').searchParams;
  } catch {
    return new URLSearchParams();
  }
}

/** PostgREST-style: id=eq.<uuid> */
export function parseEqFilter(raw) {
  if (raw == null || raw === '') return null;
  const s = String(raw);
  if (s.startsWith('eq.')) return s.slice(3);
  return s;
}

export function parseSelectParam(raw) {
  if (raw == null || raw === '') return ['*'];
  const t = String(raw).trim();
  if (t === '*') return ['*'];
  return t.split(',').map((p) => p.trim()).filter(Boolean);
}

export function parseOrderParam(raw, defaultField = 'created_at', defaultAsc = false) {
  if (raw == null || raw === '') {
    return { field: defaultField, ascending: defaultAsc };
  }
  const t = String(raw).trim().toLowerCase();
  const [field, dir] = t.split('.');
  const ascending = dir === 'asc';
  return { field: field || defaultField, ascending };
}

export function parseLimitParam(raw, fallback = 100, max = 500) {
  if (raw == null || raw === '') return fallback;
  const n = Number.parseInt(String(raw), 10);
  if (!Number.isFinite(n) || n < 1) return fallback;
  return Math.min(n, max);
}
