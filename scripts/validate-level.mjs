import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const rawId = process.argv[2];
if (!rawId) throw new Error('Usage: node scripts/validate-level.mjs <level-number>');
const levelId = Number(rawId);
assert.ok(Number.isInteger(levelId) && levelId >= 1 && levelId <= 20, 'level number must be 1-20');
const base = new URL('../src/content/', import.meta.url);
const course = JSON.parse(await readFile(new URL('course.json', base), 'utf8'));
const fileName = `level-${String(levelId).padStart(2, '0')}.json`;
const level = JSON.parse(await readFile(new URL(fileName, base), 'utf8'));
const summary = course.levels.find((item) => item.id === levelId);
assert.ok(summary, `course.json has no level ${levelId}`);
assert.equal(level.schemaVersion, 1);
assert.equal(level.id, levelId);
assert.equal(level.part, summary.part);
assert.equal(level.title, summary.title);
assert.equal(level.chapterRef, summary.chapterRef);
assert.equal(level.accent, summary.accent);
assert.equal(level.xp, 150, `${fileName} must use xp = 150`);
assert.equal(level.minutes > 0, true);
for (const key of ['headline', 'intro', 'difficulty']) assert.ok(typeof level[key] === 'string' && level[key].trim());

const allowedBlockTypes = new Set(['paragraph', 'heading', 'list', 'code', 'terminal', 'callout', 'flow', 'anatomy', 'table', 'pitfalls', 'takeaways', 'quote']);
const iconNames = new Set([
  'terminal','file-code','file-text','shield','shield-check','bot','flag','book-open','swords','crown','cog','package','play','monitor','eye','keyboard','square-code','languages','braces','git-branch','split','repeat','rotate-cw','layout-grid','boxes','puzzle','type','network','shuffle','diamond','layers','box','folder','cpu','target','compass','rocket','refresh','zap','star','lightbulb','brain','clock','award','trophy','circle-dot','list-checks','list-ordered','bug','pencil-line','message-square-text','info','triangle-alert','circle-help','check-circle','check',
]);
const allText = [];
function checkInlineText(value, where) {
  assert.equal(typeof value, 'string', `${where}: expected string`);
  assert.ok(value.trim(), `${where}: empty string`);
  allText.push(value);
  assert.equal(/<script|javascript:|onerror=/i.test(value), false, `${where}: raw HTML not allowed`);
}
function checkIcon(value, where) {
  assert.ok(typeof value === 'string' && value.length > 0, `${where}: missing icon`);
  assert.ok(iconNames.has(value), `${where}: unknown icon "${value}"`);
}
function checkBlocks(blocks, where, { story = false } = {}) {
  assert.ok(Array.isArray(blocks) && blocks.length >= (story ? 7 : 12), `${where}: need meaningful blocks`);
  const types = {};
  for (const block of blocks) {
    assert.ok(block && allowedBlockTypes.has(block.type), `${where}: bad block type ${block?.type}`);
    types[block.type] = (types[block.type] ?? 0) + 1;
    if (block.text) checkInlineText(block.text, `${where}.text`);
    if (block.title) checkInlineText(block.title, `${where}.title`);
    if (block.caption) checkInlineText(block.caption, `${where}.caption`);
    if (block.type === 'heading') {
      assert.ok(typeof block.text === 'string' && block.text.trim(), `${where}: empty heading`);
    }
    if (block.type === 'paragraph') {
      assert.ok(typeof block.text === 'string' && block.text.trim().length >= 8, `${where}: paragraph too short`);
    }
    if (block.type === 'code') {
      assert.ok(Array.isArray(block.code) && block.code.length >= 2, `${where}: code must be an array of lines`);
      assert.ok(block.code.every((line) => typeof line === 'string'), `${where}: non-string code line`);
      if (!story && block.filename?.endsWith('.java')) {
        const code = block.code.join('\n');
        const className = block.filename.replace(/\.java$/, '');
        assert.ok(new RegExp(`\\b(class|interface|enum)\\s+${className}\\b`).test(code), `${where}: ${block.filename} code should declare ${className}`);
      }
    }
    if (block.type === 'callout') {
      assert.ok(['info', 'tip', 'warn', 'success'].includes(block.tone), `${where}: bad callout tone`);
      checkInlineText(block.text, `${where}.callout.text`);
      if (block.badge) checkInlineText(block.badge, `${where}.callout.badge`);
    }
    if (block.type === 'flow') {
      assert.ok(Array.isArray(block.steps) && block.steps.length >= 3, `${where}: flow needs 3+ steps`);
      for (const step of block.steps) {
        checkIcon(step.icon, `${where}.flow.icon`);
        checkInlineText(step.title, `${where}.flow.title`);
        checkInlineText(step.subtitle, `${where}.flow.subtitle`);
      }
      if (block.caption) checkInlineText(block.caption, `${where}.flow.caption`);
    }
    if (block.type === 'terminal') {
      assert.ok(Array.isArray(block.transcript) && block.transcript.length >= 1, `${where}: terminal transcript empty`);
      for (const row of block.transcript) {
        assert.ok(['command', 'output', 'comment'].includes(row.kind), `${where}: bad terminal row`);
        if (row.kind === 'output') assert.ok(Array.isArray(row.lines) && row.lines.length > 0 && row.lines.every((line) => typeof line === 'string'));
        else assert.ok(typeof row.text === 'string' && row.text.trim());
      }
    }
    if (block.type === 'anatomy') {
      assert.ok(Array.isArray(block.items) && block.items.length >= 2);
      for (const item of block.items) {
        for (const key of ['token', 'label', 'desc']) assert.ok(typeof item[key] === 'string' && item[key].trim(), `${where}: anatomy.${key}`);
      }
    }
    if (block.type === 'table') {
      assert.ok(Array.isArray(block.headers) && block.headers.length >= 2);
      assert.ok(Array.isArray(block.rows) && block.rows.length >= 2);
      for (const row of block.rows) {
        assert.equal(row.length, block.headers.length, `${where}: table row width mismatch`);
        for (const cell of row) checkInlineText(cell, `${where}.table.cell`);
      }
    }
    if (block.type === 'pitfalls') {
      assert.ok(Array.isArray(block.items) && block.items.length >= 2);
      for (const item of block.items) {
        checkIcon(item.icon, `${where}.pitfall.icon`);
        checkInlineText(item.title, `${where}.pitfall.title`);
        checkInlineText(item.text, `${where}.pitfall.text`);
        checkInlineText(item.fix, `${where}.pitfall.fix`);
      }
    }
    if (block.type === 'takeaways') {
      assert.ok(Array.isArray(block.items) && block.items.length >= 3);
      for (const item of block.items) checkInlineText(item, `${where}.takeaway`);
    }
    if (block.type === 'list') {
      assert.ok(Array.isArray(block.items) && block.items.length >= 2);
      for (const item of block.items) checkInlineText(item, `${where}.list`);
    }
    if (block.type === 'quote') {
      checkInlineText(block.text, `${where}.quote`);
      if (block.source) checkInlineText(block.source, `${where}.quote.source`);
    }
  }
  return types;
}

