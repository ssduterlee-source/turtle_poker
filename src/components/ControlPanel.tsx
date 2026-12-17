import type { Mode, Status } from '../game/types';

interface ControlPanelProps {
  mode: Mode;
  status: Status;
  busy: boolean;
  canUndo: boolean;
  zoomed: boolean;
  onNewGame: () => void;
  onReplay: () => void;
  onUndo: () => void;
  onHint: () => void;
  onPeek: () => void;
  onRules: () => void;
  onToggleZoom: () => void;
}

export function ControlPanel({
  mode,
  status,
  busy,
  canUndo,
  zoomed,
  onNewGame,
  onReplay,
  onUndo,
  onHint,
  onPeek,
  onRules,
  onToggleZoom,
}: ControlPanelProps) {
  const playable = status === 'playing' && !busy;

  return (
    <nav className="control-panel" aria-label="游戏操作">
      <button type="button" className="ctrl-btn" onClick={onNewGame} disabled={busy}>
        <span className="ctrl-icon">✦</span>
        新游戏
      </button>
      <button type="button" className="ctrl-btn" onClick={onReplay} disabled={busy}>
        <span className="ctrl-icon">↻</span>
        重玩本局
      </button>
      <button
        type="button"
        className="ctrl-btn"
        onClick={onUndo}
        disabled={busy || !canUndo}
      >
        <span className="ctrl-icon">↶</span>
        撤销
      </button>
      <button
        type="button"
        className="ctrl-btn"
        onClick={onHint}
        disabled={!playable}
      >
        <span className="ctrl-icon">◎</span>
        提示
      </button>
      {mode === 'peek' ? (
        <button
          type="button"
          className="ctrl-btn ctrl-btn--peek"
          onClick={onPeek}
          disabled={!playable}
        >
          <span className="ctrl-icon">◉</span>
          窥看
        </button>
      ) : null}
      <button type="button" className="ctrl-btn" onClick={onToggleZoom}>
        <span className="ctrl-icon">{zoomed ? '⤡' : '⤢'}</span>
        {zoomed ? '适应' : '放大'}
      </button>
      <button type="button" className="ctrl-btn" onClick={onRules}>
        <span className="ctrl-icon">?</span>
        规则
      </button>
    </nav>
  );
}