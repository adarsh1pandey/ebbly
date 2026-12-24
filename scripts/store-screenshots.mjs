// Captures Play Store screenshots of the real app (web build) with sample tasks.
// Usage: node scripts/store-screenshots.mjs <baseUrl> <outDir>
// Runs in GitHub Actions (.github/workflows/store-screenshots.yml).
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const [base = 'http://localhost:3000', out = 'assets/store/raw'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });

const pad = (n) => String(n).padStart(2, '0');
const day = (offset) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const today = day(0);
const iso = (offset, h = 10) => `${day(offset)}T${pad(h)}:15:00.000Z`;

let n = 0;
const t = (title, energy, minutes, bucket, extra = {}) => ({
  id: `demo-${++n}`,
  title,
  energy,
  minutes,
  bucket,
  repeat: 'none',
  createdAt: iso(-3),
  ...(bucket === 'today' ? { plannedFor: today } : {}),
  ...extra,
});
const done = (title, energy, minutes, offset, h) =>
  t(title, energy, minutes, 'today', {
    completedAt: iso(offset, h),
    completedOn: day(offset),
    plannedFor: day(offset),
  });

const tasks = [
  t('Reply to Sam about Saturday', 'low', 5, 'today'),
  t('Draft the project update', 'medium', 30, 'today'),
  t('Water the plants', 'low', 5, 'today', { repeat: 'weekly' }),
  t('Book a dentist appointment', 'low', 10, 'inbox'),
  t('Clean out the downloads folder', 'low', 15, 'inbox'),
  t('Plan the weekend trip', 'medium', 30, 'inbox'),
  t('Learn the new chart library', 'high', 60, 'inbox'),
  t('Call the bank about the card', 'medium', 15, 'inbox'),
  t('Return the library books', 'low', 15, 'later', { rolledOver: true }),
  t('Sort through old photos', 'medium', 60, 'later', { rolledOver: true }),
  done('Took a 10 minute walk', 'low', 10, 0, 9),
  done('Paid the electricity bill', 'low', 5, 0, 8),
  done('Finished the code review', 'high', 45, -1, 14),
  done('Groceries for the week', 'medium', 30, -1, 11),
  done('Stretched for 5 minutes', 'low', 5, -2, 7),
  done('Sent the invoice', 'medium', 15, -3, 12),
  done('Fixed the login bug', 'high', 60, -3, 15),
  done('Called mom', 'low', 15, -4, 18),
  done('Laundry', 'medium', 30, -5, 10),
  done('Read 20 pages', 'low', 20, -6, 21),
  done('Cleaned the desk', 'low', 10, -6, 9),
];

const state = (theme, extra = {}) => ({
  state: {
    tasks,
    settings: {
      theme,
      nudgeEnabled: true,
      nudgeHour: 9,
      nudgeMinute: 0,
      todayLimit: 5,
      hasOnboarded: true,
      lastFreshStart: today,
    },
    energy: 'medium',
    minutesAvailable: 30,
    pendingFreshStart: [],
    ...extra,
  },
  version: 1,
});

const shots = [
  { name: '1-now', path: '/', theme: 'light' },
  { name: '2-fresh-start', path: '/fresh-start', theme: 'light', extra: { pendingFreshStart: ['demo-9', 'demo-10'] } },
  { name: '3-plan', path: '/plan', theme: 'light' },
  { name: '4-focus', path: '/focus/demo-2', theme: 'light', run: 252_000 },
  { name: '5-wins', path: '/wins', theme: 'light' },
  { name: '6-now-dark', path: '/', theme: 'dark', extra: { energy: 'low', minutesAvailable: 15 } },
];

const browser = await chromium.launch();
for (const s of shots) {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    colorScheme: s.theme,
    reducedMotion: 'reduce',
    locale: 'en-US',
  });
  const page = await ctx.newPage();
  if (s.run) await page.clock.install();
  await page.addInitScript(
    ([key, value]) => window.localStorage.setItem(key, value),
    ['ebbly-store', JSON.stringify(state(s.theme, s.extra))],
  );
  await page.goto(base + s.path, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  if (s.run) {
    await page.clock.runFor(s.run);
    await page.waitForTimeout(300);
  }
  await page.screenshot({ path: `${out}/${s.name}.png` });
  console.log('captured', s.name);
  await ctx.close();
}
await browser.close();
