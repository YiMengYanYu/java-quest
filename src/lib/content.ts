import courseJson from '../content/course.json';
import type { Course, Exercise, ExerciseRef, Level, LevelSummary, StageId } from './types';

export const course = courseJson as unknown as Course;

const levelModules = import.meta.glob<{ default: Level }>('../content/level-*.json', { eager: true });
const loadedLevels = new Map<number, Level>();
for (const module of Object.values(levelModules)) {
  const level = module.default;
  loadedLevels.set(level.id, level);
}

export const level01 = loadedLevels.get(1) as Level;

export interface StageDefinition {
  id: StageId;
  label: string;
  shortLabel: string;
  icon: string;
  navIcon: string;
  blurb: string;
}

export const STAGES: StageDefinition[] = [
  { id: 'story', label: '情境导入', shortLabel: '启程', icon: 'flag', navIcon: 'flag', blurb: '接住 AI 的交付' },
  { id: 'concept', label: '知识讲解', shortLabel: '修炼', icon: 'book-open', navIcon: 'book-open', blurb: '拆开核心知识' },
  { id: 'practice', label: '小练习', shortLabel: '试炼', icon: 'swords', navIcon: 'swords', blurb: '5 种题型热身' },
  { id: 'ai-review', label: '审查 AI 代码', shortLabel: '火眼金睛', icon: 'bot', navIcon: 'bot', blurb: '抓出隐蔽问题' },
  { id: 'boss', label: 'Boss 关', shortLabel: 'Boss', icon: 'crown', navIcon: 'crown', blurb: '综合挑战' },
];

export const getStage = (id: StageId): StageDefinition => STAGES.find((stage) => stage.id === id) ?? STAGES[0];

const levelMap = new Map<number, LevelSummary>(course.levels.map((level) => [level.id, level]));

export function getLevelSummary(id: number): LevelSummary | undefined {
  return levelMap.get(id);
}

export function getReadyLevel(id: number): Level | null {
  const summary = levelMap.get(id);
  if (!summary || summary.status !== 'ready') return null;
  return loadedLevels.get(id) ?? null;
}

export function getReadyLevels(): Level[] {
  return course.levels
    .map((summary) => (summary.status === 'ready' ? loadedLevels.get(summary.id) : undefined))
    .filter((level): level is Level => Boolean(level));
}

export function isLevelUnlocked(levelId: number, completedLevelIds: Set<number>): boolean {
  if (levelId <= 1) return true;
  return completedLevelIds.has(levelId - 1);
}

const exerciseIndex = new Map<string, ExerciseRef>();

for (const level of getReadyLevels()) {
  for (const exercise of level.practice.exercises) {
    exerciseIndex.set(exercise.id, { exercise, levelId: level.id, sectionId: 'practice' });
  }
  exerciseIndex.set(level.aiReview.exercise.id, {
    exercise: level.aiReview.exercise,
    levelId: level.id,
    sectionId: 'ai-review',
  });
  for (const step of level.boss.steps) {
    exerciseIndex.set(step.id, { exercise: step, levelId: level.id, sectionId: 'boss' });
  }
  for (const exercise of level.placement.exercises) {
    exerciseIndex.set(exercise.id, { exercise, levelId: level.id, sectionId: 'placement' });
  }
}

export function getExercise(exerciseId: string): ExerciseRef | undefined {
  return exerciseIndex.get(exerciseId);
}

export function getRequiredExercises(level: Level) {
  return {
    practice: level.practice.exercises,
    aiReview: [level.aiReview.exercise],
    boss: level.boss.steps,
  };
}

export function getRequiredExerciseList(level: Level) {
  return [...level.practice.exercises, level.aiReview.exercise, ...level.boss.steps];
}

export function getRequiredExerciseIds(level: Level): string[] {
  return getRequiredExerciseList(level).map((exercise) => exercise.id);
}

export function getExerciseCount(level: Level): number {
  return getRequiredExerciseList(level).length;
}

export function getLevelMaxXp(level: Level): number {
  return (
    level.story.xp +
    level.concept.xp +
    level.practice.exercises.reduce((sum, exercise) => sum + exercise.xp, 0) +
    level.aiReview.exercise.xp +
    level.boss.steps.reduce((sum, exercise) => sum + exercise.xp, 0)
  );
}

export function getStageExercises(level: Level, stageId: StageId) {
  if (stageId === 'practice') return level.practice.exercises;
  if (stageId === 'ai-review') return [level.aiReview.exercise];
  if (stageId === 'boss') return level.boss.steps;
  return [];
}

export const TYPE_LABELS: Record<Exercise['type'], string> = {
  'single-choice': '单选题',
  'multi-choice': '多选题',
  'predict-output': '预测输出',
  'find-bug': '找 Bug',
  'fill-blank': '代码填空',
  'order-lines': '代码排序',
  'short-answer': '解释为什么',
};

export const TYPE_ICONS: Record<Exercise['type'], string> = {
  'single-choice': 'circle-dot',
  'multi-choice': 'list-checks',
  'predict-output': 'play',
  'find-bug': 'bug',
  'fill-blank': 'pencil-line',
  'order-lines': 'list-ordered',
  'short-answer': 'message-square-text',
};
