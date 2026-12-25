import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const here = dirname(fileURLToPath(import.meta.url));
const project = resolve(here, '..');
const content = JSON.parse(readFileSync(join(project, 'src/content/level-01.json'), 'utf8'));
const contentDir = join(project, 'src/content');
const allLevels = readdirSync(contentDir)
  .filter((name) => /^level-\d{2}\.json$/.test(name))
  .sort()
  .map((name) => JSON.parse(readFileSync(join(contentDir, name), 'utf8')));
const work = join(project, '..', '_analysis', 'java8-check');

function findJdk8() {
  const candidates = [
    process.env.JAVA8_HOME,
    join(project, '..', '_tools', 'jdk8', 'jdk8u514-b01'),
    'C:/Program Files/Java/jdk1.8.0_202',
    'C:/Program Files/Java/jdk1.8.0_181',
    'C:/Program Files/Eclipse Adoptium/jdk8u',
  ].filter(Boolean);
  for (const base of candidates) {
    const javac = join(base, 'bin', process.platform === 'win32' ? 'javac.exe' : 'javac');
    const java = join(base, 'bin', process.platform === 'win32' ? 'java.exe' : 'java');
    if (existsSync(javac) && existsSync(java)) return { javac, java, base };
  }
  throw new Error('JDK 8 not found. Set JAVA8_HOME to a Java 8 JDK before running validate:java.');
}

const jdk = findJdk8();
const versionProbe = spawnSync(jdk.javac, ['-version'], { encoding: 'utf8' });
const version = `${versionProbe.stdout ?? ''}${versionProbe.stderr ?? ''}`.trim().split(/\r?\n/)[0];
assert.match(version, /^javac 1\.8\./, `validator must use JDK 8, got: ${version}`);
rmSync(work, { recursive: true, force: true });
mkdirSync(work, { recursive: true });

function findBlock(filename) {
  return content.concept.blocks.find((block) => block.type === 'code' && block.filename === filename);
}
function findExercise(id) {
  const all = [
    ...content.practice.exercises,
    content.aiReview.exercise,
    ...content.boss.steps,
    ...content.placement.exercises,
  ];
  const exercise = all.find((item) => item.id === id);
  assert.ok(exercise, `exercise not found: ${id}`);
  return exercise;
}

function fillExercise(id, tokens) {
  const exercise = findExercise(id);
  assert.equal(tokens.length, exercise.blanks.length);
  return exercise.template
    .join('\n')
    .replace(/\{\{(\d+)\}\}/g, (_, index) => tokens[Number(index) - 1]);
}

function orderExercise(id) {
  const exercise = findExercise(id);
  const lineById = new Map(exercise.lines.map((line) => [line.id, line.text]));
  return exercise.correctOrder.map((lineId) => lineById.get(lineId)).join('\n');
}

const cases = [];

// Content code blocks that are intended to run.
const helloWorld = findBlock('HelloWorld.java');
assert.ok(helloWorld, 'HelloWorld.java content block missing');
cases.push({
  name: 'HelloWorld.java (knowledge block)',
  fileName: 'HelloWorld.java',
  className: 'HelloWorld',
  source: helloWorld.code.join('\n') + '\n',
  output: '欢迎来到 Java 闯关！',
});

const printDemo = findBlock('PrintDemo.java');
assert.ok(printDemo, 'PrintDemo.java content block missing');
cases.push({
  name: 'PrintDemo.java (print / println / escapes)',
  fileName: 'PrintDemo.java',
  className: 'PrintDemo',
  source: printDemo.code.join('\n') + '\n',
  output: '第一行\n第二行，还在同一行。\n他说："Java 闯关，开始！"\n路径：D:\\code\\HelloWorld.java',
});

const notes = findBlock('Notes.java');
assert.ok(notes, 'Notes.java content block missing');
cases.push({
  name: 'Notes.java (three comment forms + javadoc)',
  fileName: 'Notes.java',
  className: 'Notes',
  source: notes.code.join('\n') + '\n',
  output: '95',
});

cases.push({
  name: 'practice-1 OutputQuiz.java',
  fileName: 'OutputQuiz.java',
  className: 'OutputQuiz',
  source: findExercise('practice-1').code.join('\n') + '\n',
  output: 'Java\n闯关\n第 1 关',
});

cases.push({
  name: 'practice-3 filled blank → HelloJava.java',
  fileName: 'HelloJava.java',
  className: 'HelloJava',
  source: fillExercise('practice-3', ['class', 'args', 'println']) + '\n',
  output: 'Hello, Java',
});

cases.push({
  name: 'practice-4 correct order → Journey.java',
  fileName: 'Journey.java',
  className: 'Journey',
  source: orderExercise('practice-4') + '\n',
  output: 'Java 8\n出发！',
});

cases.push({
  name: 'boss-1 / boss-3 Welcome.java',
  fileName: 'Welcome.java',
  className: 'Welcome',
  source: findExercise('boss-1').code.join('\n') + '\n',
  output: '欢迎来到果香小铺！',
});

cases.push({
  name: 'placement-2 Ticket.java',
  fileName: 'Ticket.java',
  className: 'Ticket',
  source: findExercise('place-2').code.join('\n') + '\n',
  output: 'AB\nC',
});

