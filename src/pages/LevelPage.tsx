import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BlockList } from '../components/ContentBlocks';
import { CompletionCelebration } from '../components/CompletionCelebration';
import { ExerciseCard } from '../components/ExerciseCard';
import { Icon } from '../components/Icon';
import { InlineText } from '../components/InlineText';
import {
  STAGES,
  getLevelMaxXp,
  getLevelSummary,
  getReadyLevel,
  getStage,
  isLevelUnlocked,
} from '../lib/content';
import {
  getActiveMistakes,
  getLevelSectionCount,
  useProgress,
  type LevelProgress,
} from '../lib/progress';
import type { Exercise, Level, StageId } from '../lib/types';

const readingStages: StageId[] = ['story', 'concept'];

function firstIncompleteStage(lp: LevelProgress | undefined): StageId {
  if (!lp) return 'story';
  if (lp.completed) return 'story';
  return STAGES.find((stage) => !lp.sections[stage.id])?.id ?? 'story';
}

function scrollToId(id: string) {
  window.setTimeout(() => {
    const node = document.getElementById(id);
    if (!node) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    node.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  }, 80);
}

function Stars({ count, size = 16 }: { count: number; size?: number }) {
  return (
    <span className="star-row" aria-label={`${count} 星`}>
      {[1, 2, 3].map((value) => (
        <span className={value <= count ? 'is-filled' : ''} key={value}>
          <Icon name="star" size={size} />
        </span>
      ))}
    </span>
  );
}

