import { Link } from 'react-router-dom';
import { Logo } from './Logo';
import { Icon } from './Icon';

export function AppFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <Logo />
          <p>非商业学习项目。让 AI 写代码，也让你看懂代码。</p>
        </div>
        <div className="footer-links">
          <Link to="/map">关卡地图</Link>
          <Link to="/review">复习关</Link>
          <Link to="/mistakes">错题本</Link>
          <Link to="/badges">徽章</Link>
        </div>
        <div className="footer-meta">
          <span><Icon name="shield-check" size={14} /> 无需注册 · 进度留在本机</span>
          <span><Icon name="terminal" size={14} /> Java 8 验证基线</span>
        </div>
      </div>
    </footer>
  );
}
