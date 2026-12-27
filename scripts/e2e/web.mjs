// End-to-end check of the real web build in Chromium, like a person would use it.
// Usage: node scripts/e2e/web.mjs <baseUrl> <outDir>
// Every check is recorded (pass or fail) in <outDir>/report.md with screenshots,
// and the script exits non-zero if any check failed or the page threw an error.
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

const [base = 'http://localhost:3000', out = 'e2e-results/web'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });

const results = [];
const errors = [];
const pad = (n) => String(n).padStart(2, '0');
const day = (offset = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

async function check(name, fn) {
  try {
    await fn();
    results.push({ name, ok: true });
    console.log('ok  ', name);
  } catch (e) {
    results.push({ name, ok: false, detail: String(e?.message ?? e).split('\n')[0] });
    console.log('FAIL', name, '-', String(e?.message ?? e).split('\n')[0]);
  }
}

// Screens that are behind the current one stay in the page, hidden, so only look at visible ones.
const tid = (page, id) => page.locator(`[data-testid="${id}"]:visible`).first();
const assert = (cond, msg) => {
  if (!cond) throw new Error(msg);
};

async function noSideScroll(page, label) {
  const { sw, w } = await page.evaluate(() => ({
    sw: document.scrollingElement.scrollWidth,
    w: window.innerWidth,
  }));
  assert(sw <= w + 1, `${label}: page scrolls sideways (${sw}px content in ${w}px window)`);
}

async function newPage(browser, { width = 390, height = 844, scheme = 'light', seed } = {}) {
  const ctx = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 2,
    colorScheme: scheme,
    reducedMotion: 'reduce',
    locale: 'en-US',
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console: ${m.text().slice(0, 300)}`);
  });
  if (seed) {
    await page.addInitScript(
      ([k, v]) => {
        if (!window.sessionStorage.getItem('seeded')) {
          window.localStorage.setItem(k, v);
          window.sessionStorage.setItem('seeded', '1');
        }
      },
      ['ebbly-store', JSON.stringify(seed)],
    );
  }
  return { ctx, page };
}

const shot = (page, name) => page.screenshot({ path: `${out}/${name}.png` });
// Closes the celebration card if one is showing, after saving a picture of it.
let celebrations = 0;
async function closeCelebrate(page) {
  const card = tid(page, 'celebrate');
  if (await card.isVisible().catch(() => false)) {
    await page.waitForTimeout(500);
    await shot(page, `celebrate-${++celebrations}`);
    await tid(page, 'celebrate-close').click();
    await page.waitForTimeout(300);
  }
}
const settle = (page, ms = 400) => page.waitForTimeout(ms);
const storeState = (page) => page.evaluate(() => JSON.parse(window.localStorage.getItem('ebbly-store') || '{}'));

const browser = await chromium.launch();

// 1. A brand-new person, phone-sized screen.
{
  const { ctx, page } = await newPage(browser);
  await page.goto(base, { waitUntil: 'networkidle' });
  await settle(page, 1200);

  await check('first launch shows onboarding', async () => {
    await tid(page, 'onboarding').waitFor({ timeout: 10000 });
  });
  await shot(page, '01-onboarding');

  await check('onboarding leads to the Now screen with starter tasks', async () => {
    for (let i = 0; i < 6; i++) {
      if (
        !(await tid(page, 'onboarding-next')
          .isVisible()
          .catch(() => false))
      )
        break;
      await tid(page, 'onboarding-next').click();
      await settle(page, 300);
    }
    await tid(page, 'now-screen').waitFor({ timeout: 8000 });
    const s = await storeState(page);
    assert(s.state.tasks.length >= 3, `expected starter tasks, found ${s.state.tasks.length}`);
  });
  await settle(page, 600);
  await shot(page, '02-now-first');
  await check('Now screen fits the width', () => noSideScroll(page, 'Now'));

  await check('quick add with tags puts a task in Today', async () => {
    const input = tid(page, 'quick-add');
    await input.fill('Call the dentist !low 10m');
    await input.press('Enter');
    await settle(page);
    const s = await storeState(page);
    const t = s.state.tasks.find((x) => x.title === 'Call the dentist');
    assert(t, 'task not saved');
    assert(t.bucket === 'today' && t.energy === 'low' && t.minutes === 10, `wrong tags ${JSON.stringify(t)}`);
    await page.getByText('Call the dentist').first().waitFor({ timeout: 3000 });
  });
  await shot(page, '03-now-added');

  await check('ticking a task off records a win today', async () => {
    const s = await storeState(page);
    const t = s.state.tasks.find((x) => x.title === 'Call the dentist');
    await tid(page, `toggle-${t.id}`).click();
    await settle(page, 900);
    const after = await storeState(page);
    const done = after.state.tasks.find((x) => x.id === t.id || (x.title === t.title && x.completedOn));
    assert(done?.completedOn === day(), 'task not marked done today');
  });
  await check('the first win shows a celebration with a keepsake', async () => {
    await tid(page, 'celebrate').waitFor({ timeout: 3000 });
    await page.getByText('First drop').first().waitFor({ timeout: 2000 });
  });
  await closeCelebrate(page);
  await check('a toast offers Undo, and Undo puts the task back', async () => {
    await tid(page, 'toast').waitFor({ timeout: 3000 });
    await shot(page, '04-now-toast');
    await tid(page, 'toast-undo').click();
    await settle(page, 500);
    const s = await storeState(page);
    const t = s.state.tasks.find((x) => x.title === 'Call the dentist');
    assert(t && !t.completedAt, 'undo did not bring the task back');
    await tid(page, `toggle-${t.id}`).click();
    await settle(page, 900);
    await closeCelebrate(page);
  });
  await shot(page, '04-now-after-done');

  await check('opening a task and renaming it saves the new title', async () => {
    const s = await storeState(page);
    const t = s.state.tasks.find((x) => !x.completedAt && x.bucket === 'today');
    await tid(page, `open-${t.id}`).click();
    await tid(page, 'task-screen').waitFor({ timeout: 5000 });
    await settle(page);
    await shot(page, '05-task-sheet');
    await tid(page, 'task-title').fill('Renamed task');
    await tid(page, 'close').click();
    await settle(page, 600);
    const after = await storeState(page);
    assert(after.state.tasks.find((x) => x.id === t.id)?.title === 'Renamed task', 'title not saved after closing');
  });

  await check('moving a task to Later from its sheet', async () => {
    const s = await storeState(page);
    const t = s.state.tasks.find((x) => !x.completedAt && x.bucket === 'today');
    await tid(page, `open-${t.id}`).click();
    await tid(page, 'move-later').click();
    await settle(page);
    await tid(page, 'close').click();
    await settle(page, 500);
    const after = await storeState(page);
    assert(after.state.tasks.find((x) => x.id === t.id)?.bucket === 'later', 'not moved to later');
  });

  await check('very long titles wrap without breaking the layout', async () => {
    const input = tid(page, 'quick-add');
    await input.fill(`${'Supercalifragilisticexpialidocious '.repeat(8)}end #today`);
    await input.press('Enter');
    await settle(page, 600);
    await noSideScroll(page, 'Now with a long title');
  });
  await shot(page, '06-long-title');

  await check('Plan tab shows the inbox and filters by energy', async () => {
    await page.getByRole('tab', { name: /Plan/ }).first().click();
    await tid(page, 'plan-screen').waitFor({ timeout: 5000 });
    await settle(page);
    await shot(page, '07-plan');
    await tid(page, 'filter-high').click();
    await settle(page, 300);
    await shot(page, '08-plan-filter-high');
    await tid(page, 'filter-all').click();
    await tid(page, 'bucket-later').click();
    await settle(page, 300);
    await noSideScroll(page, 'Plan');
  });

  await check('focus timer runs, pauses and finishes', async () => {
    await page.getByRole('tab', { name: /Now/ }).first().click();
    await settle(page, 500);
    const start = tid(page, 'start-focus');
    if (!(await start.isVisible().catch(() => false))) throw new Error('no Start button on Now');
    await start.click();
    await tid(page, 'focus-screen').waitFor({ timeout: 5000 });
    await page.waitForTimeout(2200);
    const t1 = await tid(page, 'elapsed').innerText();
    assert(t1 !== '0:00' && t1 !== '00:00', `timer did not move (${t1})`);
    await shot(page, '09-focus');
    await tid(page, 'focus-pause').click();
    const p1 = await tid(page, 'elapsed').innerText();
    await page.waitForTimeout(1500);
    const p2 = await tid(page, 'elapsed').innerText();
    assert(p1 === p2, `timer kept running while paused (${p1} -> ${p2})`);
    await tid(page, 'focus-done').click();
    await closeCelebrate(page);
    await tid(page, 'focus-finished').waitFor({ timeout: 4000 });
    await settle(page, 500);
    await shot(page, '10-focus-done');
    await closeCelebrate(page);
    await tid(page, 'focus-back').click();
    await page.locator('[data-testid="now-screen"]:visible').first().waitFor({ timeout: 5000 });
    assert(
      !(await tid(page, 'focus-screen')
        .isVisible()
        .catch(() => false)),
      'focus screen still open',
    );
  });

  await check('Wins tab lists what got done', async () => {
    await page.getByRole('tab', { name: /Wins/ }).first().click();
    await tid(page, 'wins-screen').waitFor({ timeout: 5000 });
    await settle(page, 500);
    await shot(page, '11-wins');
    await noSideScroll(page, 'Wins');
    await tid(page, 'keepsakes').scrollIntoViewIfNeeded();
    await settle(page, 400);
    await shot(page, '11b-wins-keepsakes');
  });

  await check('the plant path shows every stage', async () => {
    await tid(page, 'garden-card').click();
    await tid(page, 'garden-screen').waitFor({ timeout: 5000 });
    await settle(page, 500);
    await shot(page, '11c-plant-path');
    await tid(page, 'stage-15').scrollIntoViewIfNeeded();
    await settle(page, 300);
    await shot(page, '11d-plant-path-end');
    await tid(page, 'close').click();
    await settle(page, 400);
  });

  await check('deleting a task can be undone', async () => {
    let at = 'open Plan';
    try {
      await page.getByRole('tab', { name: /Plan/ }).first().click();
      at = 'pick Inbox';
      await tid(page, 'bucket-inbox').click({ timeout: 5000 });
      const s = await storeState(page);
      const t = s.state.tasks.find((x) => !x.completedAt && x.bucket === 'inbox');
      if (!t) throw new Error('no inbox task to delete');
      at = 'open the task';
      // Look inside the Plan screen only: the Now screen behind it lists the same task.
      await page.locator(`[data-testid="plan-screen"] [data-testid="open-${t.id}"]`).last().click({ timeout: 5000 });
      await tid(page, 'task-screen').waitFor({ timeout: 4000 });
      page.once('dialog', (d) => d.accept());
      at = 'press Delete';
      await tid(page, 'delete').click({ timeout: 5000 });
      await settle(page, 800);
      assert(!(await storeState(page)).state.tasks.find((x) => x.id === t.id), 'task not deleted');
      await shot(page, '11f-deleted-toast');
      at = 'press Undo';
      await tid(page, 'toast-undo').click({ timeout: 5000 });
      await settle(page, 400);
      assert(
        (await storeState(page)).state.tasks.find((x) => x.id === t.id),
        'undo did not restore the task',
      );
    } catch (e) {
      await shot(page, 'fail-delete');
      const lines = String(e?.message ?? e).split('\n');
      const why = lines.filter((l) => /intercepts|not visible|not stable|waiting for|resolved to/.test(l)).slice(-3);
      throw new Error(`${at}: ${lines[0]} ${why.map((l) => l.trim()).join(' | ')}`);
    }
  });

  await check('You tab: dark theme switch', async () => {
    await page.getByRole('tab', { name: /You/ }).first().click();
    await tid(page, 'settings-screen').waitFor({ timeout: 5000 });
    await shot(page, '12-you');
    await tid(page, 'theme-dark').click();
    await settle(page, 400);
    await shot(page, '13-you-dark');
    await tid(page, 'theme-system').click();
  });

  await check('everything is still there after a reload', async () => {
    const before = await storeState(page);
    await page.reload({ waitUntil: 'networkidle' });
    await settle(page, 1500);
    const after = await storeState(page);
    assert(after.state.tasks.length === before.state.tasks.length, 'task count changed after reload');
    await tid(page, 'onboarding')
      .waitFor({ state: 'detached', timeout: 2000 })
      .catch(() => {});
    assert(
      !(await tid(page, 'onboarding')
        .isVisible()
        .catch(() => false)),
      'onboarding came back after reload',
    );
  });

  await check('browser back closes the task sheet', async () => {
    await page.getByRole('tab', { name: /Now/ }).first().click();
    const s = await storeState(page);
    const t = s.state.tasks.find((x) => !x.completedAt && x.bucket === 'today');
    if (!t) return;
    await tid(page, `open-${t.id}`).click();
    await tid(page, 'task-screen').waitFor({ timeout: 4000 });
    await page.goBack();
    await settle(page, 600);
    assert(
      !(await tid(page, 'task-screen')
        .isVisible()
        .catch(() => false)),
      'task sheet still open after back',
    );
  });
  await ctx.close();
}