assert.equal(level.objectives.length, 4);
for (const objective of level.objectives) {
  checkIcon(objective.icon, 'objective.icon');
  checkInlineText(objective.title, 'objective.title');
  checkInlineText(objective.text, 'objective.text');
}
for (const section of ['story', 'concept', 'practice', 'aiReview', 'boss', 'placement']) assert.ok(level[section], `missing section ${section}`);
assert.equal(level.story.xp, 5);
assert.equal(level.concept.xp, 10);
assert.ok(level.story.kicker && level.story.title && level.concept.kicker && level.concept.title && level.concept.subtitle);
const storyTypes = checkBlocks(level.story.blocks, 'story.blocks', { story: true });
const conceptTypes = checkBlocks(level.concept.blocks, 'concept.blocks');
assert.ok(storyTypes.flow >= 1, 'story needs a route flow');
assert.ok((conceptTypes.flow ?? 0) + (conceptTypes.anatomy ?? 0) >= 1, 'concept needs a flow or anatomy diagram');
assert.ok((conceptTypes.table ?? 0) >= 1, 'concept needs a comparison table');
assert.ok((conceptTypes.callout ?? 0) >= 2, 'concept needs at least two callouts (e.g. supplement/version)');
assert.ok((conceptTypes.pitfalls ?? 0) + (conceptTypes.anatomy ?? 0) >= 1, 'concept needs pitfalls or anatomy');
assert.ok((conceptTypes.takeaways ?? 0) >= 1, 'concept needs takeaways');
assert.ok((conceptTypes.heading ?? 0) >= 4, 'concept needs at least 4 subheadings');

