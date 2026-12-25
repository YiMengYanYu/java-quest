import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const here = dirname(fileURLToPath(import.meta.url));
const course = JSON.parse(await readFile(new URL('../src/content/course.json', import.meta.url), 'utf8'));

assert.equal(course.schemaVersion, 1);
assert.equal(course.levels.length, 20, 'course outline should contain 20 levels');
assert.deepEqual(course.levels.map((item) => item.id), Array.from({ length: 20 }, (_, index) => index + 1));
for (const item of course.levels) {
  assert.equal(item.status, 'ready', `level ${item.id} should be ready`);
  assert.equal(item.xp, 150, `level ${item.id} summary XP should be 150`);
  for (const key of ['part', 'chapterRef', 'title', 'hook', 'summary', 'prerequisites']) {
    assert.ok(typeof item[key] === 'string' && item[key].trim().length > 0, `level ${item.id} missing ${key}`);
  }
  assert.ok(item.topics.length >= 4, `level ${item.id} needs a useful topic preview`);
}
assert.equal(course.badges.length, 6);
assert.equal(new Set(course.badges.map((badge) => badge.id)).size, 6);
assert.deepEqual(
  course.levels.slice(0, 11).map((item) => item.part),
  Array(11).fill('基础篇'),
);
assert.deepEqual(
  course.levels.slice(11).map((item) => item.part),
  Array(9).fill('面向对象篇'),
);

let totalExercises = 0;
let totalBlocks = 0;
const visibleTitles = [];
const globalExerciseIds = new Set();
for (let levelId = 1; levelId <= 20; levelId += 1) {
  const output = execFileSync(process.execPath, [join(here, 'validate-level.mjs'), String(levelId)], {
    encoding: 'utf8',
  }).trim();
  console.log(output);
  visibleTitles.push(output);
  const fileNumber = String(levelId).padStart(2, '0');
  const level = JSON.parse(await readFile(new URL(`../src/content/level-${fileNumber}.json`, import.meta.url), 'utf8'));
  const exerciseIds = [
    ...level.practice.exercises,
    level.aiReview.exercise,
    ...level.boss.steps,
    ...level.placement.exercises,
  ].map((exercise) => exercise.id);
  for (const exerciseId of exerciseIds) {
    assert.equal(globalExerciseIds.has(exerciseId), false, `duplicate exercise id across levels: ${exerciseId}`);
    globalExerciseIds.add(exerciseId);
  }
  totalExercises +=
    level.practice.exercises.length + 1 + level.boss.steps.length + level.placement.exercises.length;
  totalBlocks += level.story.blocks.length + level.concept.blocks.length;
}

console.log(`\nContent OK — 20 ready levels · ${totalExercises} exercises · ${totalBlocks} story/concept blocks · 6 badges.`);
console.log(`All level XP totals are 150 (${20 * 150} XP available).`);