// 2. Coming back on a new day with yesterday's unfinished tasks.
{
  const yesterday = day(-1);
  const mk = (id, title, extra = {}) => ({
    id,
    title,
    energy: 'low',
    minutes: 10,
    bucket: 'today',
    repeat: 'none',
    createdAt: `${yesterday}T09:00:00.000Z`,
    plannedFor: yesterday,
    ...extra,
  });
  const seed = {
    state: {
      tasks: [mk('a', 'Reply to Sam'), mk('b', 'Pay the water bill'), mk('r', 'Stretch', { repeat: 'daily' })],
      settings: {
        theme: 'system',
        nudgeEnabled: false,
        nudgeHour: 9,
        nudgeMinute: 0,
        todayLimit: 5,
        hasOnboarded: true,
        lastFreshStart: yesterday,
      },
      energy: 'medium',
      minutesAvailable: 30,
      pendingFreshStart: [],
    },
    version: 1,
  };
  const { ctx, page } = await newPage(browser, { seed });
  await page.goto(base, { waitUntil: 'networkidle' });
  await settle(page, 1500);
  await check('new day shows the fresh start sheet', async () => {
    await tid(page, 'fresh-start').waitFor({ timeout: 5000 });
  });
  await shot(page, '20-fresh-start');
  await check('bringing one task back puts it in Today', async () => {
    await tid(page, 'fresh-a').click();
    await tid(page, 'fresh-keep').click();
    await settle(page, 600);
    const s = await storeState(page);
    const a = s.state.tasks.find((x) => x.id === 'a');
    const b = s.state.tasks.find((x) => x.id === 'b');
    const r = s.state.tasks.find((x) => x.id === 'r');
    assert(a.bucket === 'today', 'picked task not in today');
    assert(b.bucket === 'later', 'unpicked task not in later');
    assert(r.bucket === 'today' && r.plannedFor === day(), 'daily task not moved to today');
  });
  await check('fresh start does not come back after a reload the same day', async () => {
    await page.reload({ waitUntil: 'networkidle' });
    await settle(page, 1500);
    assert(
      !(await tid(page, 'fresh-start')
        .isVisible()
        .catch(() => false)),
      'fresh start reappeared',
    );
  });
  await ctx.close();
}

