import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = (process.env.E2E_BASE_URL ?? 'http://127.0.0.1:4173').replace(/\/$/, '');
const here = dirname(fileURLToPath(import.meta.url));
const PROJECT = resolve(here, '..');
const chromeCandidates = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].filter(Boolean);
const CHROME = chromeCandidates.find((candidate) => existsSync(candidate));
if (!CHROME) throw new Error('Chrome was not found. Set CHROME_PATH to a Chromium-based browser executable.');
const OUT = join(PROJECT, 'test-results', 'shots');
const EXPORT_PATH = join(PROJECT, 'test-results', 'e2e-export.json');
const STORAGE_KEY = 'java-quest-progress-v1';
await mkdir(OUT, { recursive: true });

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const passed = [];
const errors = [];

async function session(viewport = { width: 1440, height: 1000 }) {
  const context = await browser.newContext({ viewport, acceptDownloads: true });
  const page = await context.newPage();
  const pageErrors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') pageErrors.push(msg.text());
  });
  page.on('pageerror', (err) => pageErrors.push(String(err)));
  await page.goto(`${BASE}/#/`, { waitUntil: 'networkidle' });
  return { context, page, pageErrors };
}

async function readState(page) {
  return page.evaluate((key) => {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  }, STORAGE_KEY);
}

async function waitForState(page, predicate, label, timeout = 5000) {
  const started = Date.now();
  let value;
  while (Date.now() - started < timeout) {
    value = await readState(page);
    if (value && predicate(value)) return value;
    await page.waitForTimeout(80);
  }
  throw new Error(`state timeout: ${label}; xp=${value?.xp}, levels=${JSON.stringify(value?.levels?.['1']?.sections ?? {})}`);
}

async function check(name, fn) {
  try {
    await fn();
    passed.push(name);
    console.log(`PASS  ${name}`);
  } catch (error) {
    errors.push({ name, error: String(error?.stack ?? error) });
    console.error(`FAIL  ${name}\n${error?.stack ?? error}`);
    throw error;
  }
}

function card(page, id) {
  return page.locator(`[data-exercise-id="${id}"]`);
}

async function expectResult(page, id, result) {
  const target = card(page, id);
  await target.waitFor({ state: 'visible' });
  await page.waitForFunction(
    ({ id: exerciseId, expected }) =>
      document.querySelector(`[data-exercise-id="${exerciseId}"]`)?.getAttribute('data-result') === expected,
    { id, expected: result },
    { timeout: 5000 },
  );
}

async function clickChoice(page, id, option) {
  await card(page, id).locator(`[data-option-id="${option}"]`).click();
}

async function submitCard(page, id) {
  await card(page, id).locator('.exercise-submit').click();
}

async function goStage(page, label) {
  await page.locator('.stage-pill').filter({ hasText: label }).click();
  await page.waitForTimeout(300);
}

async function clickOrderChip(page, id, text) {
  const target = card(page, id);
  const clicked = await target.evaluate((root, expected) => {
    const normalize = (value) => value.replace(/\s+/g, ' ').trim();
    const chips = [...root.querySelectorAll('.order-chip')];
    const chip = chips.find((candidate) => normalize(candidate.querySelector('code')?.textContent ?? '') === normalize(expected));
    if (!chip) return false;
    chip.click();
    return true;
  }, text);
  assert.equal(clicked, true, `order chip not found: ${text}`);
  await page.waitForTimeout(50);
}

