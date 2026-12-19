# pro-trading-data

Ticks **Dukascopy** (prix BID) pour **XAUUSD, BTCUSD, EURUSD, GBPUSD, USDJPY** agrégés en bougies, fenêtre glissante de **30 jours** (un jour de plus => le plus ancien disparaît).
Symboles et garde-fous de prix : `scripts/symbols.mjs`. Mis à jour toutes les heures par GitHub Actions (`.github/workflows/update.yml`). Sert uniquement le site `pro-trading-dashboard-deployed` : le navigateur lit ces fichiers directement, sans passer par Vercel.

Les données sont sur la branche **`data`** (un seul commit, réécrit à chaque mise à jour : le dépôt ne grossit pas). La branche `main` ne contient que le script et le workflow.

- `<symbole>/index.json` (ex. `xauusd/index.json`) : jours disponibles et date de mise à jour
- `<symbole>/m1/AAAA-MM-JJ.csv` : bougies M1 (`time` en secondes UTC, volume = nombre de ticks)
- `<symbole>/s1/AAAA-MM-JJ.csv` : bougies S1 (une ligne par seconde avec au moins un tick), seulement les 2 derniers jours

Lancer à la main : onglet Actions → « Mise à jour Dukascopy XAUUSD » → Run workflow.