// 3. Fresh start dismissed with browser back instead of a button.
{
  const yesterday = day(-1);
  const seed = {
    state: {
      tasks: [
        {
          id: 'x',
          title: 'Old thing',
          energy: 'low',
          minutes: 5,
          bucket: 'today',
          repeat: 'none',
          createdAt: `${yesterday}T09:00:00.000Z`,
          plannedFor: yesterday,
        },
      ],
      settings: {
        theme: 'system',
        nudgeEnabled: false,
        nudgeHour: 9,
        nudgeMinute: 0,
        todayLimit: 5,
        hasOnboarded: true,
        lastFreshStart: yesterday,
      },
      energy: 'medium',
      minutesAvailable: 30,
      pendingFreshStart: [],
    },
    version: 1,
  };
  const { ctx, page } = await newPage(browser, { seed });
  await page.goto(base, { waitUntil: 'networkidle' });
  await settle(page, 1500);
  await check('fresh start dismissed with back does not come back', async () => {
    await tid(page, 'fresh-start').waitFor({ timeout: 5000 });
    await page.goBack();
    await settle(page, 600);
    await page.reload({ waitUntil: 'networkidle' });
    await settle(page, 1500);
    assert(
      !(await tid(page, 'fresh-start')
        .isVisible()
        .catch(() => false)),
      'fresh start reappeared after back',
    );
  });
  await ctx.close();
}

