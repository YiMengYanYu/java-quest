import { course, getReadyLevel } from './content';
import type { ProgressState } from './progress';

export function getCompletedLevelIds(state: ProgressState): Set<number> {
  return new Set(
    Object.entries(state.levels)
      .filter(([, levelProgress]) => levelProgress.completed)
      .map(([id]) => Number(id)),
  );
}

export function isLevelOpen(levelId: number, state: ProgressState): boolean {
  if (state.levels[String(levelId)]?.completed) return true;
  if (levelId <= 1) return true;
  return Boolean(state.levels[String(levelId - 1)]?.completed);
}

export function isLevelComplete(levelId: number, state: ProgressState): boolean {
  return Boolean(state.levels[String(levelId)]?.completed);
}

export function getContinueLevelId(state: ProgressState): number {
  const ready = course.levels.filter((summary) => Boolean(getReadyLevel(summary.id)));
  return ready.find((summary) => !state.levels[String(summary.id)]?.completed)?.id ?? ready[0]?.id ?? 1;
}

export function areAllLevelsComplete(state: ProgressState): boolean {
  const ready = course.levels.filter((summary) => Boolean(getReadyLevel(summary.id)));
  return ready.length > 0 && ready.every((summary) => Boolean(state.levels[String(summary.id)]?.completed));
}
