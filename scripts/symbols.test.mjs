import test from "node:test";
import assert from "node:assert/strict";
import { SYMBOLS, priceRangeOk, tradesOn } from "./symbols.mjs";

test("les 5 symboles attendus par le site", () => assert.deepEqual(Object.keys(SYMBOLS), ["xauusd", "btcusd", "eurusd", "gbpusd", "usdjpy"]));
test("garde-fou de prix par symbole", () => {
  assert.equal(priceRangeOk("eurusd", 1.04, 1.12), true);
  assert.equal(priceRangeOk("eurusd", 104, 112), false);
  assert.equal(priceRangeOk("usdjpy", 140, 160), true);
  assert.equal(priceRangeOk("btcusd", 90000, 110000), true);
  assert.equal(priceRangeOk("inconnu", 1, 2), false);
});
test("samedi : fermé sauf BTC", () => {
  assert.equal(tradesOn("xauusd", "2026-12-19"), false);
  assert.equal(tradesOn("eurusd", "2026-12-19"), false);
  assert.equal(tradesOn("btcusd", "2026-12-19"), true);
  assert.equal(tradesOn("eurusd", "2026-12-20"), true);
});