function LevelUnavailable({ levelId }: { levelId: number }) {
  const navigate = useNavigate();
  const summary = getLevelSummary(levelId);
  return (
    <div className="page level-page">
      <div className="empty-page-card">
        <span className="empty-page-icon">
          <Icon name="compass" size={34} />
        </span>
        <span className="eyebrow">UNDER CONSTRUCTION</span>
        <h1>{summary ? `第 ${summary.order} 关正在备课中` : '这一页还没有关卡'}</h1>
        <p>
          {summary
            ? `${summary.title} 的内容还在准备中。可以先回到关卡地图，看看已经开放的关卡。`
            : '这块地图还没有画出来。回到关卡地图，继续探索已经开放的内容。'}
        </p>
        <div className="empty-page-actions">
          <button type="button" className="btn btn--primary" onClick={() => navigate('/map')}>
            打开关卡地图
            <Icon name="arrow-right" size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}

function LevelLocked({ levelId, title }: { levelId: number; title: string }) {
  const navigate = useNavigate();
  return (
    <div className="page level-page">
      <div className="empty-page-card">
        <span className="empty-page-icon"><Icon name="lock" size={32} /></span>
        <span className="eyebrow">LOCKED · SEQUENTIAL PATH</span>
        <h1>第 {levelId} 关还没有解锁</h1>
        <p>
          “{title}”需要先完成第 {levelId - 1} 关。想提前挑战？回到关卡地图，可以在那里参加本关的跳关测试；
          独立答对 3 道题，就直接点亮这一关。
        </p>
        <div className="empty-page-actions">
          <button type="button" className="btn btn--primary" onClick={() => navigate(`/level/${levelId - 1}`)}>
            先去第 {levelId - 1} 关
            <Icon name="arrow-right" size={16} />
          </button>
          <button type="button" className="btn btn--soft" onClick={() => navigate('/map')}>
            打开关卡地图
          </button>
        </div>
      </div>
    </div>
  );
}

function StageRail({
  level,
  lp,
  stageId,
  onSelect,
}: {
  level: Level;
  lp: LevelProgress | undefined;
  stageId: StageId;
  onSelect: (stage: StageId) => void;
}) {
  return (
    <nav className="stage-rail" aria-label="本关阶段">
      {STAGES.map((stage, index) => {
        const active = stage.id === stageId;
        const done = Boolean(lp?.sections[stage.id]);
        return (
          <button
            type="button"
            key={stage.id}
            className={`stage-pill ${active ? 'is-active' : ''} ${done ? 'is-done' : ''}`}
            onClick={() => onSelect(stage.id)}
            aria-current={active ? 'step' : undefined}
            aria-label={`第 ${index + 1} 阶段 ${stage.label}，${done ? '已完成' : '未完成'}`}
          >
            <span className="stage-pill-icon">
              <Icon name={done && !active ? 'check' : stage.icon} size={17} />
            </span>
            <span className="stage-pill-copy">
              <em>{String(index + 1).padStart(2, '0')}</em>
              <strong>{stage.label}</strong>
            </span>
            {done && <span className="stage-pill-state"><Icon name="check-circle" size={15} /></span>}
          </button>
        );
      })}
    </nav>
  );
}

export function LevelPage() {
  const params = useParams<{ levelId: string }>();
  const levelId = Number(params.levelId);
  const level = getReadyLevel(levelId);
  const { state, startLevel, completeReadingSection, recordWrongAttempt, completeExercise } = useProgress();
  const [stageId, setStageId] = useState<StageId>(() => firstIncompleteStage(state.levels[String(levelId)]));
  const [celebrateOpen, setCelebrateOpen] = useState(false);
  const previousCompleted = useRef<boolean | null>(null);
  const lp = state.levels[String(levelId)];
  const completedLevelIds = new Set(
    Object.entries(state.levels)
      .filter(([, levelProgress]) => levelProgress.completed)
      .map(([id]) => Number(id)),
  );
  const unlocked = Boolean(lp?.completed) || isLevelUnlocked(levelId, completedLevelIds);

  useEffect(() => {
    setStageId(firstIncompleteStage(state.levels[String(levelId)]));
    setCelebrateOpen(false);
    previousCompleted.current = null;
    // Reset local stage only when navigating to a different level.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [levelId]);

  useEffect(() => {
    if (level && unlocked) startLevel(level.id);
  }, [level, unlocked, startLevel]);

  const completed = Boolean(lp?.completed);

  useEffect(() => {
    if (!level) return;
    if (previousCompleted.current === null) {
      previousCompleted.current = completed;
      return;
    }
    if (completed && !previousCompleted.current) setCelebrateOpen(true);
    previousCompleted.current = completed;
  }, [completed, level]);

  if (!level) return <LevelUnavailable levelId={levelId} />;
  if (!unlocked) return <LevelLocked levelId={levelId} title={level.title} />;
  const currentLevel: Level = level;

  const earnedXp = lp
    ? Object.values(lp.exercises).reduce((sum, record) => sum + record.xpAwarded, 0) +
      (lp.sections.story ? level.story.xp : 0) +
      (lp.sections.concept ? level.concept.xp : 0)
    : 0;
  const maxXp = getLevelMaxXp(level);
  const sectionCount = getLevelSectionCount(lp);
  const progressPercent = Math.round((sectionCount / STAGES.length) * 100);
  const activeStage = getStage(stageId);
  const activeIndex = STAGES.findIndex((stage) => stage.id === stageId);
  const nextStage = STAGES[activeIndex + 1];
  const prevStage = STAGES[activeIndex - 1];
  const sectionDone = Boolean(lp?.sections[stageId]);
  const activeMistakes = getActiveMistakes(state).length;

  function goStage(target: StageId) {
    setStageId(target);
    scrollToId('stage-content');
  }

  function sectionTitle(): string {
    if (stageId === 'story') return currentLevel.story.title;
    if (stageId === 'concept') return currentLevel.concept.title;
    if (stageId === 'practice') return currentLevel.practice.title;
    if (stageId === 'ai-review') return currentLevel.aiReview.title;
    return currentLevel.boss.title;
  }

  function sectionKicker(): string {
    if (stageId === 'story') return currentLevel.story.kicker;
    if (stageId === 'concept') return currentLevel.concept.kicker;
    if (stageId === 'practice') return currentLevel.practice.kicker;
    if (stageId === 'ai-review') return currentLevel.aiReview.kicker;
    return currentLevel.boss.kicker;
  }

  function sectionIntro(): string | undefined {
    if (stageId === 'concept') return currentLevel.concept.subtitle;
    if (stageId === 'practice') return currentLevel.practice.intro;
    if (stageId === 'ai-review') return currentLevel.aiReview.intro;
    if (stageId === 'boss') return currentLevel.boss.intro;
    return undefined;
  }

  function handleNextStage() {
    if (stageId === 'boss') {
      setCelebrateOpen(true);
      return;
    }
    if (nextStage) goStage(nextStage.id);
  }

  function handleReadingNext() {
    if (!sectionDone && (stageId === 'story' || stageId === 'concept')) {
      const xp = stageId === 'story' ? currentLevel.story.xp : currentLevel.concept.xp;
      completeReadingSection(currentLevel.id, stageId, xp);
    }
    if (nextStage) goStage(nextStage.id);
  }

  function exerciseCallbacks(exercise: Exercise) {
    return {
      onWrong: (answerSummary: string) =>
        recordWrongAttempt({
          exerciseId: exercise.id,
          levelId: currentLevel.id,
          sectionId: stageId,
          title: exercise.title,
          answer: answerSummary,
          affectsLevel: true,
        }),
      onComplete: (solved: boolean) =>
        completeExercise({
          exerciseId: exercise.id,
          levelId: currentLevel.id,
          sectionId: stageId,
          xp: exercise.xp,
          solved,
        }),
    };
  }

  const conceptHeadings = level.concept.blocks.filter(
    (block): block is Extract<(typeof level.concept.blocks)[number], { type: 'heading' }> => block.type === 'heading',
  );
  const bossDoneCount = level.boss.steps.filter((step) => lp?.exercises[step.id]?.completed).length;

  return (
    <>
      <div className="page level-page">
        <section className={`level-hero accent-${level.accent}`}>
          <div className="level-hero-glow" aria-hidden="true" />
          <div className="level-hero-grid">
            <div className="level-hero-copy">
              <Link to="/map" className="back-link">
                <Icon name="arrow-left" size={15} />
                返回关卡地图
              </Link>
              <div className="level-kicker">
                <span>第 {level.id} 关</span>
                <i />
                <span>{level.chapterRef}</span>
                <i />
                <span>Java 8</span>
              </div>
              <h1>{level.title}</h1>
              <p className="level-headline">{level.headline}</p>
              <p className="level-intro">{level.intro}</p>
              <div className="level-meta-row">
                <span><Icon name="clock" size={15} /> 约 {level.minutes} 分钟</span>
                <span><Icon name="target" size={15} /> {level.difficulty}</span>
                <span><Icon name="zap" size={15} /> 最高 {maxXp} XP</span>
                <span><Icon name="bot" size={15} /> 含 AI 代码审查</span>
              </div>
              <div className="objective-grid">
                {level.objectives.map((objective) => (
                  <div className="objective-item" key={objective.title}>
                    <span className="objective-icon">
                      <Icon name={objective.icon} size={19} />
                    </span>
                    <div>
                      <strong>{objective.title}</strong>
                      <span>{objective.text}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <aside className="level-status-card" aria-label="本关进度">
              <div className="status-card-top">
                <span className="eyebrow eyebrow--light">LEVEL PROGRESS</span>
                <span className={`status-pill ${completed ? 'is-complete' : lp?.started ? 'is-progress' : 'is-ready'}`}>
                  {completed ? (lp?.completedByPlacement ? '跳关通过' : '已通关') : lp?.started ? '闯关中' : '待启程'}
                </span>
              </div>
              <div className="status-ring-row">
                <div className="status-ring">
                  <svg viewBox="0 0 112 112" role="img" aria-label={`本关完成度 ${progressPercent}%`}>
                    <circle cx="56" cy="56" r="46" className="ring-track" />
                    <circle
                      cx="56"
                      cy="56"
                      r="46"
                      className="ring-fill"
                      strokeDasharray={`${(progressPercent / 100) * 289} 289`}
                    />
                  </svg>
                  <div>
                    <strong>{progressPercent}%</strong>
                    <span>本关进度</span>
                  </div>
                </div>
                <div className="status-ring-copy">
                  <span>阶段完成</span>
                  <strong>{sectionCount} <em>/ {STAGES.length}</em></strong>
                  <span className="status-stars-label">星级评价</span>
                  <Stars count={lp?.stars ?? 0} size={18} />
                </div>
              </div>
              <div className="status-rows">
                <div>
                  <span>已获得经验</span>
                  <strong>{earnedXp} <em>/ {maxXp} XP</em></strong>
                </div>
                <div>
                  <span>学习约定</span>
                  <strong className="status-promise">答错不扣经验，也不扣星</strong>
                </div>
              </div>
              {completed ? (
                <button type="button" className="btn btn--light btn--block" onClick={() => setCelebrateOpen(true)}>
                  <Icon name="trophy" size={17} />
                  查看通关结算
                </button>
              ) : (
                <button type="button" className="btn btn--light btn--block" onClick={() => goStage(firstIncompleteStage(lp))}>
                  <Icon name="play" size={17} />
                  {lp?.started ? '继续上次的阶段' : '从这里出发'}
                </button>
              )}
              <div className="status-footnote">
                <Icon name="shield-check" size={14} />
                进度会自动保存到本机浏览器
              </div>
            </aside>
          </div>
        </section>

        {completed && (
          <div className="completion-banner">
            <span className="completion-banner-icon">
              <Icon name={lp?.completedByPlacement ? 'zap' : 'trophy'} size={27} />
            </span>
            <div>
              <strong>
                {lp?.completedByPlacement
                  ? `跳关通过，第 ${currentLevel.id} 关已经点亮。`
                  : `第 ${currentLevel.id} 关通关！这一路的每一步都算数。`}
              </strong>
              <span>
                {lp?.stars ?? 1} 星评价 · 已获得 {earnedXp} XP
                {activeMistakes > 0 ? ` · 还有 ${activeMistakes} 道错题可以顺手收服` : ' · 错题本里没有待处理的错题'}
              </span>
            </div>
            <div className="completion-banner-actions">
              <button type="button" className="btn btn--soft" onClick={() => setCelebrateOpen(true)}>
                查看结算
              </button>
              <Link to={activeMistakes > 0 ? '/review' : '/map'} className="btn btn--primary">
                {activeMistakes > 0 ? '去复习关' : '打开关卡地图'}
                <Icon name="arrow-right" size={15} />
              </Link>
            </div>
          </div>
        )}

        <StageRail level={level} lp={lp} stageId={stageId} onSelect={goStage} />

        <section id="stage-content" className={`section-card section-card--${stageId}`} aria-labelledby="stage-title">
          <header className="section-head">
            <div>
              <span className="section-kicker">
                <span className="section-kicker-index">{String(activeIndex + 1).padStart(2, '0')}</span>
                {sectionKicker().replace(/^\d+\s*·\s*/, '')}
              </span>
              <h2 id="stage-title">{sectionTitle()}</h2>
              {sectionIntro() && (
                <p className="section-sub">
                  <InlineText text={sectionIntro() ?? ''} />
                </p>
              )}
            </div>
            <span className="section-icon-badge" aria-hidden="true">
              <Icon name={activeStage.icon} size={30} />
            </span>
          </header>

          {stageId === 'story' && (
            <div className="section-body">
              <BlockList blocks={level.story.blocks} />
            </div>
          )}

          {stageId === 'concept' && (
            <>
              <nav className="concept-toc" aria-label="知识讲解小节">
                <span>这一节</span>
                {conceptHeadings.map((heading) => (
                  <button
                    type="button"
                    key={heading.anchor ?? heading.text}
                    onClick={() => scrollToId(heading.anchor ?? '')}
                  >
                    {heading.text.replace(/^\d+\.\s*/, '')}
                  </button>
                ))}
              </nav>
              <div className="section-body">
                <BlockList blocks={level.concept.blocks} />
              </div>
            </>
          )}

          {stageId === 'practice' && (
            <div className="section-body">
              <div className="exercise-stack">
                {level.practice.exercises.map((exercise, index) => {
                  const record = lp?.exercises[exercise.id];
                  return (
                    <ExerciseCard
                      key={exercise.id}
                      exercise={exercise}
                      mode="level"
                      indexLabel={`热身 ${String(index + 1).padStart(2, '0')} / ${String(level.practice.exercises.length).padStart(2, '0')}`}
                      initialCompleted={Boolean(record?.completed)}
                      initialSolved={Boolean(record?.solved)}
                      {...exerciseCallbacks(exercise)}
                    />
                  );
                })}
              </div>
            </div>
          )}

          {stageId === 'ai-review' && (
            <div className="section-body">
              <div className="ai-console">
                <span className="ai-console-avatar">
                  <Icon name="bot" size={22} />
                </span>
                <div>
                  <strong>AI 交付已生成</strong>
                  <span>审查模式开启：核对文件名、类名、入口签名与每一个标准方法名。</span>
                </div>
                <span className="ai-console-tag">
                  <i className="pulse-dot" /> AWAITING REVIEW
                </span>
              </div>
              <div className="exercise-stack">
                <ExerciseCard
                  key={level.aiReview.exercise.id}
                  exercise={level.aiReview.exercise}
                  mode="level"
                  indexLabel="审查任务 01"
                  initialCompleted={Boolean(lp?.exercises[level.aiReview.exercise.id]?.completed)}
                  initialSolved={Boolean(lp?.exercises[level.aiReview.exercise.id]?.solved)}
                  {...exerciseCallbacks(level.aiReview.exercise)}
                />
              </div>
              <div className="review-reminder">
                <span><Icon name="eye" size={16} /> 别被“看起来很可疑”的字符串带偏，只盯住会让编译器或 JVM 报错的地方。</span>
                <span><Icon name="brain" size={16} /> 不确定时，按“提示 → 思路 → 答案”慢慢拆。</span>
              </div>
            </div>
          )}

          {stageId === 'boss' && (
            <div className="section-body boss-arena">
              <div className="boss-bar">
                <div className="boss-bar-main">
                  <span className="boss-bar-icon">
                    <Icon name="crown" size={22} />
                  </span>
                  <div>
                    <strong>欢迎页上线任务</strong>
                    <span>三道门，全部通过才算通关</span>
                  </div>
                </div>
                <div className="boss-bar-progress">
                  <div className="boss-progress-track">
                    <span style={{ width: `${(bossDoneCount / level.boss.steps.length) * 100}%` }} />
                  </div>
                  <span>{bossDoneCount} / {level.boss.steps.length} 已通过</span>
                </div>
              </div>
              <div className="exercise-stack boss-stack">
                {level.boss.steps.map((step, index) => {
                  const record = lp?.exercises[step.id];
                  return (
                    <ExerciseCard
                      key={step.id}
                      exercise={step}
                      mode="level"
                      indexLabel={`第 ${index + 1} 道门 / 共 ${level.boss.steps.length} 道门`}
                      initialCompleted={Boolean(record?.completed)}
                      initialSolved={Boolean(record?.solved)}
                      {...exerciseCallbacks(step)}
                    />
                  );
                })}
              </div>
              {sectionDone && (
                <div className="boss-cleared">
                  <span className="boss-cleared-icon">
                    <Icon name="crown" size={24} />
                  </span>
                  <div>
                    <strong>三道门全部通过，Boss 已被击败。</strong>
                    <span>欢迎页可以在 Java 8 下编译并运行，第一步真的走通了。</span>
                  </div>
                </div>
              )}
            </div>
          )}

          <footer className="section-footer">
            <div className="section-footer-left">
              {prevStage && (
                <button type="button" className="btn btn--text" onClick={() => goStage(prevStage.id)}>
                  <Icon name="arrow-left" size={15} />
                  上一阶段：{prevStage.label}
                </button>
              )}
            </div>
            <div className="section-footer-right">
              {readingStages.includes(stageId) ? (
                <button type="button" className="btn btn--primary btn--lg" onClick={handleReadingNext}>
                  {sectionDone ? '继续前进' : '学会了，继续前进'}
                  {nextStage ? (
                    <>
                      <span className="btn-next-label">下一站：{nextStage.label}</span>
                      <Icon name="arrow-right" size={17} />
                    </>
                  ) : (
                    <Icon name="arrow-right" size={17} />
                  )}
                </button>
              ) : sectionDone ? (
                <button type="button" className="btn btn--primary btn--lg" onClick={handleNextStage}>
                  {stageId === 'boss' ? '查看通关结算' : `下一站：${nextStage?.label ?? '继续'}`}
                  <Icon name={stageId === 'boss' ? 'trophy' : 'arrow-right'} size={17} />
                </button>
              ) : (
                <div className="section-pending-note">
                  <Icon name="lock" size={15} />
                  完成本节所有题目后，下一站的按钮会亮起
                </div>
              )}
            </div>
          </footer>
        </section>
      </div>

      <CompletionCelebration opened={celebrateOpen} onClose={() => setCelebrateOpen(false)} level={level} />
    </>
  );
}
