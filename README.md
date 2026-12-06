# Joomya’s Roulette

[Play European roulette](https://roulette.junyahonda.com) with virtual chips only. There is no real money, no prize, and no account.

Start with 1,000 chips. Select a denomination, then tap numbered or group bets and hit **Spin**. Use **Undo** to remove the latest chip or **Clear** to remove all unspun bets. A winning bet returns its stake plus profit: 35:1 for a straight number, 2:1 for a dozen or column, and 1:1 for red/black, odd/even, or 1–18/19–36. Zero wins only as a straight bet.

The browser stores your balance and completed spins locally. **History** shows the result and net chips for each spin, color and parity counts, and frequencies for every number. Clearing history does not touch your balance; resetting your balance does not erase your history. Every spin is independent.

After the site has finished caching on its first online visit, it can be reloaded and played offline in browsers that support service workers.

## Development

Requires Node 22 or later.

```sh
npm ci
npm run dev
npm test
npm run build
```

GitHub Actions tests the app and deploys Vite’s `dist/` to GitHub Pages from `main`.
