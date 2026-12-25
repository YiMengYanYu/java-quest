import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ExerciseCard } from '../components/ExerciseCard';
import { Icon } from '../components/Icon';
import { TYPE_ICONS, TYPE_LABELS, getExercise, getLevelSummary } from '../lib/content';
import {
  getActiveMistakes,
  useProgress,
  type MistakeRecord,
} from '../lib/progress';
import { formatShortDate } from '../lib/format';

export function ReviewPage() {
  const { state, resolveMistake, recordWrongAttempt } = useProgress();
  const [queue, setQueue] = useState<MistakeRecord[]>(() => getActiveMistakes(state));
  const [round, setRound] = useState(0);

  const remaining = queue.filter((mistake) => !state.mistakes[mistake.exerciseId]?.resolvedAt).length;
  const resolvedInRound = queue.length - remaining;
  const progress = queue.length === 0 ? 0 : Math.round((resolvedInRound / queue.length) * 100);

  function reloadQueue() {
    setQueue(getActiveMistakes(state));
    setRound((value) => value + 1);
  }

  return (
    <div className="page review-page">
      <section className="page-hero review-hero">
        <div>
          <span className="eyebrow">REVIEW GATE</span>
          <h1>复习关</h1>
          <p>
            这里没有新知识，只有你曾经踩过的坑。
            <br className="desktop-break" />
            把一道错题重新答对，它就会从“待复习”变成“已掌握”。
          </p>
        </div>
        <div className="review-hero-card">
          <div className="review-hero-top">
            <span className="review-hero-icon"><Icon name="refresh" size={23} /></span>
            <span className="eyebrow">YOUR REVIEW RUN</span>
          </div>
          <div className="review-hero-stats">
            <div>
              <strong>{getActiveMistakes(state).length}</strong>
              <span>待复习</span>
            </div>
            <div>
              <strong>{state.stats.reviewsResolved}</strong>
              <span>累计收服</span>
            </div>
            <div>
              <strong>{resolvedInRound}/{queue.length || 0}</strong>
              <span>本轮进度</span>
            </div>
          </div>
        </div>
      </section>

      {queue.length === 0 ? (
        <section className="empty-card">
          <span className="empty-card-icon empty-card-icon--mint">
            <Icon name="check-circle" size={36} />
          </span>
          <span className="eyebrow">ALL CLEAR</span>
          <h2>错题本空着，说明你暂时没有需要回炉的题。</h2>
          <p>答错的题会自动出现在这里。先去关卡地图挑一关试试身手；每一道错题，都是一次更精准的进步机会。</p>
          <div className="empty-card-actions">
            <Link to="/map" className="btn btn--primary">
              打开关卡地图
              <Icon name="arrow-right" size={16} />
            </Link>
            <Link to="/mistakes" className="btn btn--soft">打开错题本</Link>
          </div>
        </section>
      ) : (
        <>
          <div className="review-run-bar">
            <div className="review-run-copy">
              <span className="eyebrow">CURRENT ROUND</span>
              <strong>{remaining === 0 ? '本轮错题已经清零。' : `还剩 ${remaining} 道错题，一题一题来。`}</strong>
            </div>
            <div className="review-run-progress">
              <div className="review-progress-track"><span style={{ width: `${progress}%` }} /></div>
              <span>{resolvedInRound} / {queue.length}</span>
            </div>
            <button type="button" className="btn btn--soft" onClick={reloadQueue}>
              <Icon name="refresh-cw" size={15} />
              载入最新错题
            </button>
          </div>

          {remaining === 0 ? (
            <div className="review-complete">
              <span className="review-complete-icon"><Icon name="trophy" size={30} /></span>
              <div>
                <strong>漂亮，这一轮错题全部收服！</strong>
                <span>
                  答对一道错题，就多一分对 Java 的把握。可以去错题本看看已经掌握的内容，也可以回到关卡地图继续探索。
                </span>
              </div>
              <div className="review-complete-actions">
                <Link to="/mistakes" className="btn btn--soft">查看错题本</Link>
                <Link to="/map" className="btn btn--primary">打开关卡地图 <Icon name="arrow-right" size={15} /></Link>
              </div>
            </div>
          ) : (
            <div className="review-note">
              <Icon name="lightbulb" size={16} />
              <span>
                先自己回想一遍，再提交。实在想不起来也没关系：提示、思路、答案会逐层展开；答错不扣经验，也不扣星。
              </span>
            </div>
          )}

          <div className="review-stack">
            {queue.map((mistake, index) => {
              const ref = getExercise(mistake.exerciseId);
              if (!ref) return null;
              const summary = getLevelSummary(mistake.levelId);
              const isResolved = Boolean(state.mistakes[mistake.exerciseId]?.resolvedAt);
              return (
                <section className={`review-item ${isResolved ? 'is-resolved' : ''}`} key={`${mistake.exerciseId}-${round}`}>
                  <div className="review-item-head">
                    <div className="review-item-meta">
                      <span className="review-item-number">错题 {String(index + 1).padStart(2, '0')}</span>
                      <span className="type-chip">
                        <Icon name={TYPE_ICONS[ref.exercise.type]} size={13} />
                        {TYPE_LABELS[ref.exercise.type]}
                      </span>
                      <span className="review-item-source">
                        第 {mistake.levelId} 关 · {summary?.title ?? '初识 Java'}
                      </span>
                    </div>
                    <div className="review-item-state">
                      <span>累计答错 {mistake.count} 次</span>
                      <span>上次：{formatShortDate(mistake.lastWrongAt)}</span>
                      {isResolved && (
                        <span className="review-resolved-chip">
                          <Icon name="check" size={12} /> 已掌握
                        </span>
                      )}
                    </div>
                  </div>
                  <ExerciseCard
                    key={`${mistake.exerciseId}-${round}`}
                    exercise={ref.exercise}
                    mode="review"
                    indexLabel="复习重做"
                    allowRetryAfterReveal
                    onWrong={(answerSummary) =>
                      recordWrongAttempt({
                        exerciseId: ref.exercise.id,
                        levelId: mistake.levelId,
                        sectionId: ref.sectionId,
                        title: ref.exercise.title,
                        answer: answerSummary,
                        affectsLevel: false,
                      })
                    }
                    onComplete={(solved) => {
                      if (solved) resolveMistake(ref.exercise.id);
                    }}
                  />
                </section>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
