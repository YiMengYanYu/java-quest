import { useEffect, useMemo, useRef, useState } from 'react';
import { Modal } from '@mantine/core';
import { useNavigate } from 'react-router-dom';
import { getReadyLevel } from '../lib/content';
import { useProgress } from '../lib/progress';
import { ExerciseCard } from './ExerciseCard';
import { Icon } from './Icon';

export function usePlacementQuiz() {
  const [opened, setOpened] = useState(false);
  return { opened, open: () => setOpened(true), close: () => setOpened(false) };
}

export function PlacementQuiz({
  opened,
  onClose,
  levelId = 1,
}: {
  opened: boolean;
  onClose: () => void;
  levelId?: number;
}) {
  const navigate = useNavigate();
  const level = useMemo(() => getReadyLevel(levelId), [levelId]);
  const exercises = useMemo(() => level?.placement.exercises ?? [], [level]);
  const { state, passPlacement, clearMistake, recordWrongAttempt } = useProgress();
  const [step, setStep] = useState(0);
  const [results, setResults] = useState<Record<string, boolean>>({});
  const [finished, setFinished] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const passed = exercises.length > 0 && exercises.every((exercise) => results[exercise.id] === true);
  const alreadyPassed = state.levels[String(levelId)]?.completedByPlacement === true;

  useEffect(() => {
    if (!opened) {
      setStep(0);
      setResults({});
      setFinished(false);
    }
  }, [opened, levelId]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [step, finished]);

  useEffect(() => {
    // All three questions must be solved correctly; revealing an answer does not count.
    if (opened && exercises.length > 0 && exercises.every((exercise) => results[exercise.id] === true)) {
      passPlacement(levelId);
    }
  }, [opened, results, exercises, passPlacement, levelId]);

  if (!level) return null;
  const current = exercises[step];
  const nextPath = `/level/${levelId}`;

  function handleComplete(solved: boolean) {
    if (!current) return;
    setResults((prev) => ({ ...prev, [current.id]: solved }));
    if (solved) clearMistake(current.id);
  }

  function handleContinue() {
    if (step < exercises.length - 1) {
      setStep((value) => value + 1);
    } else {
      setFinished(true);
    }
  }

  function resetQuiz() {
    setStep(0);
    setResults({});
    setFinished(false);
  }

  const closeAnd = (path: string) => {
    onClose();
    navigate(path);
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      centered
      size="lg"
      padding={0}
      withCloseButton={false}
      classNames={{ content: 'placement-modal', body: 'placement-body', overlay: 'placement-overlay' }}
      aria-label={`第 ${levelId} 关跳关测试`}
    >
      <div className="placement-top">
        <div>
          <span className="placement-kicker">
            <Icon name="zap" size={15} /> 跳关测试 · 第 {levelId} 关
          </span>
          <h2>{finished ? (passed ? '通关，干净利落。' : '差一点点，拼图还没齐。') : '你已经有手感了吗？'}</h2>
        </div>
        <button type="button" className="icon-btn" aria-label="关闭跳关测试" onClick={onClose}>
          <Icon name="x" size={19} />
        </button>
      </div>

      {!finished && current && (
        <>
          <div className="placement-progress">
            <div className="placement-steps" aria-label={`第 ${step + 1} 题，共 ${exercises.length} 题`}>
              {exercises.map((exercise, index) => (
                <span
                  className={`placement-step ${index === step ? 'is-current' : ''} ${
                    results[exercise.id] === true ? 'is-done' : ''
                  }`}
                  key={exercise.id}
                >
                  {results[exercise.id] === true ? <Icon name="check" size={12} strokeWidth={3} /> : index + 1}
                </span>
              ))}
            </div>
            <div className="placement-progress-copy">答错不扣分 · 可随时重试</div>
          </div>
          <div className="placement-scroll" ref={scrollRef}>
            {step === 0 && <p className="placement-intro">{level.placement.intro}</p>}
            <ExerciseCard
              key={current.id}
              exercise={current}
              mode="placement"
              indexLabel={`第 ${step + 1} 题 / 共 ${exercises.length} 题`}
              onWrong={(answerSummary) =>
                recordWrongAttempt({
                  exerciseId: current.id,
                  levelId,
                  sectionId: 'placement',
                  title: current.title,
                  answer: answerSummary,
                  affectsLevel: false,
                })
              }
              onComplete={handleComplete}
              onContinue={handleContinue}
              continueLabel={step < exercises.length - 1 ? '下一题' : '查看测试结果'}
              allowRetryAfterReveal={false}
            />
          </div>
        </>
      )}

      {finished && (
        <div className="placement-result">
          <div className={`placement-result-mark ${passed ? 'is-pass' : 'is-retry'}`}>
            <Icon name={passed ? 'trophy' : 'compass'} size={38} />
          </div>
          {passed ? (
            <>
              <h3>第 {levelId} 关，直接点亮。</h3>
              <p>
                你独立答对了全部 3 题，完整经验与三星评价已经记入档案。徽章「跳关测试员」也一起到账。
                如果仍然想读讲解、做练习，第 {levelId} 关的完整内容一直为你开放，随时可以回去看看。
              </p>
              <div className="placement-summary-row">
                <span><Icon name="star" size={15} /> 三星评价</span>
                <span><Icon name="zap" size={15} /> +{level.xp} XP</span>
                <span><Icon name="award" size={15} /> 跳关测试员</span>
              </div>
            </>
          ) : (
            <>
              <h3>没关系，这只是热身。</h3>
              <p>
                答错不扣经验，也不扣星；刚才的错题已经收进错题本，等你随时回来收服。
                回到第 {levelId} 关读一遍知识讲解，这几道题就会变得很顺手。
              </p>
              <div className="placement-summary-row">
                <span><Icon name="book-open" size={15} /> 约 {level.minutes} 分钟</span>
                <span><Icon name="lightbulb" size={15} /> 提示 → 思路 → 答案</span>
                <span><Icon name="shield" size={15} /> 答错不扣分</span>
              </div>
            </>
          )}
          <div className="placement-actions">
            {passed ? (
              <>
                <button type="button" className="btn btn--primary" onClick={() => closeAnd(nextPath)}>
                  进入第 {levelId} 关
                  <Icon name="arrow-right" size={16} />
                </button>
                <button type="button" className="btn btn--soft" onClick={() => closeAnd('/map')}>
                  打开关卡地图
                </button>
              </>
            ) : (
              <>
                <button type="button" className="btn btn--primary" onClick={() => closeAnd(nextPath)}>
                  去第 {levelId} 关学习
                  <Icon name="arrow-right" size={16} />
                </button>
                <button type="button" className="btn btn--soft" onClick={resetQuiz}>
                  再测一次
                </button>
              </>
            )}
          </div>
          {alreadyPassed && passed && (
            <p className="placement-footnote">你的档案里已经记录过这次跳关通过。</p>
          )}
        </div>
      )}
    </Modal>
  );
}
