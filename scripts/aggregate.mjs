// Agrège des ticks Dukascopy en bougies (prix BID). Pur, sans réseau : testé dans aggregate.test.mjs.
export function aggregateTicks(ticks, stepSeconds) {
  const bars = new Map();
  for (const t of ticks) {
    const price = Number(t.bidPrice);
    const epoch = Math.floor(Number(t.timestamp) / 1000);
    if (!Number.isFinite(price) || price <= 0 || !Number.isFinite(epoch)) continue;
    const time = Math.floor(epoch / stepSeconds) * stepSeconds;
    const bar = bars.get(time);
    if (!bar) bars.set(time, { time, open: price, high: price, low: price, close: price, volume: 1 });
    else { bar.high = Math.max(bar.high, price); bar.low = Math.min(bar.low, price); bar.close = price; bar.volume += 1; }
  }
  return [...bars.values()].sort((a, b) => a.time - b.time);
}

export const toCsv = (bars) => "time,open,high,low,close,volume\n" + bars.map((b) => `${b.time},${b.open},${b.high},${b.low},${b.close},${b.volume}`).join("\n") + "\n";

/** Jours UTC (AAAA-MM-JJ) de la fenêtre glissante : aujourd'hui et les (days-1) jours précédents. */
export function windowDays(now, days) {
  const out = [];
  for (let i = days - 1; i >= 0; i--) out.push(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i)).toISOString().slice(0, 10));
  return out;
}

/** Retient les `keepCount` derniers jours ouvrés réellement présents (jamais des jours vides ou le samedi). */
export function pickS1Days(daysWithData, keepCount) {
  if (!Number.isFinite(keepCount) || keepCount <= 0) return [];
  return [...new Set(daysWithData)].sort().slice(-Math.floor(keepCount));
}
