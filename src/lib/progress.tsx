import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { notifications } from '@mantine/notifications';
import {
  STAGES,
  course,
  getExercise,
  getLevelMaxXp,
  getReadyLevel,
  getRequiredExerciseIds,
  getLevelSummary,
} from './content';
import type { Level, StageId } from './types';

export const PROGRESS_STORAGE_KEY = 'java-quest-progress-v1';
export const PROGRESS_VERSION = 1;

export interface ExerciseRecord {
  attempts: number;
  wrongCount: number;
  completed: boolean;
  solved: boolean;
  revealed: boolean;
  completedAt?: string;
  xpAwarded: number;
  firstTryCorrect?: boolean;
}

export interface LevelProgress {
  started: boolean;
  startedAt?: string;
  sections: Partial<Record<StageId, boolean>>;
  exercises: Record<string, ExerciseRecord>;
  completed?: boolean;
  completedAt?: string;
  stars?: number;
  completedByPlacement?: boolean;
}

export interface MistakeRecord {
  exerciseId: string;
  levelId: number;
  sectionId: StageId | 'placement';
  title: string;
  count: number;
  lastWrongAt: string;
  resolvedAt?: string;
  lastAnswer?: string;
}

export interface ProgressStats {
  attempts: number;
  correct: number;
  wrong: number;
  reviewsResolved: number;
  reveals: number;
}

export interface ProgressState {
  version: number;
  xp: number;
  levels: Record<string, LevelProgress>;
  mistakes: Record<string, MistakeRecord>;
  badges: Record<string, string>;
  stats: ProgressStats;
  updatedAt: string;
}

export interface WrongAttemptPayload {
  exerciseId: string;
  levelId: number;
  sectionId: StageId | 'placement';
  title: string;
  answer: string;
  affectsLevel: boolean;
}

interface ProgressContextValue {
  state: ProgressState;
  startLevel: (levelId: number) => void;
  completeReadingSection: (levelId: number, stageId: StageId, xp: number) => void;
  recordWrongAttempt: (payload: WrongAttemptPayload) => void;
  completeExercise: (payload: {
    exerciseId: string;
    levelId: number;
    sectionId: StageId;
    xp: number;
    solved: boolean;
  }) => void;
  passPlacement: (levelId: number) => void;
  resolveMistake: (exerciseId: string) => void;
  clearMistake: (exerciseId: string) => void;
  importProgress: (raw: unknown) => boolean;
  resetProgress: () => void;
  exportProgress: () => Record<string, unknown>;
}

const nowIso = () => new Date().toISOString();

export function createEmptyProgress(): ProgressState {
  return {
    version: PROGRESS_VERSION,
    xp: 0,
    levels: {},
    mistakes: {},
    badges: {},
    stats: { attempts: 0, correct: 0, wrong: 0, reviewsResolved: 0, reveals: 0 },
    updatedAt: nowIso(),
  };
}

const emptyLevel = (): LevelProgress => ({ started: false, sections: {}, exercises: {} });

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function safeString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function safeBool(value: unknown): boolean {
  return value === true;
}

function nonNegativeInt(value: unknown, fallback = 0): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(0, Math.min(10_000_000, Math.floor(value)));
}

/**
 * Keep imported or cached progress trusted enough for the UI.
 * Unknown levels, exercises, badges, and stage keys are discarded.
 */