const ids = new Set();
function validateExercise(exercise, where, expectedXp, allowedTypes, requireIndent = false) {
  assert.ok(exercise && typeof exercise.id === 'string' && exercise.id.length > 0, `${where}: missing id`);
  assert.equal(ids.has(exercise.id), false, `${where}: duplicate id ${exercise.id}`);
  ids.add(exercise.id);
  assert.ok(allowedTypes.includes(exercise.type), `${where}: type ${exercise.type} not allowed here`);
  assert.equal(exercise.xp, expectedXp, `${where}: xp must be ${expectedXp}`);
  for (const key of ['title', 'prompt', 'hint', 'insight', 'explanation']) checkInlineText(exercise[key], `${where}.${key}`);
  assert.ok(exercise.answer !== undefined);
  if (Array.isArray(exercise.answer)) exercise.answer.forEach((line) => assert.equal(typeof line, 'string'));
  else assert.equal(typeof exercise.answer, 'string');
  if (exercise.aiClaim) checkInlineText(exercise.aiClaim, `${where}.aiClaim`);
  if (exercise.filename) checkInlineText(exercise.filename, `${where}.filename`);

  if (exercise.type === 'single-choice' || exercise.type === 'multi-choice') {
    assert.ok(Array.isArray(exercise.options) && exercise.options.length >= 4, `${where}: needs 4+ options`);
    assert.equal(new Set(exercise.options.map((option) => option.id)).size, exercise.options.length);
    for (const option of exercise.options) {
      assert.ok(/^[A-Z]$/.test(option.id), `${where}: option ids must be letters`);
      checkInlineText(option.label, `${where}.option.${option.id}`);
    }
    assert.ok(Array.isArray(exercise.correct) && exercise.correct.length >= 1);
    assert.ok(exercise.correct.every((id) => exercise.options.some((option) => option.id === id)));
    if (exercise.type === 'single-choice') assert.equal(exercise.correct.length, 1);
    if (exercise.type === 'multi-choice') assert.ok(exercise.correct.length >= 2, `${where}: multi-choice needs 2+ correct options`);
    if (exercise.code) assert.ok(Array.isArray(exercise.code) && exercise.code.every((line) => typeof line === 'string'));
  } else if (exercise.type === 'predict-output') {
    assert.ok(Array.isArray(exercise.code) && exercise.code.length >= 3, `${where}: predict-output needs complete Java code`);
    assert.ok(exercise.filename?.endsWith('.java'), `${where}: predict-output needs a .java filename`);
    assert.ok(Array.isArray(exercise.answer) && exercise.answer.length >= 1, `${where}: predict-output answer must be an array of output lines`);
    const source = exercise.code.join('\n');
    const className = exercise.filename.replace(/\.java$/, '');
    assert.ok(new RegExp(`public\\s+class\\s+${className}\\b`).test(source), `${where}: predict-output code must be a complete public class ${className}`);
    assert.ok(/public\s+static\s+void\s+main\s*\(/.test(source), `${where}: predict-output needs a main method`);
    assert.ok(/\}\s*$/.test(source), `${where}: predict-output source must close its class`);
  } else if (exercise.type === 'find-bug') {
    assert.ok(Array.isArray(exercise.codeLines) && exercise.codeLines.length >= 3);
    assert.ok(exercise.codeLines.every((line) => typeof line === 'string'));
    assert.ok(Array.isArray(exercise.correctLines) && exercise.correctLines.length >= 1);
    assert.ok(exercise.correctLines.every((line) => Number.isInteger(line) && line >= 1 && line <= exercise.codeLines.length));
  } else if (exercise.type === 'fill-blank') {
    assert.ok(Array.isArray(exercise.template) && exercise.template.length >= 3);
    assert.ok(Array.isArray(exercise.blanks) && exercise.blanks.length >= 2);
    assert.ok(Array.isArray(exercise.bank) && exercise.bank.length >= exercise.blanks.length);
    assert.equal(new Set(exercise.bank).size, exercise.bank.length, `${where}: bank tokens should be unique`);
    for (const blank of exercise.blanks) {
      assert.ok(exercise.bank.includes(blank.answer), `${where}: blank answer missing from bank`);
      assert.ok(exercise.template.join('\n').includes(`{{${blank.id}}}`), `${where}: template missing blank ${blank.id}`);
    }
    for (const token of exercise.bank) assert.ok(typeof token === 'string' && token.trim());
  } else if (exercise.type === 'order-lines') {
    assert.ok(Array.isArray(exercise.lines) && exercise.lines.length >= 4);
    assert.ok(exercise.lines.every((line) => line.id && typeof line.text === 'string'));
    assert.equal(exercise.lines.length, exercise.correctOrder.length);
    assert.deepEqual([...exercise.correctOrder].sort(), exercise.lines.map((line) => line.id).sort());
    if (requireIndent) {
      assert.ok(exercise.lines.some((line) => /^\s{2,}\S/.test(line.text)), `${where}: practice order-lines should preserve code indentation in at least one line`);
    }
  } else if (exercise.type === 'short-answer') {
    assert.ok(Array.isArray(exercise.rubric) && exercise.rubric.length >= 2);
    assert.equal(new Set(exercise.rubric.map((item) => item.id)).size, exercise.rubric.length);
    for (const item of exercise.rubric) {
      assert.ok(item.id && typeof item.label === 'string' && item.label.trim());
      if (item.hint) checkInlineText(item.hint, `${where}.rubric.hint`);
    }
    assert.ok(typeof exercise.referenceAnswer === 'string' && exercise.referenceAnswer.trim());
  } else {
    throw new Error(`${where}: unsupported type ${exercise.type}`);
  }
}