// 4. Small and large screens, light and dark, every tab.
for (const v of [
  { name: 'small', width: 320, height: 568, scheme: 'light' },
  { name: 'dark', width: 390, height: 844, scheme: 'dark' },
  { name: 'tablet', width: 820, height: 1180, scheme: 'light' },
]) {
  const seed = {
    state: {
      tasks: Array.from({ length: 8 }, (_, i) => ({
        id: `t${i}`,
        title: [
          'Reply to Sam about Saturday',
          'Draft the project update',
          'Water the plants',
          'Book a dentist appointment',
          'Clean out the downloads folder',
          'Plan the weekend trip',
          'Learn the new chart library',
          'Call the bank',
        ][i],
        energy: ['low', 'medium', 'low', 'low', 'medium', 'medium', 'high', 'medium'][i],
        minutes: [5, 30, 5, 10, 15, 30, 60, 15][i],
        bucket: i < 3 ? 'today' : 'inbox',
        repeat: i === 2 ? 'weekly' : 'none',
        createdAt: `${day(-2)}T09:00:00.000Z`,
        plannedFor: i < 3 ? day() : undefined,
        ...(i === 0 ? { completedAt: `${day()}T08:00:00.000Z`, completedOn: day() } : {}),
      })),
      settings: {
        theme: 'system',
        nudgeEnabled: false,
        nudgeHour: 9,
        nudgeMinute: 0,
        todayLimit: 5,
        hasOnboarded: true,
        lastFreshStart: day(),
      },
      energy: 'medium',
      minutesAvailable: 30,
      pendingFreshStart: [],
    },
    version: 1,
  };
  const { ctx, page } = await newPage(browser, { ...v, seed });
  await page.goto(base, { waitUntil: 'networkidle' });
  await settle(page, 1500);
  for (const tab of ['Now', 'Plan', 'Wins', 'You']) {
    await check(`${v.name}: ${tab} tab fits the screen`, async () => {
      await page
        .getByRole('tab', { name: new RegExp(tab) })
        .first()
        .click();
      await settle(page, 600);
      await noSideScroll(page, `${v.name} ${tab}`);
    });
    await shot(page, `30-${v.name}-${tab.toLowerCase()}`);
  }
  await ctx.close();
}

await browser.close();

const failed = results.filter((r) => !r.ok);
const uniqueErrors = [...new Set(errors)];
const md = [
  `# Web end-to-end results`,
  ``,
  `${results.length - failed.length} of ${results.length} checks passed. ${uniqueErrors.length} page errors.`,
  ``,
  ...results.map((r) => `- ${r.ok ? 'PASS' : 'FAIL'} ${r.name}${r.detail ? ` — ${r.detail}` : ''}`),
  ``,
  `## Page errors`,
  ...uniqueErrors.map((e) => `- ${e}`),
].join('\n');
writeFileSync(`${out}/report.md`, md);
console.log(md);
process.exit(failed.length || uniqueErrors.length ? 1 : 0);
