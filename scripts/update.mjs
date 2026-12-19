// Met à jour la fenêtre glissante de 30 jours de ticks Dukascopy (BID) en bougies M1 + S1, pour chaque symbole de symbols.mjs.
// Lancé par GitHub Actions (toutes les heures) : les jours terminés ne sont téléchargés qu'une fois.
import { getHistoricalRates } from "dukascopy-node";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { aggregateTicks, pickS1Days, toCsv, windowDays } from "./aggregate.mjs";
import { SYMBOLS, priceRangeOk, tradesOn } from "./symbols.mjs";

const ROOT = process.env.DATA_DIR ?? ".";
const KEEP_DAYS = 30;
const KEEP_S1_DAYS = 2; // S1 pèse plusieurs Mo par jour : les 2 derniers jours de marché ouvert (jamais effacés le week-end)
const now = new Date();
const days = windowDays(now, KEEP_DAYS);
const today = days.at(-1);

async function fetchDay(symbol, day) {
  const from = new Date(`${day}T00:00:00Z`);
  const to = new Date(from.getTime() + 24 * 3600 * 1000);
  return getHistoricalRates({ instrument: symbol, dates: { from, to }, timeframe: "tick", format: "json", useCache: false, batchSize: 6, pauseBetweenBatchesMs: 500, retryCount: 3, pauseBetweenRetriesMs: 1500 });
}

async function updateSymbol(symbol, cfg) {
  const dir = `${ROOT}/${symbol}`;
  for (const kind of ["m1", "s1"]) mkdirSync(`${dir}/${kind}`, { recursive: true });
  const listCsvDays = (kind) => readdirSync(`${dir}/${kind}`).filter((f) => f.endsWith(".csv")).map((f) => f.slice(0, -4)).sort();

  const existingM1 = listCsvDays("m1");
  const s1Candidates = new Set(pickS1Days([...existingM1, ...(tradesOn(symbol, today) ? [today] : [])], KEEP_S1_DAYS));
  const lastExistingM1 = existingM1.at(-1); // garde aussi le dernier jour M1 présent même si today est ajouté
  if (lastExistingM1) s1Candidates.add(lastExistingM1);

  let changed = false;
  for (const day of days) {
    const m1Path = `${dir}/m1/${day}.csv`;
    const s1Path = `${dir}/s1/${day}.csv`;
    const wantsS1 = s1Candidates.has(day);
    const needsS1 = wantsS1 && !existsSync(s1Path);
    if (day !== today && existsSync(m1Path) && !needsS1) continue; // jour terminé déjà présent
    if (!tradesOn(symbol, day)) continue; // samedi fermé (sauf crypto)
    let ticks;
    try { ticks = await fetchDay(symbol, day); } catch (error) { console.error(`${cfg.label} ${day} : échec`, error?.message ?? error); process.exitCode = 1; continue; }
    if (!Array.isArray(ticks) || ticks.length === 0) { console.log(`${cfg.label} ${day} : aucun tick`); continue; }
    const m1 = aggregateTicks(ticks, 60);
    const s1 = aggregateTicks(ticks, 1);
    const lo = Math.min(...m1.map((b) => b.low)), hi = Math.max(...m1.map((b) => b.high));
    if (!priceRangeOk(symbol, lo, hi)) { console.error(`${cfg.label} ${day} : prix hors plage (${lo} – ${hi}), jour ignoré`); process.exitCode = 1; continue; }
    writeFileSync(m1Path, toCsv(m1));
    if (wantsS1) writeFileSync(s1Path, toCsv(s1));
    changed = true;
    console.log(`${cfg.label} ${day} : ${ticks.length} ticks → ${m1.length} M1, ${s1.length} S1 (${lo} – ${hi})`);
  }

  // Suppression des jours sortis de la fenêtre glissante (S1 garde les KEEP_S1_DAYS derniers jours réellement écrits).
  const available = listCsvDays("m1");
  const keptS1 = pickS1Days(listCsvDays("s1"), KEEP_S1_DAYS);
  for (const [kind, kept] of [["m1", days], ["s1", keptS1]]) {
    for (const file of readdirSync(`${dir}/${kind}`)) {
      if (file.endsWith(".csv") && !kept.includes(file.slice(0, -4))) { rmSync(`${dir}/${kind}/${file}`); changed = true; console.log(`${cfg.label} supprimé ${kind}/${file}`); }
    }
  }

  const availableS1 = listCsvDays("s1");
  const previous = existsSync(`${dir}/index.json`) ? JSON.parse(readFileSync(`${dir}/index.json`, "utf8")) : null;
  if (changed || !previous || JSON.stringify(previous.days) !== JSON.stringify(available) || JSON.stringify(previous.s1Days) !== JSON.stringify(availableS1)) {
    writeFileSync(`${dir}/index.json`, JSON.stringify({ symbol: cfg.label, source: "Dukascopy (ticks, BID)", keepDays: KEEP_DAYS, keepS1Days: KEEP_S1_DAYS, updatedAt: Math.floor(now.getTime() / 1000), days: available, s1Days: availableS1 }, null, 1) + "\n");
  }
  console.log(`${cfg.label} : ${available.length} M1, ${availableS1.length} S1 (${availableS1.join(", ")})`);
}

for (const [symbol, cfg] of Object.entries(SYMBOLS)) await updateSymbol(symbol, cfg);
