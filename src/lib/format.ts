export function formatBytes(bytes: number | undefined | null, digits = 1): string {
  if (bytes == null || !isFinite(bytes)) return '—';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const units = ['KB', 'MB', 'GB', 'TB', 'PB'];
  let v = bytes / 1024;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v.toFixed(v >= 100 ? 0 : digits)} ${units[i]}`;
}

export function formatSpeed(bytesPerSec: number | undefined | null): string {
  if (!bytesPerSec) return 'Idle';
  return `${formatBytes(bytesPerSec)}/s`;
}

/** Minutes -> "2 hr 7 min" */
export function formatMinutes(mins: number): string {
  const m = Math.max(0, Math.round(mins));
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (h && r) return `${h} hr ${r} min`;
  if (h) return `${h} hr`;
  return `${r} min`;
}

/** Jellyfin ticks (100ns) -> minutes */
export const ticksToMinutes = (ticks?: number) => (ticks ? ticks / 10_000_000 / 60 : 0);

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h) return `${h}h ${m}m`;
  if (m) return `${m}m ${sec}s`;
  return `${sec}s`;
}

export function relativeTime(date: Date | string | number): string {
  const d = new Date(date).getTime();
  const diff = (Date.now() - d) / 1000;
  const abs = Math.abs(diff);
  const fmt = (n: number, u: string) => `${Math.round(n)} ${u}${Math.round(n) === 1 ? '' : 's'}`;
  let out: string;
  if (abs < 60) return diff >= 0 ? 'just now' : 'in a moment';
  else if (abs < 3600) out = fmt(abs / 60, 'min');
  else if (abs < 86400) out = fmt(abs / 3600, 'hour');
  else out = fmt(abs / 86400, 'day');
  return diff >= 0 ? `${out} ago` : `in ${out}`;
}

export function todayLabel(d = new Date()): string {
  return d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' });
}

export function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
