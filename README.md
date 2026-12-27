# Ebbly: guilt-free tasks that fit your energy

Ebbly is a to-do app for real, uneven days. You tell it how your energy is and how much time you have, and it suggests the few things that fit right now. Nothing ever turns red or "overdue". Each morning starts clean.

## Why it exists

People quit to-do apps because the apps start to feel like a list of failures: overdue counters, broken streaks, piles that grow every day. Others are slow, need an account, or lock basics behind a subscription. Ebbly is built around the opposite (see `docs/RESEARCH.md`).

## What it does

- **Now:** pick your energy (Low, Steady, Charged) and time (5 min to 2 h+). Ebbly suggests up to three tasks that fit, and never suggests more energy than you have.
- **Fresh start:** every morning, unfinished tasks from earlier days move quietly to Later. You can bring any back with a tap. No overdue state exists.
- **Brain dump:** one box captures anything. Type `!low`, `15m` or `#today` to sort as you type.
- **Focus:** a gentle count-up timer for one task, with "Not now" that changes nothing.
- **Too big?** Turn any task into a 5-minute first step for today.
- **Done yesterday:** log something you already did, so it counts.
- **Gentle progress:** every finished task waters a plant that grows through 15 stages and never wilts. A rhythm counts the days you show up, with two rest days a week built in. A daily goal (1, 3 or 5 small wins) and 19 keepsakes for small moments. All of it can be switched off.
- **Undo:** finishing or deleting anything shows a toast with Undo.
- **Wins:** days you showed up this month, the last 7 days, and every win by day.
- **Repeats:** daily, weekdays, weekly. Missed days skip ahead without piling up.
- **One kind daily nudge (optional):** different words each day of the week; it never counts what is left undone.
- **Private:** works offline, no account, no ads, no tracking. Back up and restore as a JSON file.
- Light and dark themes, large touch targets, screen reader labels, reduced motion respected.

## Tech

Expo SDK 58, React Native 0.88, Expo Router, TypeScript (strict), Zustand with AsyncStorage persistence, Jest + React Native Testing Library.

```
src/
  app/            screens (Expo Router)
  components/     UI building blocks
  lib/            pure logic: planner, parsing, dates, backups
  store/          app state (persisted on device)
  theme/          colors, type and spacing
__tests__/        unit and screen-flow tests
```

## Run it

```bash
npm ci
npm start            # scan the QR code with a development build, or press a for an emulator
npm run verify       # typecheck, lint, tests, formatting
```

The app uses only modules that ship in Expo Go, so `npm start` and Expo Go work for a quick look.

## CI/CD

- `.github/workflows/ci.yml` runs typecheck, lint, format check, tests with coverage, a JS bundle check, and builds a debug APK you can install from the run's artifacts.
- `.github/workflows/release-android.yml` builds a signed `.aab` for Google Play when you push a `v*` tag or run it by hand. It can also upload to the internal testing track. Setup steps are in `docs/RELEASE.md`.

## Docs

- `docs/RESEARCH.md`: the pain points and the gap
- `docs/RELEASE.md`: Play Console checklist and CI secrets
- `docs/STORE_LISTING.md`: title, descriptions, screenshots plan, Data safety answers
- `docs/PRIVACY.md`: privacy policy text
- `docs/MARKETING.md`: free launch plan and how to make money later
- `docs/TEST_PLAN.md`: what is tested automatically and the manual device checklist
