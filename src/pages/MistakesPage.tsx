import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { TYPE_ICONS, TYPE_LABELS, getExercise, getLevelSummary } from '../lib/content';
import { useProgress, type MistakeRecord } from '../lib/progress';
import { formatShortDate } from '../lib/format';

type Filter = 'all' | 'active' | 'resolved';

function filterLabel(filter: Filter, active: number, resolved: number) {
  if (filter === 'active') return `待解决 ${active}`;
  if (filter === 'resolved') return `已掌握 ${resolved}`;
  return `全部 ${active + resolved}`;
}

export function MistakesPage() {
  const { state } = useProgress();
  const [filter, setFilter] = useState<Filter>('all');
  const allMistakes = useMemo(
    () => Object.values(state.mistakes).sort((a, b) => b.lastWrongAt.localeCompare(a.lastWrongAt)),
    [state.mistakes],
  );
  const activeCount = allMistakes.filter((mistake) => !mistake.resolvedAt).length;
  const resolvedCount = allMistakes.length - activeCount;
  const shown = allMistakes.filter((mistake) =>
    filter === 'all' ? true : filter === 'active' ? !mistake.resolvedAt : Boolean(mistake.resolvedAt),
  );

  return (
    <div className="page mistakes-page">
      <section className="page-hero mistakes-hero">
        <div>
          <span className="eyebrow">MISTAKE NOTEBOOK</span>
          <h1>错题本</h1>
          <p>
            错题不是失败，是地图上的路标。
            <br className="desktop-break" />
            每一道错题都记着当时的选项和出错次数；复习关里答对它，就能把它从“待解决”移到“已掌握”。
          </p>
        </div>
        <div className="mistake-summary">
          <div>
            <span className="mistake-summary-icon"><Icon name="book-marked" size={22} /></span>
            <strong>{activeCount}</strong>
            <span>待解决</span>
          </div>
          <div>
            <span className="mistake-summary-icon"><Icon name="check-circle" size={22} /></span>
            <strong>{resolvedCount}</strong>
            <span>已掌握</span>
          </div>
          <div>
            <span className="mistake-summary-icon"><Icon name="refresh" size={22} /></span>
            <strong>{state.stats.reviewsResolved}</strong>
            <span>复习收服</span>
          </div>
        </div>
      </section>

      <div className="mistake-toolbar">
        <div className="filter-tabs" role="tablist" aria-label="错题筛选">
          {(['all', 'active', 'resolved'] as Filter[]).map((value) => (
            <button
              type="button"
              role="tab"
              aria-selected={filter === value}
              key={value}
              className={`filter-tab ${filter === value ? 'is-active' : ''}`}
              onClick={() => setFilter(value)}
            >
              {filterLabel(value, activeCount, resolvedCount)}
            </button>
          ))}
        </div>
        <div className="mistake-toolbar-actions">
          {activeCount > 0 ? (
            <Link to="/review" className="btn btn--primary">
              <Icon name="refresh" size={16} />
              进入复习关
            </Link>
          ) : (
            <Link to="/map" className="btn btn--soft">
              <Icon name="terminal" size={16} />
              去关卡地图
            </Link>
          )}
        </div>
      </div>

      {shown.length === 0 ? (
        <section className="empty-card empty-card--compact">
          <span className="empty-card-icon empty-card-icon--violet"><Icon name="sparkles" size={32} /></span>
          <h2>{filter === 'active' ? '待解决队列已经清零。' : filter === 'resolved' ? '还没有收服过错题。' : '错题本还是空的。'}</h2>
          <p>
            {filter === 'all'
              ? '去关卡地图挑一关做几道题吧。答错的题会自动出现在这里，还会记录你当时的答案，方便日后回看。'
              : filter === 'active'
                ? '下一次答错时我们会再帮你记下来；现在可以去已掌握里看看你的复习成果。'
                : '去复习关把待解决的错题答对，它们就会来到这里，成为你真正掌握了的证明。'}
          </p>
          <div className="empty-card-actions">
            <Link to="/map" className="btn btn--primary">去关卡地图 <Icon name="arrow-right" size={16} /></Link>
            {filter === 'active' && resolvedCount > 0 && (
              <button type="button" className="btn btn--soft" onClick={() => setFilter('resolved')}>看看已掌握</button>
            )}
          </div>
        </section>
      ) : (
        <div className="mistake-list">
          {shown.map((mistake) => (
            <MistakeRow mistake={mistake} key={mistake.exerciseId} />
          ))}
        </div>
      )}

      <div className="mistake-footnote">
        <Icon name="info" size={15} />
        <span>错题会随学习档案一起导出和导入；已掌握的错题会保留记录，方便你回看自己曾经踩过的坑。</span>
      </div>
    </div>
  );
}

function MistakeRow({ mistake }: { mistake: MistakeRecord }) {
  const ref = getExercise(mistake.exerciseId);
  const summary = getLevelSummary(mistake.levelId);
  const resolved = Boolean(mistake.resolvedAt);
  if (!ref) return null;
  return (
    <article className={`mistake-row ${resolved ? 'is-resolved' : ''}`}>
      <div className="mistake-row-main">
        <div className="mistake-row-top">
          <span className={`mistake-status ${resolved ? 'is-resolved' : 'is-active'}`}>
            <Icon name={resolved ? 'check-circle' : 'circle-dot'} size={14} />
            {resolved ? '已掌握' : '待解决'}
          </span>
          <span className="type-chip">
            <Icon name={TYPE_ICONS[ref.exercise.type]} size={13} />
            {TYPE_LABELS[ref.exercise.type]}
          </span>
          <span className="mistake-source">第 {mistake.levelId} 关 · {summary?.title ?? '初识 Java'}</span>
        </div>
        <h2>{mistake.title}</h2>
        <p className="mistake-prompt"><InlineText text={ref.exercise.prompt} /></p>
        <div className="mistake-answer">
          <span>上次的答案</span>
          <code>{mistake.lastAnswer || '未记录'}</code>
        </div>
        <div className="mistake-meta">
          <span><Icon name="rotate-ccw" size={13} /> 累计答错 {mistake.count} 次</span>
          <span><Icon name="clock" size={13} /> 最近出错 {formatShortDate(mistake.lastWrongAt)}</span>
          {resolved && mistake.resolvedAt && (
            <span><Icon name="check" size={13} /> 掌握于 {formatShortDate(mistake.resolvedAt)}</span>
          )}
        </div>
      </div>
      <div className="mistake-row-action">
        {!resolved ? (
          <Link to="/review" className="btn btn--primary">
            去复习
            <Icon name="arrow-right" size={15} />
          </Link>
        ) : (
          <Link to="/map" className="btn btn--soft">
            打开关卡地图
            <Icon name="arrow-up-right" size={15} />
          </Link>
        )}
      </div>
    </article>
  );
}

import { InlineText } from '../components/InlineText';