async function main() {
  /* --------------------------------------------------------------
     Scenario A: full happy path, export/import, theme persistence
     -------------------------------------------------------------- */
  const a = await session();
  const page = a.page;

  await check('首页加载：标题、首屏内容、无横向溢出', async () => {
    assert.match(await page.title(), /Java 闯关/);
    await page.locator('.hero-title').waitFor();
    assert.match(await page.locator('.hero-title').innerText(), /看懂/);
    const widths = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
    assert.equal(widths[0], widths[1]);
    assert.equal(await page.evaluate(() => typeof localStorage.getItem('java-quest-progress-v1')), 'string');
  });

  await check('首页 -> 第 1 关：初始化关卡进度', async () => {
    await page.locator('.hero-actions .btn--primary').click();
    await page.waitForURL(/#\/level\/1$/);
    await page.locator('.level-hero h1').waitFor();
    assert.equal(await page.locator('.level-hero h1').innerText(), '初识 Java');
    const state = await waitForState(page, (s) => s.levels?.['1']?.started === true, 'level started');
    assert.equal(state.xp, 0);
  });

  await check('情境导入完成：+5 XP，启程者徽章', async () => {
    await page.locator('.section-footer .btn--primary').click();
    await page.locator('#stage-title').filter({ hasText: '拆开第一段 Java 程序' }).waitFor();
    const state = await waitForState(page, (s) => s.xp === 5 && s.levels['1'].sections.story === true, 'story complete');
    assert.equal(state.levels['1'].sections.story, true);
    assert.ok(state.badges['first-step'], 'first-step badge missing');
    assert.ok(await page.locator('.stage-pill.is-active').filter({ hasText: '知识讲解' }).count());
  });

  await check('知识讲解完成：累计 15 XP，进入小练习', async () => {
    assert.ok((await page.locator('.concept-toc button').count()) >= 6);
    assert.ok((await page.locator('.prose-heading').count()) >= 8);
    await page.locator('.section-footer .btn--primary').click();
    await page.locator('#stage-title').filter({ hasText: '5 种练法，把知识变成手感' }).waitFor();
    await waitForState(page, (s) => s.xp === 15 && s.levels['1'].sections.concept === true, 'concept complete');
  });

  await check('小练习 1：预测输出正确，+15 XP', async () => {
    await card(page, 'practice-1').locator('textarea').fill('Java\n闯关\n第 1 关');
    await submitCard(page, 'practice-1');
    await expectResult(page, 'practice-1', 'correct');
    const state = await waitForState(page, (s) => s.xp === 30 && s.levels['1'].exercises['practice-1']?.solved, 'practice-1 xp');
    assert.equal(state.levels['1'].exercises['practice-1'].firstTryCorrect, true);
  });

  await check('小练习 2：先错后对，答错不扣经验；提示→思路逐层展开', async () => {
    const target = card(page, 'practice-2');
    await target.locator('[data-line-number="2"]').click();
    await submitCard(page, 'practice-2');
    await expectResult(page, 'practice-2', 'wrong');
    let state = await waitForState(page, (s) => (s.mistakes['practice-2']?.count ?? 0) === 1, 'mistake recorded');
    assert.equal(state.xp, 30, 'wrong answer must not deduct XP');
    assert.equal(state.mistakes['practice-2'].resolvedAt, undefined);
    assert.ok(await target.locator('.feedback--wrong .step-card--hint').count(), 'hint should appear after a wrong answer');
    assert.equal(await target.locator('.step-card--insight').count(), 0, 'insight must wait for the next layer');
    await target.getByRole('button', { name: '再给一点思路' }).click();
    assert.ok(await target.locator('.step-card--insight').count(), 'insight should appear on request');
    assert.equal(await target.locator('.step-card--answer').count(), 0, 'answer must not appear yet');
    await target.locator('[data-line-number="2"]').click();
    await target.locator('[data-line-number="3"]').click();
    await submitCard(page, 'practice-2');
    await expectResult(page, 'practice-2', 'correct');
    state = await waitForState(page, (s) => s.xp === 45 && Boolean(s.mistakes['practice-2']?.resolvedAt), 'practice-2 corrected');
    assert.equal(state.levels['1'].exercises['practice-2'].solved, true);
    assert.equal(state.levels['1'].exercises['practice-2'].wrongCount, 1);
  });

  await check('小练习 3：代码填空正确', async () => {
    const target = card(page, 'practice-3');
    for (const token of ['class', 'args', 'println']) {
      await target.locator('.token-chip').filter({ hasText: new RegExp(`^${token}$`) }).click();
    }
    assert.equal(await target.locator('.blank-slot.is-filled').count(), 3);
    await submitCard(page, 'practice-3');
    await expectResult(page, 'practice-3', 'correct');
    await waitForState(page, (s) => s.xp === 60 && s.levels['1'].exercises['practice-3']?.solved, 'practice-3 xp');
  });

  await check('小练习 4：代码排序正确', async () => {
    const target = card(page, 'practice-4');
    for (const line of [
      'public class Journey {',
      'public static void main(String[] args) {',
      'System.out.println("Java 8");',
      'System.out.println("出发！");',
    ]) {
      await clickOrderChip(page, 'practice-4', line);
    }
    await target.locator('.order-chip').first().click();
    await target.locator('.order-chip').first().click();
    assert.equal(await target.locator('.order-chip').count(), 0);
    await submitCard(page, 'practice-4');
    await expectResult(page, 'practice-4', 'correct');
    await waitForState(page, (s) => s.xp === 75 && s.levels['1'].exercises['practice-4']?.solved, 'practice-4 xp');
  });

  await check('小练习 5：解释为什么（要点自评，不靠关键词误判）', async () => {
    const target = card(page, 'practice-5');
    await target.locator('textarea').fill('因为 public 类名必须和文件名一致，大小写也要相同');
    await submitCard(page, 'practice-5');
    await expectResult(page, 'practice-5', 'idle');
    await target.locator('.feedback--rubric').waitFor();
    assert.match(await target.locator('.step-card--answer').innerText(), /参考答案/);
    assert.equal(await target.locator('.rubric-item').count(), 3);
    assert.equal(await target.getByRole('button', { name: /完成自评/ }).isDisabled(), true);
    for (let index = 0; index < 3; index += 1) {
      await target.locator('.rubric-item').nth(index).click();
    }
    assert.equal(await target.getByRole('button', { name: /完成自评/ }).isDisabled(), false);
    await target.getByRole('button', { name: /完成自评/ }).click();
    await expectResult(page, 'practice-5', 'correct');
    await waitForState(page, (s) => s.xp === 90 && s.levels['1'].exercises['practice-5']?.solved, 'practice-5 xp');
    assert.ok(await page.locator('.stage-pill').filter({ hasText: '小练习' }).evaluate((el) => el.classList.contains('is-done')));
    assert.match(await page.locator('.section-footer .btn--primary').innerText(), /审查 AI 代码/);
  });

  await check('审查 AI 代码：多选 A+B，首答正确解锁徽章', async () => {
    await page.locator('.section-footer .btn--primary').click();
    await page.locator('#stage-title').filter({ hasText: 'AI 的交付，真的能上线吗？' }).waitFor();
    const target = card(page, 'ai-review-1');
    assert.match(await target.locator('.choice-row').nth(1).innerText(), /第 3 行/);
    await target.locator('[data-option-id="A"]').click();
    await target.locator('[data-option-id="B"]').click();
    await target.locator('.exercise-submit').click();
    await expectResult(page, 'ai-review-1', 'correct');
    const state = await waitForState(page, (s) => s.xp === 110 && s.levels['1'].exercises['ai-review-1']?.solved, 'ai review solved');
    assert.equal(state.levels['1'].exercises['ai-review-1'].firstTryCorrect, true);
    assert.ok(state.badges['bug-hunter'], 'bug-hunter badge missing');
  });

  await check('Boss 关 1：单选题正确', async () => {
    await page.locator('.section-footer .btn--primary').click();
    await page.locator('#stage-title').filter({ hasText: '把第一份交付送上线' }).waitFor();
    await clickChoice(page, 'boss-1', 'A');
    await submitCard(page, 'boss-1');
    await expectResult(page, 'boss-1', 'correct');
    await waitForState(page, (s) => s.xp === 125, 'boss-1 xp');
  });

  await check('Boss 关 2：流程排序正确', async () => {
    for (const line of [
      '源文件 Welcome.java 准备就绪',
      '运行 javac Welcome.java',
      '得到 Welcome.class 字节码',
      '运行 java Welcome',
      '终端打印“欢迎来到果香小铺！”',
    ]) {
      await clickOrderChip(page, 'boss-2', line);
    }
    assert.equal(await card(page, 'boss-2').locator('.order-chip').count(), 0);
    await submitCard(page, 'boss-2');
    await expectResult(page, 'boss-2', 'correct');
    await waitForState(page, (s) => s.xp === 140, 'boss-2 xp');
  });

  await check('Boss 关 3：四选多正确，通关触发结算', async () => {
    for (const option of ['A', 'B', 'C', 'D']) await clickChoice(page, 'boss-3', option);
    await submitCard(page, 'boss-3');
    await expectResult(page, 'boss-3', 'correct');
    const state = await waitForState(page, (s) => s.xp === 150 && s.levels['1']?.completed === true, 'level complete');
    assert.equal(state.levels['1'].stars, 3);
    assert.equal(state.levels['1'].completedByPlacement, false);
    assert.ok(state.badges['hello-java']);
    assert.ok(state.badges['three-star']);
    await page.locator('.celebrate-modal').waitFor({ state: 'visible' });
    assert.match(await page.locator('.celebrate h2').innerText(), /第 1 关，通关/);
    assert.equal(await page.locator('.celebrate-stars .is-earned').count(), 3);
    await page.locator('.celebrate-close').click();
    await page.locator('.completion-banner').waitFor();
  });

  await check('关卡地图与徽章墙同步：三星通关、4 枚徽章点亮', async () => {
    await page.locator('.nav-link').filter({ hasText: '关卡地图' }).click();
    await page.waitForURL(/#\/map$/);
    const first = page.locator('.level-card').filter({ hasText: '初识 Java' });
    await first.waitFor();
    assert.ok(await first.evaluate((el) => el.classList.contains('is-complete')));
    assert.match(await first.innerText(), /三星通关/);
    assert.ok(await page.locator('.level-card.is-complete').count() === 1);
    await page.locator('.nav-link').filter({ hasText: '徽章' }).click();
    await page.waitForURL(/#\/badges$/);
    await page.waitForTimeout(700);
    assert.equal(await page.locator('.badge-card.is-unlocked').count(), 4);
    assert.equal(await page.locator('.badge-card.is-locked').count(), 2);
  });

  await check('深色模式：切换并刷新后保持', async () => {
    const themeButton = page.locator('.header-actions .icon-btn').first();
    await themeButton.click();
    await page.waitForFunction(() => document.documentElement.getAttribute('data-mantine-color-scheme') === 'dark');
    await page.screenshot({ path: `${OUT}/badges-desktop-dark.png`, fullPage: true });
    await page.reload({ waitUntil: 'networkidle' });
    assert.equal(await page.evaluate(() => document.documentElement.getAttribute('data-mantine-color-scheme')), 'dark');
    await page.locator('.header-actions .icon-btn').first().click();
    await page.waitForFunction(() => document.documentElement.getAttribute('data-mantine-color-scheme') === 'light');
  });

  await check('导出学习档案 JSON', async () => {
    await page.locator('.xp-pill').click();
    await page.locator('.data-drawer').waitFor({ state: 'visible' });
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: /导出学习档案/ }).click(),
    ]);
    await download.saveAs(EXPORT_PATH);
    const exported = JSON.parse(await readFile(EXPORT_PATH, 'utf8'));
    assert.equal(exported.app, 'java-quest');
    assert.equal(exported.progress.xp, 150);
    assert.equal(exported.progress.levels['1'].completed, true);
    assert.equal(exported.progress.levels['1'].stars, 3);
  });

  await check('重置全部进度', async () => {
    await page.locator('.data-drawer').getByRole('button', { name: /重置全部进度/ }).click();
    await page.getByRole('button', { name: '确认清空' }).click();
    const state = await waitForState(page, (s) => s.xp === 0 && Object.keys(s.levels).length === 0, 'reset');
    assert.equal(Object.keys(state.badges).length, 0);
    await page.waitForURL(/#\/$/);
  });

  await check('导入学习档案并恢复进度', async () => {
    await page.locator('.xp-pill').click();
    await page.locator('.data-drawer').waitFor({ state: 'visible' });
    await page.locator('.data-drawer input[type="file"]').setInputFiles(EXPORT_PATH);
    await page.getByRole('button', { name: '确认导入' }).waitFor();
    assert.match(await page.locator('.mantine-Modal-title').innerText(), /覆盖当前进度/);
    await page.getByRole('button', { name: '确认导入' }).click();
    const state = await waitForState(page, (s) => s.xp === 150 && s.levels['1']?.completed === true, 'import restored');
    assert.equal(state.levels['1'].stars, 3);
    assert.ok(state.badges['bug-hunter']);
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${OUT}/home-restored-desktop.png`, fullPage: false });
  });

  assert.deepEqual(a.pageErrors, [], `console errors: ${a.pageErrors.join('\n')}`);
  await a.context.close();

  /* --------------------------------------------------------------
     Scenario B: wrong answer -> mistakes -> review -> resolved
     -------------------------------------------------------------- */
  const b = await session();
  const bp = b.page;
  await bp.goto(`${BASE}/#/level/1`, { waitUntil: 'networkidle' });
  await goStage(bp, '小练习');

  await check('错题本记录：答错后待解决，查看答案不扣分但按 40% 记经验', async () => {
    const target = card(bp, 'practice-2');
    await target.locator('[data-line-number="1"]').click();
    await submitCard(bp, 'practice-2');
    await expectResult(bp, 'practice-2', 'wrong');
    await target.getByRole('button', { name: '再给一点思路' }).click();
    await target.getByRole('button', { name: '查看答案与解析' }).click();
    await expectResult(bp, 'practice-2', 'revealed');
    const state = await waitForState(bp, (s) => s.xp === 6 && s.mistakes['practice-2']?.count === 1, 'revealed record');
    assert.equal(state.levels['1'].exercises['practice-2'].solved, false);
    assert.equal(state.levels['1'].exercises['practice-2'].revealed, true);
    assert.equal(state.mistakes['practice-2'].resolvedAt, undefined);
    assert.ok(await target.locator('.step-card--answer').count());
    await bp.locator('.nav-link').filter({ hasText: '错题本' }).click();
    await bp.waitForURL(/#\/mistakes$/);
    await bp.locator('.mistake-row').waitFor();
    assert.match(await bp.locator('.mistake-row').innerText(), /找 Bug：这位“新同学”哪里写错了/);
    assert.match(await bp.locator('.mistake-row').innerText(), /待解决/);
  });

  await check('错题本 -> 复习关：重新答对后错题收服、解锁徽章', async () => {
    await bp.locator('.mistake-row-action a').click();
    await bp.waitForURL(/#\/review$/);
    await bp.locator('.review-item').waitFor();
    assert.match(await bp.locator('.review-item').innerText(), /答错/);
    const target = card(bp, 'practice-2');
    await target.locator('[data-line-number="3"]').click();
    await submitCard(bp, 'practice-2');
    await expectResult(bp, 'practice-2', 'correct');
    const state = await waitForState(bp, (s) => Boolean(s.mistakes['practice-2']?.resolvedAt) && s.stats.reviewsResolved === 1, 'mistake resolved');
    assert.ok(state.badges['reviewer'], 'reviewer badge missing');
    await bp.locator('.review-complete').waitFor();
    await bp.locator('.review-run-copy').filter({ hasText: '本轮错题已经清零' }).waitFor();
  });
  assert.deepEqual(b.pageErrors, [], `console errors: ${b.pageErrors.join('\n')}`);
  await b.context.close();

  /* --------------------------------------------------------------
     Scenario C: placement test fail -> retry -> pass
     -------------------------------------------------------------- */
  const c = await session();
  const cp = c.page;

  await check('跳关测试：先失败后重试，答错不扣分', async () => {
    await cp.getByRole('button', { name: /直接挑战跳关测试/ }).click();
    const modal = cp.locator('.placement-modal');
    await modal.waitFor({ state: 'visible' });
    await clickChoice(cp, 'place-1', 'B');
    await submitCard(cp, 'place-1');
    await expectResult(cp, 'place-1', 'wrong');
    assert.equal((await readState(cp)).xp, 0, 'failed placement must not deduct XP');
    await card(cp, 'place-1').getByRole('button', { name: '再给一点思路' }).click();
    await card(cp, 'place-1').getByRole('button', { name: '查看答案与解析' }).click();
    await expectResult(cp, 'place-1', 'revealed');
    await card(cp, 'place-1').getByRole('button', { name: '下一题' }).click();
    await card(cp, 'place-2').waitFor();
    // Q2 and Q3 still need correct answers; first question was revealed so this round fails.
  });

  await check('跳关测试失败页：显示“差一点点”，可重新开始', async () => {
    // Continue the current round with correct Q2/Q3 so we can reach the result screen.
    const q2 = 'place-2';
    await card(cp, q2).waitFor();
    await clickChoice(cp, q2, 'A');
    await submitCard(cp, q2);
    await expectResult(cp, q2, 'correct');
    await card(cp, q2).getByRole('button', { name: '下一题' }).click();
    const q3 = 'place-3';
    await card(cp, q3).waitFor();
    await clickChoice(cp, q3, 'A');
    await submitCard(cp, q3);
    await expectResult(cp, q3, 'correct');
    await card(cp, q3).getByRole('button', { name: '查看测试结果' }).click();
    await cp.locator('.placement-result').waitFor();
    assert.match(await cp.locator('.placement-result h3').innerText(), /没关系，这只是热身/);
    assert.equal((await readState(cp)).xp, 0, 'failed round must leave XP at 0');
    await cp.getByRole('button', { name: '再测一次' }).click();
    await card(cp, 'place-1').waitFor();
  });

  await check('跳关测试通过：+150 XP、三星、跳关测试员徽章', async () => {
    await cp.waitForTimeout(200);
    for (const [index, id] of ['place-1', 'place-2', 'place-3'].entries()) {
      await clickChoice(cp, id, 'A');
      await submitCard(cp, id);
      await expectResult(cp, id, 'correct');
      await card(cp, id).getByRole('button', { name: index < 2 ? '下一题' : '查看测试结果' }).click();
      await cp.waitForTimeout(160);
    }
    await cp.locator('.placement-result').waitFor();
    assert.match(await cp.locator('.placement-result h3').innerText(), /直接点亮/);
    const state = await waitForState(
      cp,
      (s) => s.xp === 150 && s.levels['1']?.completedByPlacement === true && Boolean(s.badges['skip-runner']),
      'placement pass',
    );
    assert.equal(state.levels['1'].stars, 3);
    assert.ok(state.badges['hello-java']);
    assert.ok(state.badges['three-star']);
    assert.equal(state.badges['first-step'], undefined, 'placement pass should not award the reading badge');
    await cp.locator('.placement-modal').getByRole('button', { name: '打开关卡地图' }).click();
    await cp.waitForURL(/#\/map$/);
    assert.match(await cp.locator('.level-card.is-complete').first().innerText(), /三星通关/);
    await cp.locator('.map-hero-actions .btn--soft').click();
    await cp.locator('.picker-list').waitFor();
    assert.match(await cp.locator('.picker-row').first().innerText(), /已通关/);
    assert.equal(await cp.locator('.picker-row').first().getByRole('button').count(), 0);
    await cp.keyboard.press('Escape');
  });
  assert.deepEqual(c.pageErrors, [], `console errors: ${c.pageErrors.join('\n')}`);
  await c.context.close();

  /* --------------------------------------------------------------
     Scenario D: mobile layout + one working exercise
     -------------------------------------------------------------- */
  const m = await session({ width: 390, height: 844 });
  const mp = m.page;

  async function assertNoOverflow(label) {
    await mp.waitForTimeout(350);
    const widths = await mp.evaluate(() => ({
      sw: document.documentElement.scrollWidth,
      iw: window.innerWidth,
      offenders: [...document.querySelectorAll('*')]
        .map((el) => ({ cls: el.className?.toString().slice(0, 60), right: Math.round(el.getBoundingClientRect().right), left: Math.round(el.getBoundingClientRect().left) }))
        .filter((o) => o.right > window.innerWidth + 1 || o.left < -1)
        .slice(0, 5),
    }));
    assert.ok(widths.sw <= widths.iw + 1, `${label} horizontal overflow: ${JSON.stringify(widths)}`);
  }

  await check('手机端：首页无横向溢出，底部导航可用', async () => {
    await mp.locator('.hero-title').waitFor();
    assert.ok(await mp.locator('.mobile-nav').isVisible());
    assert.ok(await mp.locator('.main-nav').isHidden());
    await assertNoOverflow('home');
    await mp.waitForTimeout(600);
    await mp.screenshot({ path: `${OUT}/home-mobile-final.png`, fullPage: true });
  });

  await check('手机端：地图与关卡各阶段无横向溢出', async () => {
    await mp.locator('.mobile-nav-link').filter({ hasText: '地图' }).click();
    await mp.waitForURL(/#\/map$/);
    await mp.locator('.level-card').first().waitFor();
    await assertNoOverflow('map');
    await mp.locator('.level-card').filter({ hasText: '初识 Java' }).click();
    await mp.waitForURL(/#\/level\/1$/);
    await mp.locator('.level-hero h1').waitFor();
    await assertNoOverflow('level story');
    await mp.locator('.stage-pill').filter({ hasText: '知识讲解' }).click();
    await mp.waitForTimeout(300);
    await assertNoOverflow('level concept');
    await mp.locator('.stage-pill').filter({ hasText: '小练习' }).click();
    await mp.waitForTimeout(300);
    await assertNoOverflow('level practice');
    await mp.screenshot({ path: `${OUT}/practice-mobile-final.png`, fullPage: false });
  });

  await check('手机端：完成一道题并看到反馈', async () => {
    const target = card(mp, 'practice-1');
    await target.scrollIntoViewIfNeeded();
    await target.locator('textarea').fill('Java\n闯关\n第 1 关');
    await target.locator('.exercise-submit').click();
    await expectResult(mp, 'practice-1', 'correct');
    assert.ok(await target.locator('.feedback--correct').isVisible());
    await mp.waitForTimeout(250);
    await target.scrollIntoViewIfNeeded();
    await mp.screenshot({ path: `${OUT}/exercise-correct-mobile.png`, fullPage: false });
  });
  assert.deepEqual(m.pageErrors, [], `console errors: ${m.pageErrors.join('\n')}`);
  await m.context.close();

  await browser.close();
  console.log(`\nALL PASS (${passed.length} checks)`);
}

try {
  await main();
} catch (error) {
  await browser.close().catch(() => {});
  console.error(`\nE2E FAILED. Passed ${passed.length} checks before failure.`);
  process.exit(1);
}
