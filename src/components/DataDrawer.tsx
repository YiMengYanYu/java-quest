import { useRef, useState } from 'react';
import { Drawer, Modal } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useNavigate } from 'react-router-dom';
import { getActiveMistakes, sanitizeProgress, useProgress, type ProgressState } from '../lib/progress';
import { Icon } from './Icon';

function readSummary(state: ProgressState) {
  const completedIds = Object.values(state.levels).filter((level) => level.completed);
  return {
    xp: state.xp,
    completed: completedIds.length,
    badges: Object.keys(state.badges).length,
    mistakes: getActiveMistakes(state).length,
  };
}

export function DataDrawer({ opened, onClose }: { opened: boolean; onClose: () => void }) {
  const { state, importProgress, resetProgress, exportProgress } = useProgress();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [pendingImport, setPendingImport] = useState<ProgressState | null>(null);
  const [resetOpen, setResetOpen] = useState(false);

  const summary = readSummary(state);
  const pendingSummary = pendingImport ? readSummary(pendingImport) : null;

  function handleExport() {
    const payload = exportProgress();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `java-quest-progress-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    notifications.show({
      title: '学习档案已导出',
      message: '把 JSON 文件收好；换设备时导入它就能接着学。',
      color: 'teal',
    });
  }

  async function handleImportFile(file: File | undefined) {
    setImportError(null);
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setImportError('这个文件超过 2 MB，不像是一份学习档案。请选择本网站导出的 JSON 文件。');
      return;
    }
    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      const candidate =
        typeof parsed === 'object' && parsed !== null && 'progress' in parsed
          ? (parsed as { progress: unknown }).progress
          : parsed;
      const clean = sanitizeProgress(candidate);
      if (!clean) {
        setImportError('这份 JSON 的结构不符合学习档案格式。请选择由“导出学习档案”生成的 JSON 文件。');
        return;
      }
      setPendingImport(clean);
    } catch {
      setImportError('文件读不出来，或者不是有效的 JSON。请重新选择文件。');
    }
  }

  function confirmImport() {
    if (!pendingImport) return;
    const ok = importProgress(pendingImport);
    if (ok) {
      notifications.show({
        title: '学习档案已导入',
        message: '进度、错题本和徽章已经恢复。',
        color: 'teal',
      });
      setPendingImport(null);
      onClose();
    } else {
      setImportError('档案格式校验没有通过，请换一个文件再试。');
      setPendingImport(null);
    }
  }

  function confirmReset() {
    resetProgress();
    setResetOpen(false);
    onClose();
    navigate('/');
    notifications.show({
      title: '学习档案已重置',
      message: '一切归零，第 1 关等你重新出发。',
      color: 'teal',
    });
  }

  return (
    <>
      <Drawer
        opened={opened}
        onClose={onClose}
        position="right"
        size="md"
        padding="xl"
        title={null}
        withCloseButton={false}
        classNames={{ content: 'data-drawer', body: 'data-drawer-body', header: 'data-drawer-header', overlay: 'data-drawer-overlay' }}
      >
        <div className="data-drawer-inner">
          <div className="drawer-head">
            <div>
              <span className="eyebrow">LEARNING ARCHIVE</span>
              <h2>学习档案</h2>
            </div>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="关闭学习档案">
              <Icon name="x" size={19} />
            </button>
          </div>

          <div className="drawer-profile">
            <span className="drawer-avatar">
              <Icon name="sparkles" size={24} />
            </span>
            <div>
              <strong>果香小铺 · 第 1 期学员</strong>
              <span>进度只保存在当前浏览器，不需要注册。</span>
            </div>
          </div>

          <div className="drawer-stats">
            <div>
              <strong>{summary.xp}</strong>
              <span>经验值</span>
            </div>
            <div>
              <strong>{summary.completed}</strong>
              <span>已通关</span>
            </div>
            <div>
              <strong>{summary.badges}</strong>
              <span>徽章</span>
            </div>
            <div>
              <strong>{summary.mistakes}</strong>
              <span>错题</span>
            </div>
          </div>

          <div className="drawer-section">
            <h3>带走你的进度</h3>
            <p>导出后会把经验值、关卡进度、错题本与徽章写进一个 JSON 文件。以后导入它，就能接着学。</p>
            <div className="drawer-action-row">
              <button type="button" className="btn btn--primary btn--block" onClick={handleExport}>
                <Icon name="download" size={17} />
                导出学习档案
              </button>
              <button type="button" className="btn btn--soft btn--block" onClick={() => fileInputRef.current?.click()}>
                <Icon name="upload" size={17} />
                导入学习档案
              </button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="sr-only"
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                void handleImportFile(file);
                event.currentTarget.value = '';
              }}
            />
            {importError && (
              <div className="form-error" role="alert">
                <Icon name="circle-help" size={15} />
                {importError}
              </div>
            )}
          </div>

          <div className="drawer-section">
            <h3>从零开始</h3>
            <p>清空本机的经验、错题与徽章。适合和同学共用浏览器时重新体验；已导出的 JSON 不受影响。</p>
            <button type="button" className="btn btn--danger-ghost btn--block" onClick={() => setResetOpen(true)}>
              <Icon name="trash" size={16} />
              重置全部进度
            </button>
          </div>

          <div className="drawer-footnote">
            <Icon name="shield-check" size={16} />
            <span>本站没有账号和后端服务；清除浏览器站点数据也会清掉本机进度。</span>
          </div>
        </div>
      </Drawer>

      <Modal
        opened={Boolean(pendingImport)}
        onClose={() => setPendingImport(null)}
        centered
        title="用这份档案覆盖当前进度？"
        classNames={{ title: 'modal-title', body: 'modal-body' }}
      >
        {pendingSummary && (
          <div className="confirm-copy">
            <p>导入会替换当前浏览器里的学习档案。请确认这份文件是你想要恢复的进度。</p>
            <div className="confirm-stats">
              <span><Icon name="zap" size={14} /> {pendingSummary.xp} XP</span>
              <span><Icon name="flag" size={14} /> {pendingSummary.completed} 关已通关</span>
              <span><Icon name="award" size={14} /> {pendingSummary.badges} 枚徽章</span>
            </div>
            <div className="confirm-actions">
              <button type="button" className="btn btn--primary" onClick={confirmImport}>确认导入</button>
              <button type="button" className="btn btn--soft" onClick={() => setPendingImport(null)}>先不导入</button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        opened={resetOpen}
        onClose={() => setResetOpen(false)}
        centered
        title="清空本机的全部学习进度？"
        classNames={{ title: 'modal-title', body: 'modal-body' }}
      >
        <div className="confirm-copy">
          <p>经验值、错题本、徽章和当前关卡进度都会归零。这个操作撤销不了；建议先导出一份备份。</p>
          <div className="confirm-stats">
            <span><Icon name="zap" size={14} /> 当前 {summary.xp} XP</span>
            <span><Icon name="book-marked" size={14} /> {summary.mistakes} 道待复习错题</span>
          </div>
          <div className="confirm-actions">
            <button type="button" className="btn btn--danger" onClick={confirmReset}>确认清空</button>
            <button type="button" className="btn btn--soft" onClick={() => setResetOpen(false)}>保留进度</button>
          </div>
        </div>
      </Modal>
    </>
  );
}
