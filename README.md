# Ali Chess

Ali Chess is an offline chess game for iPad and the web. Play with a friend on one device or choose an AI opponent. Easy picks random legal moves, Medium evaluates the next position, and Hard uses time-limited minimax with alpha-beta pruning in a Web Worker.

## Play on iPad

1. Open [Ali Chess](https://zawawiai.github.io/ali-chess/) in Safari.
2. Tap **Share → Add to Home Screen**. If Safari shows an **Open as Web App** option, leave it on.
3. Launch the app from the Home Screen while online. Open **Offline play** and wait for the ready message.

Game progress, settings, and records are stored on the device. The game uses no accounts, ads, analytics, or external services.

## Gambit Training

Choose **Gambit Training** to practice the Queen’s, King’s, Evans, Danish, Smith–Morra, or Vienna Gambit. Each drill has three moves for White, with scripted replies from Black, optional board hints, and an explanation of what the pawn offer achieves. The app saves your progress and keeps your regular game ready to resume.

## Develop

Use Node.js 22 or later.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

The production build generates a service worker that caches the complete app. Use the preview server on localhost to test it. GitHub Actions publishes the production build from `main` to GitHub Pages over HTTPS.
