import { useEffect, useState } from 'react';
import { Tooltip, useComputedColorScheme, useMantineColorScheme } from '@mantine/core';
import { Link, useLocation } from 'react-router-dom';
import { getActiveMistakes, useProgress } from '../lib/progress';
import { DataDrawer } from './DataDrawer';
import { Icon } from './Icon';
import { Logo } from './Logo';

interface NavItem {
  to: string;
  label: string;
  shortLabel: string;
  icon: string;
}

const navItems: NavItem[] = [
  { to: '/', label: '首页', shortLabel: '首页', icon: 'house' },
  { to: '/map', label: '关卡地图', shortLabel: '地图', icon: 'map' },
  { to: '/review', label: '复习关', shortLabel: '复习', icon: 'refresh' },
  { to: '/mistakes', label: '错题本', shortLabel: '错题', icon: 'book-marked' },
  { to: '/badges', label: '徽章', shortLabel: '徽章', icon: 'award' },
];

function isNavActive(pathname: string, to: string): boolean {
  if (to === '/') return pathname === '/';
  if (to === '/map') return pathname === '/map' || pathname.startsWith('/level/');
  return pathname === to || pathname.startsWith(`${to}/`);
}

export function AppHeader() {
  const location = useLocation();
  const { state } = useProgress();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const activeMistakes = getActiveMistakes(state).length;
  const { colorScheme, setColorScheme } = useMantineColorScheme();
  const computed = useComputedColorScheme('light', { getInitialValueInEffect: false });
  const isDark = (colorScheme === 'auto' ? computed : colorScheme) === 'dark';

  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', isDark ? '#090c14' : '#f4f1e8');
  }, [isDark]);

  const toggleTheme = () => setColorScheme(isDark ? 'light' : 'dark');

  return (
    <>
      <header className="site-header">
        <div className="header-inner">
          <Logo />

          <nav className="main-nav" aria-label="主导航">
            {navItems.map((item) => {
              const active = isNavActive(location.pathname, item.to);
              return (
                <Link
                  to={item.to}
                  key={item.to}
                  className={`nav-link ${active ? 'is-active' : ''}`}
                  aria-current={active ? 'page' : undefined}
                >
                  {item.label}
                  {item.to === '/mistakes' && activeMistakes > 0 && (
                    <span className="nav-count">{activeMistakes}</span>
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="header-actions">
            <Tooltip label="经验值只增不减 · 打开学习档案" withArrow openDelay={250}>
              <button type="button" className="xp-pill" onClick={() => setDrawerOpen(true)} aria-label={`经验值 ${state.xp}，打开学习档案`}>
                <Icon name="zap" size={15} />
                <span>{state.xp}</span>
                <em>XP</em>
              </button>
            </Tooltip>
            <Tooltip label={isDark ? '切换到浅色模式' : '切换到深色模式'} withArrow openDelay={250}>
              <button
                type="button"
                className="icon-btn"
                onClick={toggleTheme}
                aria-label={isDark ? '切换到浅色模式' : '切换到深色模式'}
              >
                <Icon name={isDark ? 'sun' : 'moon'} size={18} />
              </button>
            </Tooltip>
            <Tooltip label="学习档案 · 导出 / 导入" withArrow openDelay={250}>
              <button
                type="button"
                className="icon-btn header-settings"
                onClick={() => setDrawerOpen(true)}
                aria-label="打开学习档案"
              >
                <Icon name="settings" size={18} />
              </button>
            </Tooltip>
          </div>
        </div>
      </header>

      <DataDrawer opened={drawerOpen} onClose={() => setDrawerOpen(false)} />

      <nav className="mobile-nav" aria-label="移动端主导航">
        <div className="mobile-nav-inner">
          {navItems.map((item) => {
            const active = isNavActive(location.pathname, item.to);
            return (
              <Link
                to={item.to}
                key={item.to}
                className={`mobile-nav-link ${active ? 'is-active' : ''}`}
                aria-current={active ? 'page' : undefined}
              >
                <span className="mobile-nav-icon">
                  <Icon name={item.icon} size={20} />
                  {item.to === '/mistakes' && activeMistakes > 0 && <i className="mobile-nav-dot" />}
                </span>
                <span>{item.shortLabel}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
