import { Link } from 'react-router-dom';
import { Icon } from '../components/Icon';

export function NotFoundPage() {
  return (
    <div className="page">
      <div className="empty-page-card">
        <span className="empty-page-icon"><Icon name="compass" size={36} /></span>
        <span className="eyebrow">LOST ON THE MAP</span>
        <h1>这块地图还没有画出来</h1>
        <p>地址似乎走偏了。回到首页，或者打开关卡地图，继续你的 Java 闯关。</p>
        <div className="empty-page-actions">
          <Link to="/" className="btn btn--primary">回到首页 <Icon name="arrow-right" size={16} /></Link>
          <Link to="/map" className="btn btn--soft">打开关卡地图</Link>
        </div>
      </div>
    </div>
  );
}
