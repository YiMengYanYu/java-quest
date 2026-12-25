import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = (process.env.E2E_BASE_URL ?? 'http://127.0.0.1:4173').replace(/\/$/, '');
const here = dirname(fileURLToPath(import.meta.url));
const PROJECT = resolve(here, '..');
const candidates = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean);
const CHROME = candidates.find((candidate) => existsSync(candidate));
if (!CHROME) throw new Error('Chrome was not found. Set CHROME_PATH to a Chromium-based browser executable.');
const contentDir = join(PROJECT, 'src/content');
const levels = readdirSync(contentDir)
  .filter((name) => /^level-\d{2}\.json$/.test(name))
  .sort()
  .map((name) => JSON.parse(readFileSync(join(contentDir, name), 'utf8')));
assert.equal(levels.length, 20, 'all 20 level files must exist for the full playthrough test');

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const page = await context.newPage();
const consoleErrors = [];
page.on('console', (message) => {
  if (message.type() === 'error') consoleErrors.push(message.text());
});
page.on('pageerror', (error) => consoleErrors.push(String(error)));
const STORAGE_KEY = 'java-quest-progress-v1';

async function resultOf(exerciseId) {
  return page.locator(`[data-exercise-id="${exerciseId}"]`).getAttribute('data-result');
}

async function waitForResult(exerciseId, expected = 'correct') {
  await page.waitForFunction(
    ({ id, result }) =>
      document.querySelector(`[data-exercise-id="${id}"]`)?.getAttribute('data-result') === result,
    { id: exerciseId, result: expected },
    { timeout: 6000 },
  );
}

async function answerExercise(exercise) {
  const card = page.locator(`[data-exercise-id="${exercise.id}"]`);
  await card.waitFor({ state: 'visible' });
  await card.scrollIntoViewIfNeeded();
  await page.waitForTimeout(40);

  if (exercise.type === 'single-choice' || exercise.type === 'multi-choice') {
    for (const optionId of exercise.correct) {
      await card.locator(`[data-option-id="${optionId}"]`).click();
    }
    await card.locator('.exercise-submit').click();
    await waitForResult(exercise.id);
    return;
  }

  if (exercise.type === 'predict-output') {
    await card.locator('textarea').fill(exercise.answer.join('\n'));
    await card.locator('.exercise-submit').click();
    await waitForResult(exercise.id);
    return;
  }

  if (exercise.type === 'find-bug') {
    for (const line of exercise.correctLines) {
      await card.locator(`[data-line-number="${line}"]`).click();
    }
    await card.locator('.exercise-submit').click();
    await waitForResult(exercise.id);
    return;
  }

  if (exercise.type === 'fill-blank') {
    for (const blank of exercise.blanks) {
      await card.locator(`[data-blank-id="${blank.id}"]`).click();
      const clicked = await card.evaluate((root, token) => {
        const button = [...root.querySelectorAll('.token-chip')].find(
          (candidate) => candidate.textContent?.trim() === token,
        );
        if (!button) return false;
        button.click();
        return true;
      }, blank.answer);
      assert.equal(clicked, true, `token not found for ${exercise.id}: ${blank.answer}`);
    }
    await card.locator('.exercise-submit').click();
    await waitForResult(exercise.id);
    return;
  }

  if (exercise.type === 'order-lines') {
    for (const lineId of exercise.correctOrder) {
      await card.locator(`.order-chip[data-line-id="${lineId}"]`).click();
    }
    await card.locator('.exercise-submit').click();
    await waitForResult(exercise.id);
    return;
  }

  if (exercise.type === 'short-answer') {
    await card.locator('textarea').fill(exercise.referenceAnswer);
    await card.locator('.exercise-submit').click();
    await card.locator('.feedback--rubric').waitFor({ state: 'visible' });
    const items = card.locator('.rubric-item');
    const count = await items.count();
    for (let index = 0; index < count; index += 1) await items.nth(index).click();
    await card.locator('.rubric-actions .btn--primary').click();
    await waitForResult(exercise.id);
    return;
  }

  throw new Error(`unsupported exercise type: ${exercise.type}`);
}

async function readState() {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null'), STORAGE_KEY);
}

try {
  const totalStart = Date.now();
  for (const level of levels) {
    console.log(`\nLEVEL ${String(level.id).padStart(2, '0')} · ${level.title}`);
    await page.goto(`${BASE}/#/level/${level.id}`, { waitUntil: 'networkidle' });
    await page.waitForFunction(
      (title) => document.querySelector('.level-hero h1')?.textContent?.trim() === title,
      level.title,
      { timeout: 8000 },
    );

    // Story → concept via the primary reading CTA.
    await page.locator('.section-footer .btn--primary').click();
    await page.locator('.stage-pill.is-active').filter({ hasText: '知识讲解' }).waitFor({ timeout: 5000 });
    await page.waitForTimeout(180);
    await page.locator('.section-footer .btn--primary').click();
    await page.locator('.stage-pill.is-active').filter({ hasText: '小练习' }).waitFor({ timeout: 5000 });
    await page.waitForTimeout(180);

    let solved = 0;
    for (const exercise of level.practice.exercises) {
      await answerExercise(exercise);
      solved += 1;
    }

    await page.locator('.stage-pill').filter({ hasText: '审查 AI' }).click();
    await page.waitForTimeout(180);
    await answerExercise(level.aiReview.exercise);
    solved += 1;

    await page.locator('.stage-pill').filter({ hasText: 'Boss 关' }).click();
    await page.waitForTimeout(180);
    for (const step of level.boss.steps) {
      await answerExercise(step);
      solved += 1;
    }

    await page.locator('.celebrate-modal').waitFor({ state: 'visible', timeout: 6000 });
    const heading = await page.locator('.celebrate h2').innerText();
    assert.match(heading, new RegExp(`第 ${level.id} 关，通关`));
    assert.equal(await page.locator('.celebrate-stars .is-earned').count(), 3);
    await page.locator('.celebrate-close').click();
    await page.waitForTimeout(220);

    const state = await readState();
    const lp = state.levels[String(level.id)];
    assert.equal(lp.completed, true, `level ${level.id} should be completed`);
    assert.equal(lp.stars, 3, `level ${level.id} should have 3 stars`);
    assert.equal(state.xp, level.id * 150, `unexpected XP after level ${level.id}: ${state.xp}`);
    console.log(`  PASS ${solved} exercises · ${state.xp} XP · 3 stars`);
  }

  await page.goto(`${BASE}/#/map`, { waitUntil: 'networkidle' });
  await page.locator('.level-card.is-complete').first().waitFor();
  assert.equal(await page.locator('.level-card.is-complete').count(), 20);
  assert.match(await page.locator('.map-progress-head').innerText(), /20 关全部通关/);
  const finalState = await readState();
  assert.equal(finalState.xp, 3000);
  assert.ok(finalState.badges['hello-java'] && finalState.badges['bug-hunter'] && finalState.badges['three-star']);
  assert.deepEqual(consoleErrors, [], `console errors:\n${consoleErrors.join('\n')}`);
  console.log(`\nALL 20 LEVELS PASSED — 9 exercises per level (180 answered), 3000 XP, 3 stars on every level.`);
  console.log(`Elapsed: ${((Date.now() - totalStart) / 1000).toFixed(1)}s`);
} finally {
  await browser.close();
}
