// Symboles Dukascopy servis au site. `range` = plage de prix plausible (garde-fou : un jour hors plage est refusé).
// `weekends` : le marché trade le samedi (crypto) ; sinon le samedi est ignoré.
export const SYMBOLS = {
  xauusd: { label: "XAUUSD", range: [500, 20000], weekends: false },
  btcusd: { label: "BTCUSD", range: [1000, 1000000], weekends: true },
  eurusd: { label: "EURUSD", range: [0.5, 2.5], weekends: false },
  gbpusd: { label: "GBPUSD", range: [0.5, 3], weekends: false },
  usdjpy: { label: "USDJPY", range: [50, 300], weekends: false },
};

export const priceRangeOk = (symbol, low, high) => {
  const range = SYMBOLS[symbol]?.range;
  return Boolean(range) && low > range[0] && high < range[1];
};

/** Faut-il télécharger ce jour ? (samedi fermé sauf crypto) */
export const tradesOn = (symbol, isoDay) => {
  const weekday = new Date(`${isoDay}T12:00:00Z`).getUTCDay();
  return SYMBOLS[symbol]?.weekends ? true : weekday !== 6;
};
