const manilaIso = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Manila',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function manilaToday(now = new Date()) {
  return manilaIso.format(now);
}

function shiftDays(isoDate, deltaDays) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

export function reportDateRange(preset, now = new Date()) {
  const to = manilaToday(now);
  if (preset === '90d') return { from: shiftDays(to, -89), to };
  if (preset === 'ytd') return { from: `${to.slice(0, 4)}-01-01`, to };
  if (preset === '1y') return { from: shiftDays(to, -364), to };
  return { from: shiftDays(to, -29), to };
}

export function sanitizeCsvCell(value) {
  if (value == null) return '';
  let text = String(value);
  if (/^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }
  if (/[",\r\n]/.test(text)) {
    return `"${text.replaceAll('"', '""')}"`;
  }
  return text;
}

export function buildCsv(headers, rows) {
  const lines = [
    headers.map(sanitizeCsvCell).join(','),
    ...rows.map((row) => row.map(sanitizeCsvCell).join(',')),
  ];
  return lines.join('\r\n');
}

export function funnelConversionRates(funnel) {
  if (!Array.isArray(funnel)) return [];
  const firstCount = Number(funnel[0]?.count ?? 0);
  return funnel.map((step, index) => {
    const count = Number(step?.count ?? 0);
    const prevCount = index > 0 ? Number(funnel[index - 1]?.count ?? 0) : count;
    const stepRate = index === 0 ? 100 : (prevCount > 0 ? Math.round((count / prevCount) * 1000) / 10 : null);
    const overallRate = firstCount > 0 ? Math.round((count / firstCount) * 1000) / 10 : null;
    return { ...step, count, stepRate, overallRate };
  });
}
