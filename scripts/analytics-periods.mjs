export const ANALYTICS_PERIODS = Object.freeze(['24h', '7d', '28d', '30d', '90d', 'all']);
export const ANALYTICS_LANGUAGES = Object.freeze(['all', 'en', 'fr']);

const PERIOD_MS = Object.freeze({
  '24h': 24 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
  '28d': 28 * 24 * 60 * 60 * 1000,
  '30d': 30 * 24 * 60 * 60 * 1000,
  '90d': 90 * 24 * 60 * 60 * 1000
});

export function periodValue(value) {
  return ANALYTICS_PERIODS.includes(value) ? value : '28d';
}

export function languageValue(value) {
  return ANALYTICS_LANGUAGES.includes(value) ? value : 'all';
}

export function periodWindow(period, now = Date.now()) {
  if (period === 'all') return { start: null, end: null, previousStart: null, previousEnd: null };
  const duration = PERIOD_MS[periodValue(period)];
  const endMs = Math.floor(new Date(now).getTime() / (60 * 60 * 1000)) * (60 * 60 * 1000);
  const end = new Date(endMs).toISOString();
  return {
    start: new Date(endMs - duration).toISOString(),
    end,
    previousStart: new Date(endMs - 2 * duration).toISOString(),
    previousEnd: new Date(endMs - duration).toISOString()
  };
}

export function periodChange(current, previous) {
  const before = Number(previous);
  const now = Number(current);
  if (!Number.isFinite(before) || !Number.isFinite(now) || before <= 0) return null;
  return Math.round((now - before) / before * 100);
}
