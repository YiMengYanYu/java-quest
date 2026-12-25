import { Link, useNavigate } from 'react-router-dom';
import { CodeBlock } from '../components/CodeBlock';
import { Icon } from '../components/Icon';
import { PlacementQuiz, usePlacementQuiz } from '../components/PlacementQuiz';
import {
  STAGES,
  course,
  getReadyLevel,
} from '../lib/content';
import { areAllLevelsComplete, getContinueLevelId } from '../lib/levelFlow';
import { useProgress } from '../lib/progress';

const heroCode = [
  'public class HelloWorld {',
  '    public static void main(String[] args) {',
  '        System.out.println("Hello, Java!");',
  '    }',
  '}',
];

const featureCards = [
  {
    icon: 'target',
    tone: 'violet',
    kicker: 'READ FIRST',
    title: '先预判，再运行',
    text: '预测输出、找 Bug、补代码、排顺序、讲原因。代码不是“看一眼就会”，而是先动脑、再验证。',
  },
  {
    icon: 'bot',
    tone: 'amber',
    kicker: 'REVIEW AI',
    title: '把 AI 当队友，不当答案',
    text: '每关都有一段“看起来没问题”的 AI 交付。你的任务不是照抄，而是找出它哪里会让项目翻车。',
  },
  {
    icon: 'lightbulb',
    tone: 'mint',
    kicker: 'SAFE TO TRY',
    title: '答错也有台阶',
    text: '每道题都把反馈拆成提示、思路、答案与解析。答错不扣经验，也不扣星；错题会变成下一站的路标。',
  },
];

const loopSteps = [
  { icon: 'lightbulb', title: '第一层 · 提示', text: '只给一个方向，把注意力放到关键处。', tone: 'amber' },
  { icon: 'brain', title: '第二层 · 思路', text: '拆开推理过程，告诉你为什么这样想。', tone: 'blue' },
  { icon: 'book-marked', title: '第三层 · 答案与解析', text: '最后才展开答案，把“看懂”变成“会做”。', tone: 'mint' },
];