export function sanitizeProgress(raw: unknown): ProgressState | null {
  if (!isRecord(raw) || raw.version !== PROGRESS_VERSION) return null;
  if (!isRecord(raw.levels) || !isRecord(raw.mistakes) || !isRecord(raw.badges) || !isRecord(raw.stats)) return null;

  const base = createEmptyProgress();
  base.xp = nonNegativeInt(raw.xp);
  base.updatedAt = safeString(raw.updatedAt, nowIso());

  const knownLevelIds = new Set(course.levels.map((level) => level.id));
  const stageIds = new Set<StageId>(STAGES.map((stage) => stage.id));
  const badgeIds = new Set(course.badges.map((badge) => badge.id));

  const levels: Record<string, LevelProgress> = {};
  for (const [levelKey, levelValue] of Object.entries(raw.levels)) {
    const levelId = Number(levelKey);
    if (!Number.isInteger(levelId) || !knownLevelIds.has(levelId) || !isRecord(levelValue)) continue;
    const lp: LevelProgress = emptyLevel();
    lp.started = safeBool(levelValue.started);
    if (typeof levelValue.startedAt === 'string') lp.startedAt = levelValue.startedAt;

    if (isRecord(levelValue.sections)) {
      for (const [stageKey, stageValue] of Object.entries(levelValue.sections)) {
        if (stageIds.has(stageKey as StageId) && typeof stageValue === 'boolean') {
          lp.sections[stageKey as StageId] = stageValue;
        }
      }
    }

    if (isRecord(levelValue.exercises)) {
      for (const [exerciseId, recordValue] of Object.entries(levelValue.exercises)) {
        const ref = getExercise(exerciseId);
        if (!ref || ref.levelId !== levelId || !isRecord(recordValue)) continue;
        const solved = safeBool(recordValue.solved);
        const completed = safeBool(recordValue.completed);
        const rec: ExerciseRecord = {
          attempts: nonNegativeInt(recordValue.attempts),
          wrongCount: nonNegativeInt(recordValue.wrongCount),
          completed,
          solved: completed && solved,
          revealed: completed && !solved,
          xpAwarded: nonNegativeInt(recordValue.xpAwarded),
        };
        if (typeof recordValue.completedAt === 'string') rec.completedAt = recordValue.completedAt;
        if (typeof recordValue.firstTryCorrect === 'boolean') rec.firstTryCorrect = recordValue.firstTryCorrect;
        lp.exercises[exerciseId] = rec;
      }
    }

    lp.completed = safeBool(levelValue.completed);
    if (typeof levelValue.completedAt === 'string') lp.completedAt = levelValue.completedAt;
    if (lp.completed) {
      lp.completedByPlacement = safeBool(levelValue.completedByPlacement);
      const stars = nonNegativeInt(levelValue.stars);
      lp.stars = stars >= 1 && stars <= 3 ? stars : 1;
    }
    levels[levelKey] = lp;
  }
  base.levels = levels;

  const mistakes: Record<string, MistakeRecord> = {};
  for (const [exerciseId, mistakeValue] of Object.entries(raw.mistakes)) {
    const ref = getExercise(exerciseId);
    if (!ref || !isRecord(mistakeValue)) continue;
    const lastWrongAt = safeString(mistakeValue.lastWrongAt, nowIso());
    const rec: MistakeRecord = {
      exerciseId,
      levelId: ref.levelId,
      sectionId: ref.sectionId,
      title: safeString(mistakeValue.title, ref.exercise.title),
      count: Math.max(1, nonNegativeInt(mistakeValue.count, 1)),
      lastWrongAt,
    };
    if (typeof mistakeValue.resolvedAt === 'string') rec.resolvedAt = mistakeValue.resolvedAt;
    if (typeof mistakeValue.lastAnswer === 'string') rec.lastAnswer = mistakeValue.lastAnswer;
    mistakes[exerciseId] = rec;
  }
  base.mistakes = mistakes;

  const badges: Record<string, string> = {};
  for (const [badgeId, unlockedAt] of Object.entries(raw.badges)) {
    if (badgeIds.has(badgeId) && typeof unlockedAt === 'string') badges[badgeId] = unlockedAt;
  }
  base.badges = badges;

  base.stats = {
    attempts: nonNegativeInt(raw.stats.attempts),
    correct: nonNegativeInt(raw.stats.correct),
    wrong: nonNegativeInt(raw.stats.wrong),
    reviewsResolved: nonNegativeInt(raw.stats.reviewsResolved),
    reveals: nonNegativeInt(raw.stats.reveals),
  };

  return withBadges(base);
}

