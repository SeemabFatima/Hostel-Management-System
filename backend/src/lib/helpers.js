// Small shared helpers used by every route file.

export function validId(value) {
  return Number.isInteger(Number(value)) && Number(value) > 0;
}

// Convert Postgres / Supabase errors into friendly HTTP responses.
export function fail(res, error, fallbackStatus = 400) {
  const code = error?.code;
  const message = error?.message || 'Request failed.';
  if (code === '23505') return res.status(409).json({ message: 'That record already exists.' });
  if (code === '23503') return res.status(409).json({ message: 'This record is linked to other data and cannot be changed or removed.' });
  if (code === '23514') return res.status(400).json({ message: 'A value breaks a database rule (check amounts, dates and statuses).' });
  if (code === 'PGRST116') return res.status(404).json({ message: 'Record not found.' });
  console.error(error);
  return res.status(fallbackStatus).json({ message: fallbackStatus >= 500 ? 'Server error. Please try again.' : message });
}

// ?page=1&limit=10  ->  { page, limit, from, to } for supabase .range(from, to)
export function paginate(query, defaultLimit = 10, maxLimit = 50) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, parseInt(query.limit, 10) || defaultLimit));
  const from = (page - 1) * limit;
  return { page, limit, from, to: from + limit - 1 };
}

// Remove characters that have special meaning inside PostgREST filter strings.
export function cleanSearch(value) {
  return String(value || '').replace(/[,()%*\\"'`;]/g, ' ').trim().slice(0, 80);
}

export function todayInPakistan() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Karachi' }); // YYYY-MM-DD
}

export const isIsoDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) && !Number.isNaN(Date.parse(v));
