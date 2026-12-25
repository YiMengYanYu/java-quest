import { useMemo, useState, type FormEvent } from 'react';
import { TYPE_ICONS, TYPE_LABELS } from '../lib/content';
import type { Exercise, FillBlankExercise, FindBugExercise, OrderLinesExercise } from '../lib/types';
import { CodeBlock } from './CodeBlock';
import { Icon } from './Icon';
import { InlineText } from './InlineText';

type Result = 'idle' | 'correct' | 'wrong' | 'revealed';

export interface ExerciseCardProps {
  exercise: Exercise;
  indexLabel?: string;
  initialCompleted?: boolean;
  initialSolved?: boolean;
  mode?: 'level' | 'review' | 'placement';
  onWrong?: (answerSummary: string) => void;
  onComplete?: (solved: boolean) => void;
  onContinue?: () => void;
  continueLabel?: string;
  allowRetryAfterReveal?: boolean;
}

function normalizeOutput(value: string): string {
  return value
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]+$/g, ''))
    .join('\n')
    .replace(/^\n+|\n+$/g, '');
}

function sameSet(a: Array<string | number>, b: Array<string | number>): boolean {
  const left = [...new Set(a)].sort().join('|');
  const right = [...new Set(b)].sort().join('|');
  return left === right;
}

function lineNumbers(values: number[]): string {
  return [...values]
    .sort((a, b) => a - b)
    .map((value) => `第 ${value} 行`)
    .join('、');
}

function AnswerDisplay({ exercise }: { exercise: Exercise }) {
  if (Array.isArray(exercise.answer)) {
    return <pre className="answer-lines">{exercise.answer.join('\n')}</pre>;
  }
  return (
    <p>
      <InlineText text={exercise.answer} />
    </p>
  );
}

function StageDots({ stage, result }: { stage: number; result: Result }) {
  const labels = ['提示', '思路', '答案'];
  return (
    <div className="stage-dots" aria-label={`反馈进度：已展开 ${Math.min(stage, 3)} / 3 层`}>
      {labels.map((label, index) => {
        const step = index + 1;
        const active = stage >= step;
        const isAnswer = step === 3;
        return (
          <span
            className={`stage-dot ${active ? 'is-active' : ''} ${
              isAnswer && (result === 'correct' || result === 'revealed') ? 'is-answer' : ''
            }`}
            key={label}
          >
            <i>{active ? <Icon name="check" size={11} strokeWidth={3} /> : step}</i>
            {label}
          </span>
        );
      })}
    </div>
  );
}