assert.equal(level.practice.exercises.length, 5);
const practiceTypes = level.practice.exercises.map((exercise) => exercise.type).sort();
assert.deepEqual(practiceTypes, ['fill-blank', 'find-bug', 'order-lines', 'predict-output', 'short-answer']);
for (const exercise of level.practice.exercises) {
  validateExercise(exercise, `practice.${exercise.id}`, 15, practiceTypes, exercise.type === 'order-lines');
}
validateExercise(level.aiReview.exercise, 'aiReview', 20, ['multi-choice']);
assert.ok(level.aiReview.exercise.code && level.aiReview.exercise.filename?.endsWith('.java'));
assert.ok(level.aiReview.exercise.aiClaim, 'AI review needs an aiClaim quote');
assert.equal(level.boss.steps.length, 3);
const bossSpec = [
  { type: 'single-choice', xp: 15 },
  { type: 'order-lines', xp: 15 },
  { type: 'multi-choice', xp: 10 },
];
level.boss.steps.forEach((step, index) => validateExercise(step, `boss[${index}]`, bossSpec[index].xp, [bossSpec[index].type]));
assert.equal(level.placement.exercises.length, 3);
for (const exercise of level.placement.exercises) validateExercise(exercise, `placement.${exercise.id}`, 0, ['single-choice']);
assert.ok(level.placement.intro.includes('3 题全部独立答对'));

const totalXp = 5 + 10 + level.practice.exercises.reduce((sum, exercise) => sum + exercise.xp, 0) + level.aiReview.exercise.xp + level.boss.steps.reduce((sum, step) => sum + step.xp, 0);
assert.equal(totalXp, 150);
assert.equal(level.xp, totalXp);
assert.ok(!JSON.stringify(level).includes('printIn'), 'Do not use the font-confusable printIn case; use printLine instead');
assert.ok(!JSON.stringify(level).includes('keywords'), 'short-answer uses rubric, not keyword matching');

console.log(`${fileName}: OK — ${level.title} · Level ${levelId} · XP ${totalXp} · practice ${practiceTypes.join(', ')} · 12 exercises · ${Object.values(storyTypes).reduce((a, b) => a + b, 0) + Object.values(conceptTypes).reduce((a, b) => a + b, 0)} blocks`);
