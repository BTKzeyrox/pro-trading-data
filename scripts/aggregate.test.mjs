import test from "node:test";
import assert from "node:assert/strict";
import { aggregateTicks, pickS1Days, toCsv, windowDays } from "./aggregate.mjs";

const tick = (iso, bid) => ({ timestamp: Date.parse(iso), bidPrice: bid, askPrice: bid + 0.3 });

test("agrège les ticks en M1 : OHLC sur le BID, volume = nombre de ticks", () => {
  const bars = aggregateTicks([tick("2026-12-01T10:00:05Z", 4000), tick("2026-12-01T10:00:30Z", 4002), tick("2026-12-01T10:00:50Z", 3999), tick("2026-12-01T10:01:01Z", 4001)], 60);
  assert.equal(bars.length, 2);
  assert.deepEqual(bars[0], { time: Date.parse("2026-12-01T10:00:00Z") / 1000, open: 4000, high: 4002, low: 3999, close: 3999, volume: 3 });
});
test("S1 : une bougie par seconde avec tick, rien pour les secondes vides", () => {
  assert.equal(aggregateTicks([tick("2026-12-01T10:00:00.100Z", 1), tick("2026-12-01T10:00:00.900Z", 2), tick("2026-12-01T10:00:03Z", 3)], 1).length, 2);
});
test("ignore les prix invalides", () => assert.equal(aggregateTicks([{ timestamp: 1000, bidPrice: 0 }, { timestamp: 1000, bidPrice: NaN }], 60).length, 0));
test("fenêtre de 30 jours : aujourd'hui compris, +1 jour => -1 jour", () => {
  const days = windowDays(new Date("2026-12-19T08:00:00Z"), 30);
  assert.equal(days.length, 30);
  assert.equal(days.at(-1), "2026-12-19");
  assert.equal(days[0], "2026-11-20");
});
test("CSV avec en-tête", () => assert.match(toCsv([{ time: 1, open: 2, high: 3, low: 1, close: 2, volume: 4 }]), /^time,open,high,low,close,volume\n1,2,3,1,2,4\n$/));

test("pickS1Days : garde les 2 derniers jours avec données (vendredi conservé le week-end)", () => {
  assert.deepEqual(pickS1Days(["2026-12-16", "2026-12-17", "2026-12-18"], 2), ["2026-12-17", "2026-12-18"]);
  assert.deepEqual(pickS1Days(["2026-12-18", "2026-12-17", "2026-12-18"], 2), ["2026-12-17", "2026-12-18"]);
  assert.deepEqual(pickS1Days(["2026-12-18"], 2), ["2026-12-18"]);
  assert.deepEqual(pickS1Days([], 2), []);
});