cases.push({
  name: 'Boss-3 option F: varargs main is a valid Java 8 entry signature',
  fileName: 'VarWelcome.java',
  className: 'VarWelcome',
  source: 'public class VarWelcome {\n    public static void main(String... args) {\n        System.out.println("varargs main works");\n    }\n}\n',
  output: 'varargs main works',
});

const failureCases = [
  {
    name: 'story HelloShop.java contains printLine and should fail to compile',
    fileName: 'HelloShop.java',
    className: 'HelloShop',
    source: content.story.blocks.find((block) => block.type === 'code' && block.filename === 'HelloShop.java').code.join('\n') + '\n',
  },
  {
    name: 'practice-2 Hello.java contains printLine and should fail to compile',
    fileName: 'Hello.java',
    className: 'Hello',
    source: findExercise('practice-2').codeLines.join('\n') + '\n',
  },
  {
    name: 'ai review file name casing mismatch should fail to compile (case-sensitive check)',
    fileName: 'Scorereport.java',
    className: 'ScoreReport',
    source: findExercise('ai-review-1').code.join('\n') + '\n',
  },
];

function normalize(value) {
  return value.replace(/\r\n?/g, '\n').replace(/\s+$/u, '');
}

let passed = 0;
for (const [index, testCase] of cases.entries()) {
  const dir = join(work, `case-${index + 1}`);
  mkdirSync(dir, { recursive: true });
  const sourcePath = join(dir, testCase.fileName);
  writeFileSync(sourcePath, testCase.source, 'utf8');
  try {
    execFileSync(
      jdk.javac,
      ['-encoding', 'UTF-8', '-d', dir, sourcePath],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    );
  } catch (error) {
    throw new Error(`${testCase.name} failed to compile:\n${error.stderr ?? error.message}`);
  }
  const output = execFileSync(
    jdk.java,
    ['-Dfile.encoding=UTF-8', '-cp', dir, testCase.className],
    { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
  );
  assert.equal(normalize(output), normalize(testCase.output), `${testCase.name} printed unexpected output`);
  passed += 1;
  console.log(`PASS  ${testCase.name}`);
}

for (const [index, testCase] of failureCases.entries()) {
  const dir = join(work, `fail-${index + 1}`);
  mkdirSync(dir, { recursive: true });
  const sourcePath = join(dir, testCase.fileName);
  writeFileSync(sourcePath, testCase.source, 'utf8');
  let failed = false;
  try {
    execFileSync(jdk.javac, ['-encoding', 'UTF-8', '-d', dir, sourcePath], { stdio: 'ignore' });
  } catch {
    failed = true;
  }
  if (testCase.fileName === 'Scorereport.java') {
    // On a case-insensitive filesystem javac may resolve the file; the JLS
    // rule is still the lesson, so only warn if this platform accepts it.
    if (!failed) {
      console.log(`WARN  ${testCase.name} (this host's filesystem is case-insensitive)`);
      continue;
    }
  } else {
    assert.equal(failed, true, `${testCase.name} unexpectedly compiled`);
  }
  passed += 1;
  console.log(`PASS  ${testCase.name}`);
}

// Compile every concept Java class across all 20 levels. Story code may contain
// deliberate teaching bugs; concept code is expected to be valid Java 8.
for (const level of allLevels) {
  let conceptIndex = 0;
  for (const block of level.concept.blocks) {
    if (block.type !== 'code' || !block.filename?.endsWith('.java')) continue;
    const source = block.code.join('\n') + '\n';
    if (!/\b(class|interface|enum)\s+[A-Za-z_$][\w$]*/.test(source)) continue;
    conceptIndex += 1;
    const dir = join(work, `concept-l${level.id}-${conceptIndex}`);
    mkdirSync(dir, { recursive: true });
    const sourcePath = join(dir, block.filename);
    writeFileSync(sourcePath, source, 'utf8');
    try {
      execFileSync(jdk.javac, ['-encoding', 'UTF-8', '-d', dir, sourcePath], { stdio: 'ignore' });
    } catch {
      throw new Error(`Level ${level.id} concept code ${block.filename} failed to compile with Java 8`);
    }
    passed += 1;
    console.log(`PASS  L${String(level.id).padStart(2, '0')} concept ${block.filename}`);
  }

  for (const exercise of level.practice.exercises) {
    if (exercise.type !== 'predict-output') continue;
    const className = exercise.filename.replace(/\.java$/, '');
    const dir = join(work, `predict-l${level.id}-${exercise.id}`);
    mkdirSync(dir, { recursive: true });
    const sourcePath = join(dir, exercise.filename);
    writeFileSync(sourcePath, exercise.code.join('\n') + '\n', 'utf8');
    try {
      execFileSync(jdk.javac, ['-encoding', 'UTF-8', '-d', dir, sourcePath], { stdio: 'ignore' });
    } catch {
      throw new Error(`Level ${level.id} ${exercise.id} failed to compile with Java 8`);
    }
    const output = execFileSync(
      jdk.java,
      ['-Dfile.encoding=UTF-8', '-cp', dir, className],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    );
    assert.equal(
      normalize(output),
      normalize(exercise.answer.join('\n')),
      `Level ${level.id} ${exercise.id} printed unexpected output`,
    );
    passed += 1;
    console.log(`PASS  L${String(level.id).padStart(2, '0')} ${exercise.id} predict-output matches Java 8 run`);
  }
}

console.log(`\nJava 8 validation OK — ${passed} checks with ${version} (${jdk.base}).`);
