export type Accent = 'violet' | 'blue' | 'amber' | 'mint' | 'pink' | 'cyan';
export type Tone = Accent | 'gold' | 'red' | 'gray';

export type StageId = 'story' | 'concept' | 'practice' | 'ai-review' | 'boss';
export type ExerciseType =
  | 'single-choice'
  | 'multi-choice'
  | 'predict-output'
  | 'find-bug'
  | 'fill-blank'
  | 'order-lines'
  | 'short-answer';

export interface CourseMeta {
  siteName: string;
  siteNameEn: string;
  tagline: string;
  description: string;
  javaBaseline: string;
  edition: string;
  builtAt: string;
}

export interface LevelSummary {
  id: number;
  order: number;
  part: string;
  chapterRef: string;
  sourceChapter?: string;
  title: string;
  hook: string;
  summary: string;
  minutes: number;
  xp: number;
  accent: Accent;
  icon: string;
  status: 'ready' | 'upcoming';
  topics: string[];
  prerequisites: string;
}

export interface BadgeDefinition {
  id: string;
  name: string;
  icon: string;
  tone: Tone;
  description: string;
  hint: string;
}

export interface Course {
  schemaVersion: number;
  meta: CourseMeta;
  badges: BadgeDefinition[];
  levels: LevelSummary[];
}

export interface Objective {
  icon: string;
  title: string;
  text: string;
}

export interface FlowStep {
  icon: string;
  title: string;
  subtitle: string;
}

export interface CodeBlockData {
  type: 'code';
  filename?: string;
  language?: string;
  code: string[];
  caption?: string;
}

export type Block =
  | { type: 'paragraph'; text: string; lead?: boolean }
  | { type: 'heading'; text: string; anchor?: string }
  | { type: 'list'; items: string[]; ordered?: boolean }
  | CodeBlockData
  | {
      type: 'terminal';
      title?: string;
      transcript: Array<
        | { kind: 'command'; text: string }
        | { kind: 'output'; lines: string[] }
        | { kind: 'comment'; text: string }
      >;
    }
  | { type: 'callout'; tone: 'info' | 'tip' | 'warn' | 'success'; title?: string; text: string; badge?: string }
  | { type: 'flow'; title?: string; steps: FlowStep[]; caption?: string }
  | { type: 'anatomy'; title?: string; items: Array<{ token: string; label: string; desc: string }> }
  | { type: 'table'; headers: string[]; rows: string[][]; caption?: string }
  | { type: 'pitfalls'; title?: string; items: Array<{ icon: string; title: string; text: string; fix: string }> }
  | { type: 'takeaways'; title?: string; items: string[] }
  | { type: 'quote'; text: string; source?: string };

interface ExerciseBase {
  id: string;
  type: ExerciseType;
  title: string;
  prompt: string;
  xp: number;
  hint: string;
  insight: string;
  answer: string | string[];
  explanation: string;
  filename?: string;
  code?: string[];
  aiClaim?: string;
}

export interface ChoiceOption {
  id: string;
  label: string;
}

export interface SingleChoiceExercise extends ExerciseBase {
  type: 'single-choice';
  options: ChoiceOption[];
  correct: string[];
}

export interface MultiChoiceExercise extends ExerciseBase {
  type: 'multi-choice';
  options: ChoiceOption[];
  correct: string[];
}

export interface PredictOutputExercise extends ExerciseBase {
  type: 'predict-output';
  code: string[];
  placeholder?: string;
  acceptableAnswers?: string[];
}

export interface FindBugExercise extends ExerciseBase {
  type: 'find-bug';
  codeLines: string[];
  correctLines: number[];
}

export interface FillBlankExercise extends ExerciseBase {
  type: 'fill-blank';
  template: string[];
  blanks: Array<{ id: string; answer: string }>;
  bank: string[];
}

export interface OrderLinesExercise extends ExerciseBase {
  type: 'order-lines';
  lines: Array<{ id: string; text: string }>;
  correctOrder: string[];
}

export interface ShortAnswerExercise extends ExerciseBase {
  type: 'short-answer';
  rubric: Array<{ id: string; label: string; hint?: string }>;
  referenceAnswer?: string;
  placeholder?: string;
}

export type Exercise =
  | SingleChoiceExercise
  | MultiChoiceExercise
  | PredictOutputExercise
  | FindBugExercise
  | FillBlankExercise
  | OrderLinesExercise
  | ShortAnswerExercise;

export interface StorySection {
  kicker: string;
  title: string;
  xp: number;
  blocks: Block[];
}

export interface ConceptSection {
  kicker: string;
  title: string;
  subtitle?: string;
  xp: number;
  blocks: Block[];
}

export interface PracticeSection {
  kicker: string;
  title: string;
  intro: string;
  exercises: Exercise[];
}

export interface AiReviewSection {
  kicker: string;
  title: string;
  intro: string;
  exercise: Exercise;
}

export interface BossSection {
  kicker: string;
  title: string;
  intro: string;
  steps: Exercise[];
}

export interface PlacementSection {
  title: string;
  intro: string;
  exercises: Exercise[];
}

export interface Level {
  schemaVersion: number;
  id: number;
  part: string;
  chapterRef: string;
  title: string;
  headline: string;
  intro: string;
  minutes: number;
  xp: number;
  difficulty: string;
  accent: Accent;
  objectives: Objective[];
  story: StorySection;
  concept: ConceptSection;
  practice: PracticeSection;
  aiReview: AiReviewSection;
  boss: BossSection;
  placement: PlacementSection;
}

export interface ExerciseRef {
  exercise: Exercise;
  levelId: number;
  sectionId: StageId | 'placement';
}
