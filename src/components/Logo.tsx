import { Link } from 'react-router-dom';

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="brand" aria-label="Java 闯关首页">
      <span className="brand-mark" aria-hidden="true">
        <span className="brand-brace">{'{'}</span>
        <span className="brand-bolt">ϟ</span>
        <span className="brand-brace">{'}'}</span>
      </span>
      {!compact && (
        <span className="brand-copy">
          <span className="brand-name">Java 闯关</span>
          <span className="brand-sub">JAVA QUEST</span>
        </span>
      )}
    </Link>
  );
}
