import { Modal } from '@mantine/core';
import { useNavigate } from 'react-router-dom';
import { course, getRequiredExerciseList } from '../lib/content';
import { areAllLevelsComplete, getContinueLevelId } from '../lib/levelFlow';
import { getActiveMistakes, getLevelEarnedXp, useProgress } from '../lib/progress';
import type { Level } from '../lib/types';
import { Icon } from './Icon';

export function CompletionCelebration({
  opened,
  onClose,
  level,
}: {
  opened: boolean;
  onClose: () => void;
  level: Level;
}) {
  const navigate = useNavigate();
  const { state } = useProgress();
  const lp = state.levels[String(level.id)];
  const required = getRequiredExerciseList(level);
  const records = lp?.exercises ?? {};
  const solvedCount = required.filter((exercise) => records[exercise.id]?.solved).length;
  const revealedCount = required.filter((exercise) => records[exercise.id]?.revealed).length;
  const stars = lp?.stars ?? 1;
  const earnedXp = getLevelEarnedXp(state, level.id);
  const unlockedBadges = course.badges.filter((badge) => Boolean(state.badges[badge.id]));
  const activeMistakes = getActiveMistakes(state).length;
  const placement = Boolean(lp?.completedByPlacement);
  const allDone = areAllLevelsComplete(state);
  const nextLevelId = getContinueLevelId(state);

  function go(path: string) {
    onClose();
    navigate(path);
  }

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      centered
      size="lg"
      withCloseButton={false}
      padding={0}
      classNames={{ content: 'celebrate-modal', body: 'celebrate-body', overlay: 'celebrate-overlay' }}
    >
      <div className="celebrate">
        <button type="button" className="icon-btn celebrate-close" onClick={onClose} aria-label="关闭通关结算">
          <Icon name="x" size={19} />
        </button>
        <div className="celebrate-sun" aria-hidden="true" />
        <div className="celebrate-art">
          <span className="celebrate-medal">
            <Icon name={placement ? 'zap' : 'trophy'} size={42} />
          </span>
          <span className="celebrate-spark celebrate-spark--one">✦</span>
          <span className="celebrate-spark celebrate-spark--two">✦</span>
          <span className="celebrate-spark celebrate-spark--three">✦</span>
        </div>
        <span className="eyebrow">LEVEL {String(level.id).padStart(2, '0')} · CLEARED</span>
        <h2>{placement ? `跳关通过，第 ${level.id} 关点亮。` : `第 ${level.id} 关，通关！`}</h2>
        <p className="celebrate-lead">
          {placement
            ? `你独立答对了全部跳关题，证明自己已经掌握「${level.title}」的核心。下一关的路已经为你打开。`
            : `你完成了「${level.title}」的 5 个阶段，也在练习与代码审查里把知识变成了手感。这一关的每一步都算数。`}
        </p>
        <div className="celebrate-stars" aria-label={`${stars} 星评价`}>
          {[1, 2, 3].map((value) => (
            <span key={value} className={value <= stars ? 'is-earned' : ''}>
              <Icon name="star" size={30} />
            </span>
          ))}
        </div>
        <div className="celebrate-stats">
          <div>
            <strong><Icon name="zap" size={15} /> {earnedXp}</strong>
            <span>本关经验</span>
          </div>
          <div>
            <strong>{placement ? 3 : solvedCount} / {required.length}</strong>
            <span>{placement ? '跳关答对' : '独立答对'}</span>
          </div>
          <div>
            <strong>{revealedCount}</strong>
            <span>看答案的题</span>
          </div>
        </div>
        <div className="celebrate-badges">
          {unlockedBadges.map((badge) => (
            <span className="celebrate-badge" key={badge.id}>
              <Icon name={badge.icon} size={14} />
              {badge.name}
            </span>
          ))}
        </div>
        <div className="celebrate-actions">
          <button type="button" className="btn btn--primary" onClick={() => go('/map')}>
            打开关卡地图
            <Icon name="arrow-right" size={16} />
          </button>
          <button
            type="button"
            className="btn btn--soft"
            onClick={() => go(activeMistakes > 0 ? '/review' : allDone ? '/badges' : `/level/${nextLevelId}`)}
          >
            {activeMistakes > 0
              ? `去收服 ${activeMistakes} 道错题`
              : allDone
                ? '看看点亮的徽章'
                : `继续第 ${nextLevelId} 关`}
          </button>
        </div>
      </div>
    </Modal>
  );
}