function withBadges(state: ProgressState): ProgressState {
  let changed = false;
  const badges = { ...state.badges };
  const unlock = (badgeId: string) => {
    if (!badges[badgeId]) {
      badges[badgeId] = nowIso();
      changed = true;
    }
  };

  for (const summary of course.levels) {
    const lp = state.levels[String(summary.id)];
    if (!lp) continue;
    if (lp.sections.story && !lp.completedByPlacement) unlock('first-step');
    if (summary.id === 1 && lp.completed) unlock('hello-java');
    if (lp.completedByPlacement) unlock('skip-runner');
    if (lp.completed && lp.stars === 3) unlock('three-star');
    const level = getReadyLevel(summary.id);
    const ai = level ? lp.exercises[level.aiReview.exercise.id] : undefined;
    if (ai?.completed && ai.solved && ai.wrongCount === 0) unlock('bug-hunter');
  }
  if (state.stats.reviewsResolved >= 1) unlock('reviewer');
  return changed ? { ...state, badges, updatedAt: nowIso() } : state;
}

function loadInitialProgress(): ProgressState {
  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return createEmptyProgress();
    const parsed: unknown = JSON.parse(raw);
    return sanitizeProgress(parsed) ?? createEmptyProgress();
  } catch {
    return createEmptyProgress();
  }
}

function withLevel(state: ProgressState, levelId: number, levelProgress: LevelProgress): ProgressState {
  return { ...state, levels: { ...state.levels, [String(levelId)]: levelProgress } };
}

/**
 * Practice / AI review / boss sections complete when their required exercises do.
 * Once a level is complete, its stars and sections are frozen so replay never changes them.
 */