export function ExerciseCard({
  exercise,
  indexLabel,
  initialCompleted = false,
  initialSolved = false,
  mode = 'level',
  onWrong,
  onComplete,
  onContinue,
  continueLabel,
  allowRetryAfterReveal = false,
}: ExerciseCardProps) {
  const initiallyFinal = initialCompleted;
  const [result, setResult] = useState<Result>(initiallyFinal ? (initialSolved ? 'correct' : 'revealed') : 'idle');
  const [stage, setStage] = useState(initiallyFinal ? 3 : 0);
  const [selected, setSelected] = useState<string[]>([]);
  const [text, setText] = useState('');
  const [selectedLines, setSelectedLines] = useState<number[]>([]);
  const [filled, setFilled] = useState<Record<string, string>>({});
  const [activeBlank, setActiveBlank] = useState<string | null>(
    exercise.type === 'fill-blank' ? exercise.blanks[0]?.id ?? null : null,
  );
  const [order, setOrder] = useState<string[]>([]);
  const [showRubric, setShowRubric] = useState(false);
  const [rubricChecks, setRubricChecks] = useState<Record<string, boolean>>({});

  const final = result === 'correct' || result === 'revealed';
  const readOnly = final && !(allowRetryAfterReveal && result === 'revealed' && !initialCompleted);
  const submitLabel = exercise.type === 'short-answer' ? '提交并对照要点' : mode === 'review' ? '提交并验证' : '检查答案';
  const rubricAllChecked =
    exercise.type === 'short-answer' && exercise.rubric.every((item) => Boolean(rubricChecks[item.id]));
  const rubricCheckedCount =
    exercise.type === 'short-answer' ? exercise.rubric.filter((item) => Boolean(rubricChecks[item.id])).length : 0;

  const bankState = useMemo(() => {
    if (exercise.type !== 'order-lines') return [];
    const lineMap = new Map(exercise.lines.map((line) => [line.id, line.text]));
    return order.map((id) => ({ id, text: lineMap.get(id) ?? id }));
  }, [exercise, order]);

  if (!exercise) return null;

  function resetInteraction() {
    setResult('idle');
    setStage(0);
    setSelected([]);
    setText('');
    setSelectedLines([]);
    setFilled({});
    setOrder([]);
    setShowRubric(false);
    setRubricChecks({});
    setActiveBlank(exercise.type === 'fill-blank' ? exercise.blanks[0]?.id ?? null : null);
  }

  function getSummary(): string {
    switch (exercise.type) {
      case 'single-choice':
      case 'multi-choice':
        return selected.length > 0 ? selected.join('、') : '未选择';
      case 'predict-output':
      case 'short-answer':
        return text.trim().slice(0, 400);
      case 'find-bug':
        return lineNumbers(selectedLines) || '未选行';
      case 'fill-blank':
        return exercise.blanks.map((blank) => `${blank.id}: ${filled[blank.id] ?? '（空）'}`).join('；');
      case 'order-lines':
        return order
          .map((id) => exercise.lines.find((line) => line.id === id)?.text.trim() ?? id)
          .join(' → ')
          .slice(0, 400);
      default:
        return '';
    }
  }

  function canSubmit(): boolean {
    switch (exercise.type) {
      case 'single-choice':
      case 'multi-choice':
        return selected.length > 0;
      case 'predict-output':
      case 'short-answer':
        return text.trim().length > 0;
      case 'find-bug':
        return selectedLines.length > 0;
      case 'fill-blank':
        return exercise.blanks.every((blank) => Boolean(filled[blank.id]));
      case 'order-lines':
        return order.length === exercise.lines.length;
      default:
        return false;
    }
  }

  function isCorrect(): boolean {
    switch (exercise.type) {
      case 'single-choice':
      case 'multi-choice':
        return sameSet(selected, exercise.correct);
      case 'predict-output': {
        const actual = normalizeOutput(text);
        const expected = Array.isArray(exercise.answer)
          ? normalizeOutput(exercise.answer.join('\n'))
          : normalizeOutput(exercise.answer);
        if (actual === expected) return true;
        return (exercise.acceptableAnswers ?? []).some((candidate) => normalizeOutput(candidate) === actual);
      }
      case 'find-bug':
        return sameSet(selectedLines, exercise.correctLines);
      case 'fill-blank':
        return exercise.blanks.every((blank) => (filled[blank.id] ?? '').trim() === blank.answer);
      case 'order-lines':
        return order.length === exercise.correctOrder.length && order.every((id, index) => id === exercise.correctOrder[index]);
      default:
        return false;
    }
  }

  function complete(solved: boolean) {
    setResult(solved ? 'correct' : 'revealed');
    setStage(3);
    onComplete?.(solved);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (readOnly || !canSubmit()) return;
    if (exercise.type === 'short-answer') {
      setShowRubric(true);
      setStage(3);
      return;
    }
    if (isCorrect()) {
      complete(true);
      return;
    }
    setResult('wrong');
    setStage((current) => Math.max(current, 1));
    onWrong?.(getSummary());
  }

  function revealAnswer() {
    complete(false);
  }

  function toggleChoice(optionId: string) {
    if (readOnly) return;
    if (exercise.type === 'single-choice') {
      setSelected([optionId]);
    } else if (exercise.type === 'multi-choice') {
      setSelected((current) =>
        current.includes(optionId) ? current.filter((id) => id !== optionId) : [...current, optionId],
      );
    }
  }

  function toggleBugLine(lineNumber: number) {
    if (readOnly) return;
    setSelectedLines((current) =>
      current.includes(lineNumber) ? current.filter((item) => item !== lineNumber) : [...current, lineNumber],
    );
  }

  function fillBlank(token: string) {
    if (readOnly || !activeBlank) return;
    setFilled((current) => ({ ...current, [activeBlank]: token }));
    const nextBlank = exercise.type === 'fill-blank'
      ? exercise.blanks.find((blank) => blank.id !== activeBlank && !(filled[blank.id] || blank.id === activeBlank))
      : undefined;
    if (nextBlank) setActiveBlank(nextBlank.id);
  }

  function addOrderLine(id: string) {
    if (readOnly || order.includes(id)) return;
    setOrder((current) => [...current, id]);
  }

  function removeOrderLine(id: string) {
    if (readOnly) return;
    setOrder((current) => current.filter((item) => item !== id));
  }

  const correctIds = exercise.type === 'single-choice' || exercise.type === 'multi-choice' ? exercise.correct : [];
  const correctLineSet = exercise.type === 'find-bug' ? new Set(exercise.correctLines) : new Set<number>();

  return (
    <article
      className={`exercise-card ${mode === 'review' ? 'exercise-card--review' : ''} ${
        result === 'correct' ? 'is-correct' : ''
      } ${result === 'revealed' ? 'is-revealed' : ''}`}
      data-exercise-id={exercise.id}
      data-result={result}
    >
      <header className="exercise-top">
        <div className="exercise-meta">
          <span className={`type-chip type-chip--${exercise.type}`}>
            <Icon name={TYPE_ICONS[exercise.type]} size={14} />
            {TYPE_LABELS[exercise.type]}
          </span>
          {indexLabel && <span className="exercise-index">{indexLabel}</span>}
        </div>
        <div className="exercise-rewards">
          {exercise.xp > 0 && (
            <span className="xp-chip">
              <Icon name="zap" size={13} />
              +{exercise.xp} XP
            </span>
          )}
          {final && (
            <span className={`result-chip ${result === 'correct' ? 'is-success' : 'is-neutral'}`}>
              <Icon name={result === 'correct' ? 'check' : 'eye'} size={13} />
              {result === 'correct' ? '已掌握' : '已看答案'}
            </span>
          )}
        </div>
      </header>

      <h3 className="exercise-title">
        {indexLabel && <span className="sr-only">{indexLabel}：</span>}
        {exercise.title}
      </h3>
      <p className="exercise-prompt">
        <InlineText text={exercise.prompt} />
      </p>

      {exercise.aiClaim && (
        <div className="ai-claim">
          <span className="ai-avatar">
            <Icon name="bot" size={19} />
          </span>
          <div>
            <span className="ai-claim-label">AI 的保证</span>
            <p>“{exercise.aiClaim}”</p>
          </div>
          <span className="ai-file-tag">
            <Icon name="file-code" size={13} />
            {exercise.filename ?? 'AI 生成的代码'}
          </span>
        </div>
      )}

      <form onSubmit={handleSubmit}>
        {(exercise.type === 'single-choice' || exercise.type === 'multi-choice') && (
          <>
            {exercise.code && (
              <CodeBlock
                code={exercise.code}
                filename={exercise.filename}
                showLineNumbers
              />
            )}
            <div
              className="choice-list"
              role={exercise.type === 'multi-choice' ? 'group' : 'radiogroup'}
              aria-label="选项"
            >
              {exercise.options.map((option: { id: string; label: string }) => {
                const isSelected = selected.includes(option.id);
                const isCorrectChoice = final && correctIds.includes(option.id);
                const isWrongChoice = final && isSelected && !correctIds.includes(option.id);
                const marker =
                  exercise.type === 'multi-choice'
                    ? isSelected
                      ? 'check'
                      : ''
                    : isSelected
                      ? 'dot'
                      : '';
                return (
                  <button
                    type="button"
                    className={`choice-row ${isSelected ? 'is-selected' : ''} ${
                      isCorrectChoice ? 'is-correct' : ''
                    } ${isWrongChoice ? 'is-wrong' : ''}`}
                    key={option.id}
                    onClick={() => toggleChoice(option.id)}
                    disabled={readOnly}
                    aria-pressed={isSelected}
                    data-option-id={option.id}
                  >
                    <span className="choice-letter">{option.id}</span>
                    <span className="choice-marker" aria-hidden="true">
                      {exercise.type === 'multi-choice' ? (
                        <span className="checkbox-mark">
                          {marker === 'check' && <Icon name="check" size={13} strokeWidth={3} />}
                        </span>
                      ) : (
                        <span className="radio-mark">{marker === 'dot' && <i />}</span>
                      )}
                    </span>
                    <span className="choice-label">
                      <InlineText text={option.label} />
                    </span>
                  </button>
                );
              })}
            </div>
            {final && (
              <div className="answer-key-row">
                <span>正确答案</span>
                <strong>{correctIds.join('、')}</strong>
              </div>
            )}
          </>
        )}

        {exercise.type === 'predict-output' && (
          <>
            {exercise.code && <CodeBlock code={exercise.code} filename={exercise.filename} showLineNumbers />}
            <label className="field-label" htmlFor={`${exercise.id}-output`}>
              你的预测
              <span>按运行后的实际输出填写；末尾空行可忽略</span>
            </label>
            <textarea
              id={`${exercise.id}-output`}
              className="answer-textarea"
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder={exercise.placeholder ?? '写出你预测的输出……'}
              rows={4}
              spellCheck={false}
              disabled={readOnly}
              autoCapitalize="off"
              autoCorrect="off"
            />
          </>
        )}

        {exercise.type === 'find-bug' && <BugLines
          exercise={exercise}
          selectedLines={selectedLines}
          toggleLine={toggleBugLine}
          final={final}
          correctLineSet={correctLineSet}
          readOnly={readOnly}
        />}

        {exercise.type === 'fill-blank' && (
          <FillBlank
            exercise={exercise}
            filled={filled}
            activeBlank={activeBlank}
            setActiveBlank={setActiveBlank}
            fillBlank={fillBlank}
            final={final}
            readOnly={readOnly}
          />
        )}

        {exercise.type === 'order-lines' && (
          <OrderLines
            exercise={exercise}
            order={order}
            bankState={bankState}
            addLine={addOrderLine}
            removeLine={removeOrderLine}
            final={final}
            readOnly={readOnly}
          />
        )}

        {exercise.type === 'short-answer' && (
          <>
            <label className="field-label" htmlFor={`${exercise.id}-short`}>
              你的解释
              <span>用自己的话写清楚原因，不需要照抄术语</span>
            </label>
            <textarea
              id={`${exercise.id}-short`}
              className="answer-textarea"
              value={text}
              onChange={(event) => {
                setText(event.target.value);
                if (showRubric) setRubricChecks({});
              }}
              placeholder={exercise.placeholder ?? '写下你的理由……'}
              rows={4}
              disabled={readOnly}
            />
          </>
        )}

        {!readOnly && !initiallyFinal && !(exercise.type === 'short-answer' && showRubric) && (
          <div className="exercise-actions">
            <button type="submit" className="btn btn--primary exercise-submit" disabled={!canSubmit()}>
              <Icon name="send" size={16} />
              {submitLabel}
            </button>
            {stage === 0 && result === 'idle' && (
              <button type="button" className="btn btn--text" onClick={() => setStage(1)}>
                <Icon name="lightbulb" size={16} />
                先给我一个提示
              </button>
            )}
            {stage === 1 && (
              <button type="button" className="btn btn--text" onClick={() => setStage(2)}>
                <Icon name="brain" size={16} />
                再给一点思路
              </button>
            )}
            {stage === 2 && exercise.type !== 'short-answer' && (
              <button type="button" className="btn btn--text btn--text-warm" onClick={revealAnswer}>
                <Icon name="eye" size={16} />
                查看答案与解析
              </button>
            )}
          </div>
        )}
      </form>

      {exercise.type === 'short-answer' && showRubric && !final && (
        <div className="feedback feedback--rubric">
          <div className="feedback-head">
            <span className="feedback-icon">
              <Icon name="list-checks" size={22} />
            </span>
            <div>
              <strong>对照要点，给自己的解释做一次诚实自评。</strong>
              <span>开放题不靠关键词猜对错。逐条检查你的表达是否涵盖了下面这些意思，表达顺序和用词可以不同。</span>
            </div>
          </div>
          <div className="step-card step-card--answer rubric-reference">
            <span className="step-label">
              <Icon name="book-marked" size={15} /> 参考答案
            </span>
            <AnswerDisplay exercise={exercise} />
          </div>
          <div className="rubric-list" role="group" aria-label="解释题自评要点">
            {exercise.rubric.map((item) => {
              const checked = Boolean(rubricChecks[item.id]);
              return (
                <label className={`rubric-item ${checked ? 'is-checked' : ''}`} key={item.id}>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(event) =>
                      setRubricChecks((current) => ({ ...current, [item.id]: event.target.checked }))
                    }
                  />
                  <span className="rubric-box" aria-hidden="true">
                    {checked && <Icon name="check" size={13} strokeWidth={3} />}
                  </span>
                  <span className="rubric-copy">
                    <strong><InlineText text={item.label} /></strong>
                    {item.hint && <em>提示：{item.hint}</em>}
                  </span>
                </label>
              );
            })}
          </div>
          <div className="rubric-actions">
            <button
              type="button"
              className="btn btn--primary"
              disabled={!rubricAllChecked}
              onClick={() => complete(true)}
            >
              <Icon name="check-circle" size={17} />
              完成自评，记入已掌握
            </button>
            <span className="rubric-progress">
              {rubricAllChecked
                ? '全部要点已覆盖。'
                : `已勾选 ${rubricCheckedCount} / ${exercise.rubric.length} 个要点；改答案后需要重新勾选。`}
            </span>
          </div>
          <details className="feedback-details">
            <summary>
              <Icon name="book-open" size={14} /> 展开完整解析
            </summary>
            <div className="step-card step-card--insight">
              <p>
                <InlineText text={exercise.explanation} />
              </p>
            </div>
          </details>
        </div>
      )}

      {result === 'idle' && stage >= 1 && !(exercise.type === 'short-answer' && showRubric) && (
        <div className="feedback feedback--hint">
          <div className="feedback-head">
            <span className="feedback-icon">
              <Icon name="lightbulb" size={22} />
            </span>
            <div>
              <strong>给你一个支点，不急着给答案。</strong>
              <span>读提示，再试一次；需要时再展开下一层思路。</span>
            </div>
            <StageDots stage={stage} result={result} />
          </div>
          <HintPanel exercise={exercise} stage={stage} />
        </div>
      )}

      {result === 'correct' && (
        <div className="feedback feedback--correct">
          <div className="feedback-head">
            <span className="feedback-icon">
              <Icon name="check-circle" size={22} />
            </span>
            <div>
              <strong>{mode === 'review' ? '漂亮，这道错题收服了！' : '答对了，这一步走得很稳。'}</strong>
              <span>完整答案与解析已经展开，趁热看一眼为什么。</span>
            </div>
            <StageDots stage={stage} result={result} />
          </div>
          <AnswerPanel exercise={exercise} result={result} stage={stage} />
        </div>
      )}

      {result === 'wrong' && (
        <div className="feedback feedback--wrong">
          <div className="feedback-head">
            <span className="feedback-icon">
              <Icon name="lightbulb" size={22} />
            </span>
            <div>
              <strong>还差一点，这个坑很典型。</strong>
              <span>答错不扣经验，也不扣星。先读提示，再试一次；想不通再展开思路。</span>
            </div>
            <StageDots stage={stage} result={result} />
          </div>
          <HintPanel exercise={exercise} stage={stage} />
        </div>
      )}

      {result === 'revealed' && (
        <div className="feedback feedback--revealed">
          <div className="feedback-head">
            <span className="feedback-icon">
              <Icon name="book-open" size={22} />
            </span>
            <div>
              <strong>答案已展开，看懂也是一种前进。</strong>
              <span>本题按 40% 经验记录。错题仍留在错题本里，之后可以在复习关重新收服它。</span>
            </div>
            <StageDots stage={stage} result={result} />
          </div>
          {stage >= 1 && (
            <div className="step-card step-card--hint">
              <span className="step-label">
                <Icon name="lightbulb" size={15} /> 提示
              </span>
              <p>
                <InlineText text={exercise.hint} />
              </p>
            </div>
          )}
          {stage >= 2 && (
            <div className="step-card step-card--insight">
              <span className="step-label">
                <Icon name="brain" size={15} /> 思路
              </span>
              <p>
                <InlineText text={exercise.insight} />
              </p>
            </div>
          )}
          <div className="step-card step-card--answer">
            <span className="step-label">
              <Icon name="book-marked" size={15} /> 答案与解析
            </span>
            <div className="answer-body">
              <AnswerDisplay exercise={exercise} />
              <p className="explanation">
                <InlineText text={exercise.explanation} />
              </p>
            </div>
          </div>
          {allowRetryAfterReveal && !initialCompleted && (
            <div className="feedback-actions">
              <button type="button" className="btn btn--soft" onClick={resetInteraction}>
                <Icon name="rotate-ccw" size={16} />
                收起答案，再试一次
              </button>
            </div>
          )}
        </div>
      )}

      {final && !initiallyFinal && (
        <div className="feedback-actions">
          {onContinue && (
            <button type="button" className="btn btn--primary" onClick={onContinue}>
              {continueLabel ?? '继续'}
              <Icon name="arrow-right" size={16} />
            </button>
          )}
        </div>
      )}
      {initiallyFinal && (
        <div className="completed-note">
          <Icon name="check-circle" size={16} />
          本题已完成，答案与解析已永久展开；复习时仍可以在错题本里重做。
        </div>
      )}
    </article>
  );
}

