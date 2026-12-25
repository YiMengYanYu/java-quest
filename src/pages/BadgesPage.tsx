import { Link } from 'react-router-dom';
import { Icon } from '../components/Icon';
import { getActiveMistakes, useProgress } from '../lib/progress';
import { formatDate } from '../lib/format';
import { course } from '../lib/content';

export function BadgesPage() {
  const { state } = useProgress();
  const unlockedCount = course.badges.filter((badge) => Boolean(state.badges[badge.id])).length;
  const activeMistakes = getActiveMistakes(state).length;
  const orderedBadges = [...course.badges].sort((a, b) => {
    const left = state.badges[a.id] ? 0 : 1;
    const right = state.badges[b.id] ? 0 : 1;
    return left - right;
  });

  return (
    <div className="page badges-page">
      <section className="page-hero badges-hero">
        <div>
          <span className="eyebrow">ACHIEVEMENTS</span>
          <h1>徽章墙</h1>
          <p>
            每一枚徽章，都是一次“我真的看懂了”的见证。
            <br className="desktop-break" />
            20 关完整内容里，6 枚徽章都可以亲手点亮。
          </p>
        </div>
        <div className="badge-hero-card">
          <div className="badge-hero-medal">
            <Icon name="award" size={32} />
          </div>
          <div>
            <span className="eyebrow">COLLECTION</span>
            <strong>{unlockedCount}<em>/ {course.badges.length}</em></strong>
            <span>已点亮徽章</span>
          </div>
          <div className="badge-hero-rule" />
          <div>
            <strong>{state.xp}<em> XP</em></strong>
            <span>累计经验</span>
          </div>
        </div>
      </section>

      <div className="badges-grid">
        {orderedBadges.map((badge, index) => {
          const unlockedAt = state.badges[badge.id];
          const unlocked = Boolean(unlockedAt);
          return (
            <article
              className={`badge-card tone-${badge.tone} ${unlocked ? 'is-unlocked' : 'is-locked'}`}
              key={badge.id}
              style={{ ['--delay' as string]: `${index * 70}ms` }}
            >
              <div className="badge-card-art">
                <span className="badge-ribbon badge-ribbon--left" />
                <span className="badge-ribbon badge-ribbon--right" />
                <span className="badge-medal">
                  <Icon name={badge.icon} size={34} />
                </span>
                {unlocked && <span className="badge-check"><Icon name="check" size={13} strokeWidth={3} /></span>}
                {!unlocked && <span className="badge-lock"><Icon name="lock" size={13} /></span>}
              </div>
              <div className="badge-card-copy">
                <span className="badge-card-eyebrow">
                  {unlocked ? 'UNLOCKED' : 'LOCKED · 待点亮'}
                </span>
                <h2>{badge.name}</h2>
                <p>{badge.description}</p>
                <div className="badge-card-rule" />
                {unlocked ? (
                  <span className="badge-unlocked-date">
                    <Icon name="check-circle" size={14} />
                    {formatDate(unlockedAt)} 点亮
                  </span>
                ) : (
                  <span className="badge-hint">
                    <Icon name="lightbulb" size={14} />
                    {badge.hint}
                  </span>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <section className="badge-next-step">
        <span className="badge-next-icon"><Icon name="compass" size={24} /></span>
        <div>
          <strong>{unlockedCount === course.badges.length ? '徽章墙已经点亮满格。' : '还没点亮全部徽章？'}</strong>
          <span>
            {activeMistakes > 0
              ? `复习关里还有 ${activeMistakes} 道错题，收服它就能点亮“错题清道夫”。`
              : unlockedCount === course.badges.length
                ? '可以回看错题本，或者打开关卡地图，等待下一关的冒险。'
                : '去关卡地图继续闯关，或挑战“跳关测试”。每一枚徽章都标记了点亮条件。'}
          </span>
        </div>
        <div className="badge-next-actions">
          <Link to={activeMistakes > 0 ? '/review' : '/map'} className="btn btn--primary">
            {activeMistakes > 0 ? '去复习关' : '去关卡地图'}
            <Icon name="arrow-right" size={15} />
          </Link>
          <Link to="/map" className="btn btn--soft">关卡地图</Link>
        </div>
      </section>
    </div>
  );
}