export function HomePage() {
  const navigate = useNavigate();
  const { state } = useProgress();
  const level = getReadyLevel(1);
  const placement = usePlacementQuiz();
  if (!level) return null;

  const lp = state.levels['1'];
  const allDone = areAllLevelsComplete(state);
  const continueId = getContinueLevelId(state);
  const nextLevelId = allDone ? 1 : continueId;
  const started = Boolean(lp?.started);
  const completed = Boolean(lp?.completed);
  const ctaLabel = completed
    ? allDone
      ? '重温第 1 关'
      : `继续第 ${nextLevelId} 关`
    : started
      ? '继续第 1 关'
      : '开始第 1 关';
  const activeMistakes = Object.values(state.mistakes).filter((mistake) => !mistake.resolvedAt).length;

  return (
    <>
      <div className="page home-page">
        <section className="home-hero">
          <div className="hero-copy">
            <div className="hero-eyebrow">
              <span className="pulse-dot" />
              20 关完整上线 · Java 8 验证
            </div>
            <h1 className="hero-title">
              让 AI 写代码，
              <br />
              让你<span className="ink-highlight">看懂</span>代码。
            </h1>
            <p className="hero-sub">
              AI 可以很快给你一段代码，但只有读懂它，才知道它为什么这样写、哪里会翻车。
              从第一行 <code>HelloWorld</code> 出发，把“看起来对”变成“真的对”。
            </p>
            <div className="hero-actions">
              <button type="button" className="btn btn--primary btn--lg" onClick={() => navigate(`/level/${nextLevelId}`)}>
                {ctaLabel}
                <Icon name="arrow-right" size={18} />
              </button>
              <Link to="/map" className="btn btn--soft btn--lg">
                <Icon name="map" size={18} />
                打开关卡地图
              </Link>
            </div>
            <div className="hero-secondary">
              {!completed ? (
                <button type="button" className="text-link" onClick={placement.open}>
                  我学过 Java？直接挑战跳关测试
                  <Icon name="arrow-up-right" size={15} />
                </button>
              ) : (
                <Link to="/badges" className="text-link">
                  {lp?.completedByPlacement ? '已通过跳关测试 · 查看点亮徽章' : '已通关 · 查看解锁徽章'}
                  <Icon name="arrow-up-right" size={15} />
                </Link>
              )}
              {activeMistakes > 0 && (
                <Link to="/review" className="text-link text-link--muted">
                  有 {activeMistakes} 道错题等你收服
                  <Icon name="refresh" size={14} />
                </Link>
              )}
            </div>
            <div className="hero-facts">
              <div>
                <strong>{course.levels.length}</strong>
                <span>完整关卡</span>
              </div>
              <div>
                <strong>7</strong>
                <span>种互动题型</span>
              </div>
              <div>
                <strong>{course.badges.length}</strong>
                <span>枚可点亮徽章</span>
              </div>
              <div>
                <strong>100%</strong>
                <span>本地进度</span>
              </div>
            </div>
          </div>

          <div className="hero-stage" aria-label="第 1 关代码与运行结果预览">
            <div className="hero-glow hero-glow--one" />
            <div className="hero-glow hero-glow--two" />
            <div className="hero-grid-lines" aria-hidden="true" />

            <div className="hero-code-wrap">
              <CodeBlock
                code={heroCode}
                filename="HelloWorld.java"
                compact
                showLineNumbers={false}
                showCopy={false}
                className="hero-code-block"
              />
              <div className="hero-terminal-card">
                <div className="hero-terminal-head">
                  <span>
                    <i />
                    <i />
                    <i />
                  </span>
                  <em>TERMINAL · JDK 8</em>
                </div>
                <div className="hero-terminal-line">
                  <b>$</b> javac -encoding UTF-8 HelloWorld.java
                </div>
                <div className="hero-terminal-line">
                  <b>$</b> java HelloWorld
                </div>
                <div className="hero-terminal-out">欢迎来到 Java 闯关！</div>
              </div>
            </div>

            <div className="float-card float-card--xp">
              <span className="float-icon float-icon--amber">
                <Icon name="zap" size={18} />
              </span>
              <div>
                <strong>+15 XP</strong>
                <span>首答正确，不扣分</span>
              </div>
            </div>
            <div className="float-card float-card--ai">
              <span className="float-icon float-icon--violet">
                <Icon name="bot" size={18} />
              </span>
              <div>
                <strong>AI 交付已审查</strong>
                <span>抓住 2 个隐蔽问题</span>
              </div>
              <span className="float-card-badge">
                <Icon name="check" size={12} strokeWidth={3} />
              </span>
            </div>
            <div className="hero-sticker" aria-hidden="true">
              <span>JAVA</span>
              <strong>8</strong>
              <em>READ · RUN · REVIEW</em>
            </div>
          </div>
        </section>

        <section className="home-section home-section--features">
          <div className="section-heading">
            <span className="eyebrow">WHY THIS WAY</span>
            <h2>不是把答案背下来，<br />是把代码看明白。</h2>
            <p>每一关都为“真正理解”设计：先想、再改、最后才看答案。AI 越强，会读代码的人越值钱。</p>
          </div>
          <div className="feature-grid">
            {featureCards.map((feature, index) => (
              <article className={`feature-card feature-card--${feature.tone}`} key={feature.title} style={{ ['--delay' as string]: `${index * 90}ms` }}>
                <div className="feature-top">
                  <span className="feature-icon">
                    <Icon name={feature.icon} size={24} />
                  </span>
                  <span className="feature-kicker">{feature.kicker}</span>
                </div>
                <h3>{feature.title}</h3>
                <p>{feature.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="home-section home-section--mission">
          <div className="mission-grid">
            <div className="mission-copy">
              <span className="eyebrow">LEVEL 01 · SAMPLE</span>
              <h2>第一关：初识 Java</h2>
              <p className="mission-lead">
                从“AI 说肯定能跑”的一段代码开始，亲手拆开 Java 程序的一生。
                读完这一关，你会知道 <code>.java</code>、<code>.class</code>、JVM 和那句看似简单的 <code>println</code> 各自在忙什么。
              </p>
              <div className="mission-chips">
                <span><Icon name="clock" size={15} /> 约 {level.minutes} 分钟</span>
                <span><Icon name="target" size={15} /> {level.difficulty}</span>
                <span><Icon name="zap" size={15} /> 最高 {level.xp} XP</span>
                <span><Icon name="terminal" size={15} /> Java 8 验证</span>
              </div>
              <div className="mission-contact">
                <div>
                  <span>本关通关条件</span>
                  <strong>情境 + 知识 + 小练习 + AI 审查 + Boss 关</strong>
                </div>
                <div>
                  <span>星级怎么来</span>
                  <strong>答错不扣星；少看答案，三星更亮</strong>
                </div>
              </div>
              <button type="button" className="btn btn--primary" onClick={() => navigate('/level/1')}>
                进入第 1 关
                <Icon name="arrow-right" size={17} />
              </button>
            </div>

            <div className="mission-board">
              <div className="mission-board-head">
                <div>
                  <span>本关路线</span>
                  <strong>5 个阶段 · 一步步亮灯</strong>
                </div>
                <span className="mission-board-badge">
                  <Icon name="sparkles" size={14} /> 第 1 关
                </span>
              </div>
              <ol className="mission-stages">
                {STAGES.map((stage, index) => {
                  const done = Boolean(lp?.sections[stage.id]);
                  return (
                    <li key={stage.id} className={done ? 'is-done' : ''}>
                      <span className="mission-stage-number">{String(index + 1).padStart(2, '0')}</span>
                      <span className="mission-stage-icon">
                        <Icon name={stage.icon} size={19} />
                      </span>
                      <div>
                        <strong>{stage.label}</strong>
                        <span>{stage.blurb}</span>
                      </div>
                      <span className="mission-stage-state">
                        {done ? <Icon name="check-circle" size={18} /> : <Icon name="chevron-right" size={17} />}
                      </span>
                    </li>
                  );
                })}
              </ol>
              <div className="mission-board-foot">
                <span><Icon name="shield-check" size={15} /> 进度自动保存在本机</span>
                <Link to="/map">
                  查看全部 20 关规划
                  <Icon name="arrow-up-right" size={14} />
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="home-section home-section--loop">
          <div className="section-heading section-heading--center">
            <span className="eyebrow">HOW FEEDBACK WORKS</span>
            <h2>答错不催你，<br />只给你下一级台阶。</h2>
            <p>每道题都按同一套节奏反馈。先动脑，再求助；每一步都算数。</p>
          </div>
          <div className="loop-grid">
            {loopSteps.map((step, index) => (
              <div className={`loop-card loop-card--${step.tone}`} key={step.title}>
                <span className="loop-number">0{index + 1}</span>
                <span className="loop-icon"><Icon name={step.icon} size={23} /></span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </div>
            ))}
          </div>
          <div className="loop-note">
            <Icon name="shield-check" size={17} />
            <span>
              <strong>答错不惩罚。</strong> 经验只增不减，答错也不会扣星。独立完成拿满经验；看过答案仍可继续，按 40% 记经验，并根据看答案次数结算 1—3 星。
            </span>
          </div>
        </section>

        <section className="home-cta">
          <div className="home-cta-copy">
            <span className="eyebrow eyebrow--light">YOUR TURN</span>
            <h2>第一关已经亮灯。<br />后面的世界，等你来写。</h2>
            <p>20 关完整内容、7 种题型、6 枚徽章和错题复习系统都已就绪。选一关，写下第一行代码。</p>
            <div className="home-cta-actions">
              <button type="button" className="btn btn--light btn--lg" onClick={() => navigate(`/level/${nextLevelId}`)}>
                {ctaLabel}
                <Icon name="arrow-right" size={18} />
              </button>
              <Link to="/map" className="btn btn--on-dark btn--lg">
                <Icon name="map" size={18} />
                看看全部关卡
              </Link>
            </div>
          </div>
          <div className="home-cta-art" aria-hidden="true">
            <div className="cta-orbit cta-orbit--one" />
            <div className="cta-orbit cta-orbit--two" />
            <div className="cta-badge">
              <Icon name="terminal" size={42} />
              <span>LEVEL</span>
              <strong>01</strong>
            </div>
            <span className="cta-spark cta-spark--one">✦</span>
            <span className="cta-spark cta-spark--two">✦</span>
            <span className="cta-spark cta-spark--three">✦</span>
          </div>
        </section>
      </div>

      <PlacementQuiz opened={placement.opened} onClose={placement.close} />
    </>
  );
}