function recomputeCompletion(level: Level, lp: LevelProgress): LevelProgress {
  if (lp.completed) return lp;
  const records = lp.exercises;
  const sections: Partial<Record<StageId, boolean>> = {
    ...lp.sections,
    practice: level.practice.exercises.every((exercise) => records[exercise.id]?.completed === true),
    'ai-review': records[level.aiReview.exercise.id]?.completed === true,
    boss: level.boss.steps.every((exercise) => records[exercise.id]?.completed === true),
  };
  const allDone = STAGES.every((stage) => sections[stage.id] === true);
  if (!allDone) return { ...lp, sections };

  const requiredIds = getRequiredExerciseIds(level);
  const revealed = requiredIds.filter((exerciseId) => records[exerciseId]?.revealed).length;
  const stars = revealed === 0 ? 3 : revealed <= 2 ? 2 : 1;
  return {
    ...lp,
    sections,
    completed: true,
    completedAt: nowIso(),
    stars,
    completedByPlacement: false,
  };
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ProgressState>(loadInitialProgress);
  const previousBadgeIds = useRef<Set<string> | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Private browsing or a full quota should not break learning.
    }
  }, [state]);

  useEffect(() => {
    const current = new Set(Object.keys(state.badges));
    if (previousBadgeIds.current === null) {
      previousBadgeIds.current = current;
      return;
    }
    const unlocked = [...current].filter((badgeId) => !previousBadgeIds.current?.has(badgeId));
    previousBadgeIds.current = current;
    for (const badgeId of unlocked) {
      const badge = course.badges.find((item) => item.id === badgeId);
      if (!badge) continue;
      notifications.show({
        title: `解锁徽章 · ${badge.name}`,
        message: badge.description,
        color: 'violet',
        autoClose: 4500,
      });
    }
  }, [state.badges]);

  const startLevel = useCallback((levelId: number) => {
    setState((prev) => {
      const lp = prev.levels[String(levelId)] ?? emptyLevel();
      if (lp.started) return prev;
      return withLevel({ ...prev, updatedAt: nowIso() }, levelId, { ...lp, started: true, startedAt: nowIso() });
    });
  }, []);

  const completeReadingSection = useCallback((levelId: number, stageId: StageId, xp: number) => {
    setState((prev) => {
      const level = getReadyLevel(levelId);
      if (!level || (stageId !== 'story' && stageId !== 'concept')) return prev;
      const lp = prev.levels[String(levelId)] ?? emptyLevel();
      if (lp.completed || lp.sections[stageId]) return prev;
      let nextLp: LevelProgress = {
        ...lp,
        started: true,
        startedAt: lp.startedAt ?? nowIso(),
        sections: { ...lp.sections, [stageId]: true },
      };
      nextLp = recomputeCompletion(level, nextLp);
      const next = withLevel(
        {
          ...prev,
          xp: prev.xp + Math.max(0, xp),
          updatedAt: nowIso(),
        },
        levelId,
        nextLp,
      );
      return withBadges(next);
    });
  }, []);

  const recordWrongAttempt = useCallback((payload: WrongAttemptPayload) => {
    setState((prev) => {
      const now = nowIso();
      const existingMistake = prev.mistakes[payload.exerciseId];
      const mistakes = {
        ...prev.mistakes,
        [payload.exerciseId]: {
          exerciseId: payload.exerciseId,
          levelId: payload.levelId,
          sectionId: payload.sectionId,
          title: payload.title,
          count: (existingMistake?.count ?? 0) + 1,
          lastWrongAt: now,
          lastAnswer: payload.answer.slice(0, 400),
        } satisfies MistakeRecord,
      };
      let levels = prev.levels;
      if (payload.affectsLevel) {
        const lp = prev.levels[String(payload.levelId)] ?? emptyLevel();
        const oldRecord = lp.exercises[payload.exerciseId];
        const exerciseRecord: ExerciseRecord = {
          attempts: (oldRecord?.attempts ?? 0) + 1,
          wrongCount: (oldRecord?.wrongCount ?? 0) + 1,
          completed: false,
          solved: false,
          revealed: false,
          xpAwarded: 0,
        };
        levels = {
          ...prev.levels,
          [String(payload.levelId)]: {
            ...lp,
            started: true,
            startedAt: lp.startedAt ?? now,
            exercises: { ...lp.exercises, [payload.exerciseId]: exerciseRecord },
          },
        };
      }
      return {
        ...prev,
        levels,
        mistakes,
        stats: { ...prev.stats, attempts: prev.stats.attempts + 1, wrong: prev.stats.wrong + 1 },
        updatedAt: now,
      };
    });
  }, []);

  const completeExercise = useCallback(
    (payload: { exerciseId: string; levelId: number; sectionId: StageId; xp: number; solved: boolean }) => {
      setState((prev) => {
        const level = getReadyLevel(payload.levelId);
        if (!level) return prev;
        const now = nowIso();
        const lp = prev.levels[String(payload.levelId)] ?? emptyLevel();
        const oldRecord = lp.exercises[payload.exerciseId];
        if (oldRecord?.completed) return prev;

        const wrongCount = oldRecord?.wrongCount ?? 0;
        const baseAward = payload.solved ? payload.xp : Math.round(payload.xp * 0.4);
        const xpAwarded = lp.completedByPlacement ? 0 : Math.max(0, baseAward);
        const exerciseRecord: ExerciseRecord = {
          attempts: (oldRecord?.attempts ?? 0) + 1,
          wrongCount,
          completed: true,
          solved: payload.solved,
          revealed: !payload.solved,
          completedAt: now,
          xpAwarded,
          firstTryCorrect: payload.solved && wrongCount === 0,
        };
        let nextLp: LevelProgress = {
          ...lp,
          started: true,
          startedAt: lp.startedAt ?? now,
          exercises: { ...lp.exercises, [payload.exerciseId]: exerciseRecord },
        };
        nextLp = recomputeCompletion(level, nextLp);

        let mistakes = prev.mistakes;
        if (payload.solved && mistakes[payload.exerciseId] && !mistakes[payload.exerciseId].resolvedAt) {
          mistakes = {
            ...mistakes,
            [payload.exerciseId]: { ...mistakes[payload.exerciseId], resolvedAt: now },
          };
        }

        const next: ProgressState = {
          ...prev,
          xp: prev.xp + xpAwarded,
          levels: { ...prev.levels, [String(payload.levelId)]: nextLp },
          mistakes,
          stats: {
            ...prev.stats,
            correct: prev.stats.correct + (payload.solved ? 1 : 0),
            reveals: prev.stats.reveals + (payload.solved ? 0 : 1),
          },
          updatedAt: now,
        };
        return withBadges(next);
      });
    },
    [],
  );

  const passPlacement = useCallback((levelId: number) => {
    setState((prev) => {
      const level = getReadyLevel(levelId);
      if (!level) return prev;
      const lp = prev.levels[String(levelId)] ?? emptyLevel();
      if (lp.completed) return prev;
      const now = nowIso();
      const sections: Record<StageId, boolean> = {
        story: true,
        concept: true,
        practice: true,
        'ai-review': true,
        boss: true,
      };
      const nextLp: LevelProgress = {
        ...lp,
        started: true,
        startedAt: lp.startedAt ?? now,
        sections,
        completed: true,
        completedAt: now,
        stars: 3,
        completedByPlacement: true,
      };
      const mistakes = { ...prev.mistakes };
      for (const exercise of level.placement.exercises) {
        const mistake = mistakes[exercise.id];
        if (mistake && !mistake.resolvedAt) {
          mistakes[exercise.id] = { ...mistake, resolvedAt: now };
        }
      }
      const next = withLevel(
        {
          ...prev,
          xp: prev.xp + getLevelMaxXp(level),
          mistakes,
          updatedAt: now,
        },
        levelId,
        nextLp,
      );
      return withBadges(next);
    });
  }, []);

  const resolveMistake = useCallback((exerciseId: string) => {
    setState((prev) => {
      const mistake = prev.mistakes[exerciseId];
      if (!mistake || mistake.resolvedAt) return prev;
      const now = nowIso();
      const next: ProgressState = {
        ...prev,
        mistakes: { ...prev.mistakes, [exerciseId]: { ...mistake, resolvedAt: now } },
        stats: { ...prev.stats, reviewsResolved: prev.stats.reviewsResolved + 1 },
        updatedAt: now,
      };
      return withBadges(next);
    });
  }, []);

  const clearMistake = useCallback((exerciseId: string) => {
    setState((prev) => {
      const mistake = prev.mistakes[exerciseId];
      if (!mistake || mistake.resolvedAt) return prev;
      const now = nowIso();
      return {
        ...prev,
        mistakes: { ...prev.mistakes, [exerciseId]: { ...mistake, resolvedAt: now } },
        updatedAt: now,
      };
    });
  }, []);

  const importProgress = useCallback((raw: unknown): boolean => {
    const cleaned = sanitizeProgress(raw);
    if (!cleaned) return false;
    setState(cleaned);
    return true;
  }, []);

  const resetProgress = useCallback(() => {
    setState(createEmptyProgress());
  }, []);

  const exportProgress = useCallback(
    (): Record<string, unknown> => ({
      app: 'java-quest',
      schemaVersion: PROGRESS_VERSION,
      exportedAt: nowIso(),
      progress: state,
    }),
    [state],
  );

  const value = useMemo<ProgressContextValue>(
    () => ({
      state,
      startLevel,
      completeReadingSection,
      recordWrongAttempt,
      completeExercise,
      passPlacement,
      resolveMistake,
      clearMistake,
      importProgress,
      resetProgress,
      exportProgress,
    }),
    [
      state,
      startLevel,
      completeReadingSection,
      recordWrongAttempt,
      completeExercise,
      passPlacement,
      resolveMistake,
      clearMistake,
      importProgress,
      resetProgress,
      exportProgress,
    ],
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress(): ProgressContextValue {
  const value = useContext(ProgressContext);
  if (!value) throw new Error('useProgress must be used inside ProgressProvider');
  return value;
}

export function getActiveMistakes(state: ProgressState): MistakeRecord[] {
  return Object.values(state.mistakes)
    .filter((mistake) => !mistake.resolvedAt)
    .sort((a, b) => b.lastWrongAt.localeCompare(a.lastWrongAt));
}

export function getResolvedMistakes(state: ProgressState): MistakeRecord[] {
  return Object.values(state.mistakes)
    .filter((mistake) => Boolean(mistake.resolvedAt))
    .sort((a, b) => (b.resolvedAt ?? '').localeCompare(a.resolvedAt ?? ''));
}

export function getLevelSectionCount(lp: LevelProgress | undefined): number {
  if (!lp) return 0;
  return STAGES.filter((stage) => lp.sections[stage.id]).length;
}

export function getLevelEarnedXp(state: ProgressState, levelId: number): number {
  const lp = state.levels[String(levelId)];
  if (!lp) return 0;
  return Object.values(lp.exercises).reduce((sum, rec) => sum + rec.xpAwarded, 0) +
    (lp.sections.story ? (getReadyLevel(levelId)?.story.xp ?? 0) : 0) +
    (lp.sections.concept ? (getReadyLevel(levelId)?.concept.xp ?? 0) : 0);
}