function AnswerPanel({ exercise, result, stage }: { exercise: Exercise; result: Result; stage: number }) {
  return (
    <div className="answer-panel">
      <div className="step-card step-card--answer">
        <span className="step-label">
          <Icon name="book-marked" size={15} /> 答案与解析
        </span>
        <div className="answer-body">
          <AnswerDisplay exercise={exercise} />
          <p className="explanation">
            <InlineText text={exercise.explanation} />
          </p>
        </div>
      </div>
      <details className="feedback-details">
        <summary>
          <Icon name="lightbulb" size={14} /> 回看提示与思路
        </summary>
        <div className="step-card step-card--hint">
          <span className="step-label">提示</span>
          <p>
            <InlineText text={exercise.hint} />
          </p>
        </div>
        <div className="step-card step-card--insight">
          <span className="step-label">思路</span>
          <p>
            <InlineText text={exercise.insight} />
          </p>
        </div>
      </details>
      <span className="sr-only">结果：{result}，反馈层级：{stage}</span>
    </div>
  );
}

function HintPanel({ exercise, stage }: { exercise: Exercise; stage: number }) {
  return (
    <div className="hint-panel">
      <div className="step-card step-card--hint">
        <span className="step-label">
          <Icon name="lightbulb" size={15} /> 第一层 · 提示
        </span>
        <p>
          <InlineText text={exercise.hint} />
        </p>
      </div>
      {stage >= 2 && (
        <div className="step-card step-card--insight">
          <span className="step-label">
            <Icon name="brain" size={15} /> 第二层 · 思路
          </span>
          <p>
            <InlineText text={exercise.insight} />
          </p>
        </div>
      )}
      {stage >= 3 && (
        <div className="step-card step-card--answer">
          <span className="step-label">
            <Icon name="book-marked" size={15} /> 第三层 · 答案与解析
          </span>
          <div className="answer-body">
            <AnswerDisplay exercise={exercise} />
            <p className="explanation">
              <InlineText text={exercise.explanation} />
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

function BugLines({
  exercise,
  selectedLines,
  toggleLine,
  final,
  correctLineSet,
  readOnly,
}: {
  exercise: FindBugExercise;
  selectedLines: number[];
  toggleLine: (line: number) => void;
  final: boolean;
  correctLineSet: Set<number>;
  readOnly: boolean;
}) {
  return (
    <div className="bug-block">
      <div className="field-label">
        点击有问题的那一行
        <span>选错也没关系，可以改选后重新提交</span>
      </div>
      <div className="bug-code code-window" role="group" aria-label="带行号的代码">
        <div className="code-head">
          <span className="code-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span className="code-file">
            <Icon name="file-code" size={14} />
            {exercise.filename ?? 'Bug.java'}
          </span>
          <span className="code-lang">JAVA 8</span>
        </div>
        <div className="bug-lines">
          {exercise.codeLines.map((line, index) => {
            const lineNumber = index + 1;
            const selected = selectedLines.includes(lineNumber);
            const isCorrectLine = final && correctLineSet.has(lineNumber);
            const isWrongSelection = final && selected && !correctLineSet.has(lineNumber);
            return (
              <button
                type="button"
                className={`bug-line ${selected ? 'is-selected' : ''} ${isCorrectLine ? 'is-correct' : ''} ${
                  isWrongSelection ? 'is-wrong' : ''
                }`}
                key={lineNumber}
                onClick={() => toggleLine(lineNumber)}
                disabled={readOnly}
                aria-pressed={selected}
                aria-label={`第 ${lineNumber} 行：${line}`}
                data-line-number={lineNumber}
              >
                <span className="bug-line-number">{lineNumber}</span>
                <span className="bug-line-mark">{isCorrectLine ? <Icon name="check" size={13} /> : selected ? '•' : ''}</span>
                <code>{line || ' '}</code>
              </button>
            );
          })}
        </div>
      </div>
      {final && (
        <div className="answer-key-row">
          <span>正确行号</span>
          <strong>{lineNumbers(exercise.correctLines)}</strong>
        </div>
      )}
    </div>
  );
}

function FillBlank({
  exercise,
  filled,
  activeBlank,
  setActiveBlank,
  fillBlank,
  final,
  readOnly,
}: {
  exercise: FillBlankExercise;
  filled: Record<string, string>;
  activeBlank: string | null;
  setActiveBlank: (id: string) => void;
  fillBlank: (token: string) => void;
  final: boolean;
  readOnly: boolean;
}) {
  const bank = useMemo(() => exercise.bank, [exercise]);
  return (
    <div className="fill-block">
      <div className="field-label">
        点击空位，再点击词库里的词
        <span>先点空位可以把它设为当前填写位置</span>
      </div>
      <div className="fill-code code-window">
        <div className="code-head">
          <span className="code-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span className="code-file">
            <Icon name="file-code" size={14} />
            {exercise.filename ?? 'Fill.java'}
          </span>
          <span className="code-lang">JAVA 8</span>
        </div>
        <div className="fill-lines">
          {exercise.template.map((line, lineIndex) => (
            <div className="fill-line" key={lineIndex}>
              <span className="code-ln" aria-hidden="true">
                {String(lineIndex + 1).padStart(2, '0')}
              </span>
              <code>
                {line.split(/(\{\{\d+\}\})/g).map((part, partIndex) => {
                  const match = part.match(/^\{\{(\d+)\}\}$/);
                  if (!match) return <span key={partIndex}>{part}</span>;
                  const blankId = match[1];
                  const blank = exercise.blanks.find((item) => item.id === blankId);
                  const value = filled[blankId];
                  const correct = final && value === blank?.answer;
                  const wrong = final && value && value !== blank?.answer;
                  return (
                    <button
                      type="button"
                      key={partIndex}
                      className={`blank-slot ${activeBlank === blankId && !readOnly ? 'is-active' : ''} ${
                        value ? 'is-filled' : ''
                      } ${correct ? 'is-correct' : ''} ${wrong ? 'is-wrong' : ''}`}
                      onClick={() => !readOnly && setActiveBlank(blankId)}
                      disabled={readOnly}
                      aria-label={`空位 ${blankId}：${value ?? '未填写'}`}
                      data-blank-id={blankId}
                    >
                      {value ?? '\u00a0\u00a0\u00a0\u00a0'}
                    </button>
                  );
                })}
              </code>
            </div>
          ))}
        </div>
      </div>
      <div className="token-bank" aria-label="词库">
        {bank.map((token) => {
          const used = Object.values(filled).includes(token);
          return (
            <button
              type="button"
              key={token}
              className={`token-chip ${used ? 'is-used' : ''}`}
              onClick={() => fillBlank(token)}
              disabled={readOnly || !activeBlank}
            >
              {token}
            </button>
          );
        })}
      </div>
      {final && (
        <div className="answer-key-row">
          <span>正确填法</span>
          <strong>{exercise.blanks.map((blank) => blank.answer).join(' · ')}</strong>
        </div>
      )}
    </div>
  );
}

function OrderLines({
  exercise,
  order,
  bankState,
  addLine,
  removeLine,
  final,
  readOnly,
}: {
  exercise: OrderLinesExercise;
  order: string[];
  bankState: { id: string; text: string }[];
  addLine: (id: string) => void;
  removeLine: (id: string) => void;
  final: boolean;
  readOnly: boolean;
}) {
  const available = exercise.lines.filter((line) => !order.includes(line.id));
  return (
    <div className="order-block">
      <div className="field-label">
        你的排序
        <span>点击上方已选行可以撤回；点击下方行可以追加</span>
      </div>
      <div className={`order-answer code-window ${order.length === 0 ? 'is-empty' : ''}`}>
        <div className="code-head">
          <span className="code-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span className="code-file">
            <Icon name="list-ordered" size={14} />
            组装区
          </span>
          <span className="code-lang">{order.length} / {exercise.lines.length}</span>
        </div>
        <div className="order-answer-list">
          {order.length === 0 && (
            <div className="order-placeholder">
              <Icon name="mouse-pointer-click" size={17} />
              从下面的代码块里，先放第一行进来
            </div>
          )}
          {bankState.map((line, index) => (
            <button
              type="button"
              className={`order-line ${final && exercise.correctOrder[index] === line.id ? 'is-correct' : ''}`}
              key={line.id}
              data-line-id={line.id}
              onClick={() => removeLine(line.id)}
              disabled={readOnly}
              aria-label={`第 ${index + 1} 行，点击撤回：${line.text}`}
            >
              <span className="order-number">{index + 1}</span>
              <code>
                <InlineText text={line.text} />
              </code>
              <Icon name="x" size={14} />
            </button>
          ))}
        </div>
      </div>
      <div className="field-label field-label--sub">
        可用代码块
        <span>已选 {order.length} / {exercise.lines.length}</span>
      </div>
      <div className="order-bank">
        {available.map((line) => (
          <button
            type="button"
            className="order-chip"
            key={line.id}
            data-line-id={line.id}
            onClick={() => addLine(line.id)}
            disabled={readOnly}
          >
            <Icon name="plus" size={14} />
            <code>
              <InlineText text={line.text} />
            </code>
          </button>
        ))}
        {available.length === 0 && <span className="order-bank-empty">所有代码块都已放入组装区。</span>}
      </div>
    </div>
  );
}
