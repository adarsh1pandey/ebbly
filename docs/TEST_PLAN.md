# Test plan

## Automated (runs in CI on every push)

`npm run verify` and `npm run test:coverage`: 113 tests in 10 suites.

| Area       | What is checked                                                                                                                                                                                                             |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dates      | Month, year and leap-day boundaries, daylight saving, weekends, friendly labels                                                                                                                                             |
| Quick add  | Energy, time and list tags in any order, case, limits, nonsense input                                                                                                                                                       |
| Planner    | Fresh start moves only stale Today tasks, repeats skip missed days, idempotent, a year of absence doesn't hang; suggestions never exceed energy or time, prefer Today, cap at 3                                             |
| Completion | One-off, retroactive (yesterday), repeating keeps a win and moves forward, undo                                                                                                                                             |
| Backups    | Round trip, wrong file, newer version, broken and duplicate tasks cleaned, file too large, cancel                                                                                                                           |
| Reminders  | One daily nudge, permission refused, never asks again once blocked, turn off; copy never mentions overdue                                                                                                                   |
| Store      | Add, move, edit, blank title kept, break down, fresh start once a day, reset                                                                                                                                                |
| Screens    | Onboarding, Now suggestions and empty states, quick add and complete, focus timer and celebration, task edits and "did it yesterday", missing task, fresh start, Plan filters, Wins, Settings theme, size, nudge and delete |

| Progress | Drops and all 15 plant stages, rhythm with rest days (weekend off, too many gaps, today never counts against you), longest rhythm, daily goal, every keepsake, undo of finishes and deletes, deleted wins keep their drops, celebrations off |

## End-to-end (the **End-to-end** workflow)

- **Web:** `scripts/e2e/web.mjs` uses the real web build in Chromium like a person: onboarding, quick add, finishing and Undo, the first-win celebration, renaming, moving, long titles, Plan filters, focus timer, Wins, the plant path, delete and Undo, dark mode, reload, browser Back, the fresh start (also closed with Back), and small, dark and tablet screens. Report and screenshots go to the `e2e-web` branch.
- **Android:** `.maestro/` flows run a release APK on an Android 15 emulator: first run, quick add with the keyboard open, task sheet and Back, focus timer, celebration, every tab, dark mode, and data kept after the app is closed. Screenshots, the report and crash lines from the device log go to the `e2e-android` branch.

Also in CI: strict TypeScript, ESLint (with React Compiler rules), Prettier, the Android JS bundle and a full Android debug build.

## Manual checklist on a real phone (before each release)

Install the debug APK from the latest CI run.

- [ ] First launch shows onboarding; "Start my day" lands on Now with 3 starter tasks.
- [ ] Kill and reopen the app: tasks are still there.
- [ ] Change the phone's date to tomorrow, reopen: fresh start appears, picked tasks return to Today.
- [ ] Turn on the nudge: Android asks for notification permission once; set it 2 minutes ahead and see one kind notification.
- [ ] Deny notifications, turn the nudge on again: a message explains how to enable it.
- [ ] Save a backup to Google Drive, delete everything, restore it.
- [ ] Rotate is locked to portrait; dark mode follows the phone; largest font size still readable.
- [ ] TalkBack: every button is announced with a clear label.
- [ ] Airplane mode: everything still works.
- [ ] The back gesture closes the task, focus and fresh start sheets.
