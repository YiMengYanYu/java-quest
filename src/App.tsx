import { useEffect } from 'react';
import { HashRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AppFooter } from './components/AppFooter';
import { AppHeader } from './components/AppHeader';
import { BadgesPage } from './pages/BadgesPage';
import { HomePage } from './pages/HomePage';
import { LevelPage } from './pages/LevelPage';
import { MapPage } from './pages/MapPage';
import { MistakesPage } from './pages/MistakesPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ReviewPage } from './pages/ReviewPage';

const pageTitles: Array<[RegExp, string]> = [
  [/^\/$/, 'Java 闯关 · 让 AI 写代码，让你看懂代码'],
  [/^\/map/, '关卡地图 · Java 闯关'],
  [/^\/level\/1/, '第 1 关 初识 Java · Java 闯关'],
  [/^\/review/, '复习关 · Java 闯关'],
  [/^\/mistakes/, '错题本 · Java 闯关'],
  [/^\/badges/, '徽章墙 · Java 闯关'],
];

function RouteEffects() {
  const location = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    const title = pageTitles.find(([pattern]) => pattern.test(location.pathname))?.[1];
    if (title) document.title = title;
  }, [location.pathname]);
  return null;
}

function AppFrame() {
  return (
    <div className="app-shell">
      <button
        type="button"
        className="skip-link"
        onClick={() => document.getElementById('main-content')?.focus()}
      >
        跳到主要内容
      </button>
      <AppHeader />
      <main id="main-content" className="app-main" tabIndex={-1}>
        <RouteEffects />
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/map" element={<MapPage />} />
          <Route path="/level/:levelId" element={<LevelPage />} />
          <Route path="/review" element={<ReviewPage />} />
          <Route path="/mistakes" element={<MistakesPage />} />
          <Route path="/badges" element={<BadgesPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <AppFooter />
    </div>
  );
}

export default function App() {
  return (
    <HashRouter>
      <AppFrame />
    </HashRouter>
  );
}
