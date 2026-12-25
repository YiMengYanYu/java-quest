import { useMemo, useState } from 'react';
import { Modal } from '@mantine/core';
import { Link, useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { PlacementQuiz } from '../components/PlacementQuiz';
import { STAGES, course, getReadyLevel } from '../lib/content';
import {
  areAllLevelsComplete,
  getContinueLevelId,
  isLevelOpen,
} from '../lib/levelFlow';
import { getActiveMistakes, getLevelEarnedXp, getLevelSectionCount, getResolvedMistakes, useProgress } from '../lib/progress';
import type { LevelSummary } from '../lib/types';

const worlds = [
  { part: '基础篇', kicker: 'WORLD 01 · FOUNDATION', description: '先学会让程序跑起来、会判断、会循环、会存数据，再走向对象。' },
  { part: '面向对象篇', kicker: 'WORLD 02 · OBJECTS', description: '从封装、继承与多态，到异常、集合、IO 与多线程，把代码组织成系统。' },
];

export function MapPage() {
  const navigate = useNavigate();
  const { state } = useProgress();
  const [previewLevel, setPreviewLevel] = useState<LevelSummary | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [placementLevelId, setPlacementLevelId] = useState(1);
  const [placementOpen, setPlacementOpen] = useState(false);
  const activeMistakes = getActiveMistakes(state);
  const resolvedMistakes = getResolvedMistakes(state);
  const allDone = areAllLevelsComplete(state);
  const continueId = getContinueLevelId(state);
  const currentLevel = useMemo(() => course.levels.find((item) => item.id === continueId) ?? course.levels[0], [continueId]);
  const currentReady = getReadyLevel(currentLevel.id);
  const lp = state.levels[String(currentLevel.id)];
  const completedLevels = course.levels.filter((item) => state.levels[String(item.id)]?.completed).length;
  const sectionCount = currentReady ? getLevelSectionCount(lp) : 0;
  const progressPercent = Math.round((sectionCount / STAGES.length) * 100);
  const readyLevels = course.levels.filter((item) => Boolean(getReadyLevel(item.id)));

  const grouped = useMemo(
    () =>
      worlds.map((world) => ({
        ...world,
        levels: course.levels.filter((item) => item.part === world.part),
      })),
    [],
  );

  function openLevel(item: LevelSummary) {
    if (getReadyLevel(item.id) && isLevelOpen(item.id, state)) navigate(`/level/${item.id}`);
    else setPreviewLevel(item);
  }

  function startPlacement(levelId: number) {
    setPreviewLevel(null);
    setPickerOpen(false);
    setPlacementLevelId(levelId);
    setPlacementOpen(true);
  }

  const continuePath = allDone ? '/level/1' : `/level/${continueId}`;
  const continueLabel = allDone ? '重温第 1 关' : lp?.started ? `继续第 ${continueId} 关` : `从第 ${continueId} 关开始`;

  const previewReady = previewLevel ? Boolean(getReadyLevel(previewLevel.id)) : false;
  const previewLocked = previewLevel ? !isLevelOpen(previewLevel.id, state) : false;
  const previewCompleted = previewLevel ? Boolean(state.levels[String(previewLevel.id)]?.completed) : false;

  return (
    <>
      <div className="page map-page">
        <section className="page-hero map-hero">
          <div>
            <span className="eyebrow">THE ROADMAP</span>
            <h1>关卡地图</h1>
            <p>
              一张从第一行代码通往并发世界的地图。
              <br className="desktop-break" />
              20 关已全部上线，按顺序解锁；想提前挑战，就参加那一关的跳关测试。
            </p>
          </div>
          <div className="map-hero-actions">
            <button type="button" className="btn btn--primary" onClick={() => navigate(continuePath)}>
              {continueLabel}
              <Icon name="arrow-right" size={17} />
            </button>
            <button type="button" className="btn btn--soft" onClick={() => setPickerOpen(true)}>
              <Icon name="zap" size={17} />
              跳关测试
            </button>
          </div>
        </section>

        <section className="map-summary">
          <div className="map-progress-card">
            <div className="map-progress-head">
              <div>
                <span className="eyebrow">{allDone ? 'ALL CLEARED' : 'CURRENT LEVEL'}</span>
                <h2>{allDone ? '20 关全部通关' : `第 ${currentLevel.id} 关 · ${currentLevel.title}`}</h2>
              </div>
              <span className={`status-pill ${lp?.completed ? 'is-complete' : lp?.started ? 'is-progress' : 'is-ready'}`}>
                {allDone ? '全部通关' : lp?.completed ? '已通关' : lp?.started ? '学习中' : '已开放'}
              </span>
            </div>
            <div className="map-progress-body">
              <div className="ring-wrap" aria-label={`完成度 ${allDone ? 100 : progressPercent}%`}>
                <svg viewBox="0 0 88 88" className="progress-ring" role="img">
                  <circle cx="44" cy="44" r="36" className="ring-track" />
                  <circle
                    cx="44"
                    cy="44"
                    r="36"
                    className="ring-fill"
                    strokeDasharray={`${((allDone ? 100 : progressPercent) / 100) * 226} 226`}
                  />
                </svg>
                <div className="ring-label">
                  <strong>{allDone ? 100 : progressPercent}%</strong>
                  <span>完成</span>
                </div>
              </div>
              <div className="map-progress-copy">
                <div className="map-progress-stages">
                  {STAGES.map((stage) => {
                    const done = allDone || Boolean(lp?.sections[stage.id]);
                    return (
                      <span className={done ? 'is-done' : ''} key={stage.id} title={stage.label}>
                        <Icon name={done ? 'check' : stage.icon} size={13} />
                        {stage.shortLabel}
                      </span>
                    );
                  })}
                </div>
                <p>
                  {allDone
                    ? '所有关卡都已点亮。可以回看任意一关，也可以去复习关、错题本或徽章墙看看这一路攒下的经验。'
                    : lp?.started
                      ? `已完成 ${sectionCount} / ${STAGES.length} 个阶段，接着上次的地方继续。`
                      : `从这一关开始。${currentLevel.hook}，一步一步把知识变成手感。`}
                </p>
                <div className="map-progress-actions">
                  <button type="button" className="text-link" onClick={() => navigate(continuePath)}>
                    {continueLabel}
                    <Icon name="arrow-right" size={15} />
                  </button>
                  {lp?.started && (
                    <span className="map-xp">
                      <Icon name="zap" size={14} /> 本关已获得 {getLevelEarnedXp(state, currentLevel.id)} XP
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="map-review-card">
            <div className="map-review-top">
              <span className="map-review-icon">
                <Icon name="refresh" size={22} />
              </span>
              <span className="eyebrow">REVIEW GATE</span>
            </div>
            <h2>复习关</h2>
            <p>
              {activeMistakes.length > 0
                ? `有 ${activeMistakes.length} 道错题正在等你收服。答对一道，就能把它从待复习队列里划掉。`
                : resolvedMistakes.length > 0
                  ? '待复习队列已经清零。你已经在复习关收服过错题，回头看看它们如何变成经验。'
                  : '错题不是失败，而是地图上的路标。答错的题会自动收进这里，等你准备好了再来。'}
            </p>
            <div className="map-review-stats">
              <div>
                <strong>{activeMistakes.length}</strong>
                <span>待复习</span>
              </div>
              <div>
                <strong>{resolvedMistakes.length}</strong>
                <span>已收服</span>
              </div>
              <div>
                <strong>{Object.keys(state.badges).length}/{course.badges.length}</strong>
                <span>已点亮徽章</span>
              </div>
            </div>
            <Link
              to={activeMistakes.length > 0 ? '/review' : resolvedMistakes.length > 0 ? '/mistakes' : allDone ? '/badges' : continuePath}
              className="btn btn--dark btn--block"
            >
              {activeMistakes.length > 0
                ? '进入复习关'
                : resolvedMistakes.length > 0
                  ? '查看已收服错题'
                  : allDone
                    ? '看看点亮的徽章'
                    : `去第 ${continueId} 关热身`}
              <Icon name="arrow-right" size={16} />
            </Link>
          </div>
        </section>

        <div className="map-legend">
          <span><i className="legend-dot legend-dot--ready" /> 已开放 · 可学习</span>
          <span><i className="legend-dot legend-dot--progress" /> 学习中</span>
          <span><i className="legend-dot legend-dot--complete" /> 已通关</span>
          <span><i className="legend-dot legend-dot--upcoming" /> 待解锁</span>
          <span className="map-legend-count">已通关 {completedLevels} / {course.levels.length} 关</span>
        </div>

        {grouped.map((world, worldIndex) => (
          <section className={`world-section world-section--${worldIndex === 0 ? 'foundation' : 'objects'}`} key={world.part}>
            <div className="world-heading">
              <div>
                <span className="eyebrow">{world.kicker}</span>
                <h2>{world.part}</h2>
              </div>
              <p>{world.description}</p>
              <span className="world-count">{world.levels.length} 关</span>
            </div>
            <div className="level-grid">
              {world.levels.map((item) => {
                const itemProgress = state.levels[String(item.id)];
                const ready = Boolean(getReadyLevel(item.id));
                const open = ready && isLevelOpen(item.id, state);
                const isDone = Boolean(itemProgress?.completed);
                const isStarted = Boolean(itemProgress?.started) && !isDone;
                return (
                  <button
                    type="button"
                    key={item.id}
                    className={`level-card accent-${item.accent} ${ready ? 'is-ready' : 'is-upcoming'} ${
                      isDone ? 'is-complete' : ''
                    } ${isStarted ? 'is-progress' : ''} ${!open && !isDone ? 'is-locked' : ''}`}
                    onClick={() => openLevel(item)}
                    aria-label={`第 ${item.order} 关 ${item.title}，${
                      isDone ? '已通关' : isStarted ? '学习中' : open ? '已开放' : '待解锁'
                    }`}
                  >
                    <div className="level-card-top">
                      <span className="level-number">{String(item.order).padStart(2, '0')}</span>
                      <span className="level-card-icon">
                        <Icon name={!open && !isDone ? 'lock' : item.icon} size={23} />
                      </span>
                      <span className="level-state">
                        {isDone ? (
                          <>
                            {itemProgress?.stars === 3 ? '三星通关' : `${itemProgress?.stars ?? 1} 星通关`}
                            <Icon name="check-circle" size={15} />
                          </>
                        ) : isStarted ? (
                          <>
                            学习中
                            <span className="state-dot" />
                          </>
                        ) : open ? (
                          <>
                            已开放
                            <Icon name="arrow-up-right" size={14} />
                          </>
                        ) : (
                          <>
                            待解锁
                            <Icon name="lock" size={13} />
                          </>
                        )}
                      </span>
                    </div>
                    <div className="level-card-body">
                      <span className="level-chapter">{item.chapterRef}</span>
                      <h3>{item.title}</h3>
                      <p className="level-hook">{item.hook}</p>
                      <p className="level-summary">{item.summary}</p>
                    </div>
                    <div className="level-card-foot">
                      <span><Icon name="clock" size={14} /> {item.minutes} 分钟</span>
                      <span><Icon name="zap" size={14} /> {item.xp} XP</span>
                      <span className="level-card-arrow">
                        {open ? <Icon name="arrow-right" size={17} /> : <span>{isDone ? '回看' : '看大纲'}</span>}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        ))}

        <div className="map-footnote">
          <Icon name="info" size={16} />
          <span>
            关卡按知识顺序解锁。想提前进入某一关？点击“跳关测试”，3 题全部独立答对即可点亮该关；答错不扣经验，可以随时重试。
          </span>
        </div>
      </div>

      <PlacementQuiz opened={placementOpen} onClose={() => setPlacementOpen(false)} levelId={placementLevelId} />

      <Modal
        opened={Boolean(previewLevel)}
        onClose={() => setPreviewLevel(null)}
        centered
        size="lg"
        title={null}
        withCloseButton={false}
        classNames={{ content: 'preview-modal', body: 'preview-modal-body' }}
      >
        {previewLevel && (
          <div className={`preview-level accent-${previewLevel.accent}`}>
            <div className="preview-head">
              <span className="level-number">{String(previewLevel.order).padStart(2, '0')}</span>
              <div>
                <span className="level-chapter">{previewLevel.chapterRef}</span>
                <h2>{previewLevel.title}</h2>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setPreviewLevel(null)}
                aria-label="关闭关卡预览"
              >
                <Icon name="x" size={19} />
              </button>
            </div>
            <p className="preview-hook">{previewLevel.hook}</p>
            <p className="preview-summary">{previewLevel.summary}</p>
            <div className="preview-section">
              <span className="field-label">这一关的知识地图</span>
              <div className="topic-chips">
                {previewLevel.topics.map((topic) => (
                  <span key={topic}>{topic}</span>
                ))}
              </div>
            </div>
            <div className="preview-section">
              <span className="field-label">前置知识</span>
              <p className="preview-prereq"><Icon name="git-branch" size={16} /> {previewLevel.prerequisites}</p>
            </div>
            <div className="preview-status">
              <span className="preview-status-icon"><Icon name={previewLocked ? 'lock' : 'compass'} size={20} /></span>
              <div>
                <strong>
                  {!previewReady
                    ? '这一关正在备课中'
                    : previewCompleted
                      ? '这一关已经通关'
                      : `还需要先完成第 ${previewLevel.id - 1} 关`}
                </strong>
                <p>
                  {!previewReady
                    ? '内容准备完成后会在关卡地图上开放。'
                    : previewLocked
                      ? '按知识顺序走会更稳；如果你已经学过，也可以直接参加本关跳关测试，独立答对 3 题即可点亮。'
                      : '回到地图开始学习，或者用跳关测试检验自己。'}
                </p>
              </div>
            </div>
            <div className="preview-actions">
              {previewReady && previewLocked && (
                <>
                  <button
                    type="button"
                    className="btn btn--primary"
                    onClick={() => {
                      const previousId = previewLevel.id - 1;
                      setPreviewLevel(null);
                      navigate(previousId >= 1 ? `/level/${previousId}` : '/map');
                    }}
                  >
                    先去第 {Math.max(1, previewLevel.id - 1)} 关
                    <Icon name="arrow-right" size={16} />
                  </button>
                  <button type="button" className="btn btn--soft" onClick={() => startPlacement(previewLevel.id)}>
                    <Icon name="zap" size={16} />
                    跳关测试本关
                  </button>
                </>
              )}
              {!previewReady && (
                <button type="button" className="btn btn--soft" onClick={() => setPreviewLevel(null)}>
                  关闭
                </button>
              )}
              {previewReady && !previewLocked && (
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => {
                    const targetId = previewLevel.id;
                    setPreviewLevel(null);
                    navigate(`/level/${targetId}`);
                  }}
                >
                  进入第 {previewLevel.id} 关
                  <Icon name="arrow-right" size={16} />
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>

      <Modal
        opened={pickerOpen}
        onClose={() => setPickerOpen(false)}
        centered
        size="lg"
        title="跳关测试 · 选择关卡"
        classNames={{ title: 'modal-title', body: 'modal-body picker-modal-body' }}
      >
        <p className="picker-intro">
          每关有 3 道跳关题，全部独立答对即可点亮该关并获得 150 XP。答错不扣经验，可以随时重试；通过前，错题会进入错题本。
        </p>
        <div className="picker-list">
          {readyLevels.map((item) => {
            const completed = Boolean(state.levels[String(item.id)]?.completed);
            return (
              <div className={`picker-row ${completed ? 'is-completed' : ''}`} key={item.id}>
                <span className="picker-number">{String(item.order).padStart(2, '0')}</span>
                <div className="picker-copy">
                  <strong>{item.title}</strong>
                  <span>{item.chapterRef}</span>
                </div>
                {completed ? (
                  <span className="picker-status">
                    <Icon name="check-circle" size={15} /> 已通关
                  </span>
                ) : (
                  <button type="button" className="btn btn--soft picker-start" onClick={() => startPlacement(item.id)}>
                    开始测试
                    <Icon name="arrow-right" size={14} />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </Modal>
    </>
  );
}
