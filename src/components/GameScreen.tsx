import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { formatDuration, modeLabel } from '../game/format';
import { BOARD_HEIGHT, BOARD_WIDTH } from '../game/layout';
import { getRemovedCount, getSteps } from '../game/session';
import type { Session, Status } from '../game/types';
import { Board } from './Board';
import { ControlPanel } from './ControlPanel';

interface GameScreenProps {
  session: Session;
  status: Status;
  elapsedMs: number;
  busy: boolean;
  hintIds: [string, string] | null;
  stuckOpen: boolean;
  onCardClick: (cardId: string) => void;
  onNewGame: () => void;
  onReplay: () => void;
  onUndo: () => void;
  onHint: () => void;
  onPeek: () => void;
  onRules: () => void;
  onExit: () => void;
}

export function GameScreen({
  session,
  status,
  elapsedMs,
  busy,
  hintIds,
  stuckOpen,
  onCardClick,
  onNewGame,
  onReplay,
  onUndo,
  onHint,
  onPeek,
  onRules,
  onExit,
}: GameScreenProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [stageSize, setStageSize] = useState({ width: 0, height: 0 });
  const [zoomed, setZoomed] = useState(false);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const update = () => {
      setStageSize({ width: stage.clientWidth, height: stage.clientHeight });
    };
    update();

    const observer = new ResizeObserver(update);
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    setZoomed(false);
  }, [session.createdAt]);

  const widthFit = Math.max(0.1, (stageSize.width - 16) / BOARD_WIDTH);
  const heightFit = Math.max(0.1, (stageSize.height - 10) / BOARD_HEIGHT);
  const fitScale = Math.min(widthFit, heightFit, 1.15);
  const zoomScale = Math.min(1.6, Math.max(fitScale, widthFit * 1.35));
  const scale = zoomed ? zoomScale : fitScale;

  const removed = getRemovedCount(session);
  const steps = getSteps(session);
  const canUndo = session.history.length > 0;
  const boardKey = `${session.createdAt}:${session.dealOrder[0]?.id ?? ''}:${
    session.dealOrder[53]?.id ?? ''
  }`;

  return (
    <div className="game-screen">
      <header className="game-header">
        <div className="game-brand">
          <span className="game-brand__title">王八阵</span>
          <span className={`mode-chip mode-chip--${session.mode}`}>{modeLabel(session.mode)}</span>
        </div>
        <div className="hud" aria-label="牌局状态">
          <div className="hud-item">
            <b>{removed}</b>
            <span>/54</span>
          </div>
          <div className="hud-item">
            <b>{steps}</b>
            <span>步</span>
          </div>
          <div className="hud-item hud-item--time">
            <b>{formatDuration(elapsedMs)}</b>
          </div>
        </div>
        <button type="button" className="exit-btn" onClick={onExit}>
          退出
        </button>
      </header>

      <main
        className={`board-stage${zoomed ? ' board-stage--zoomed' : ''}`}
        ref={stageRef}
      >
        <div
          className="board-scale"
          style={{ width: BOARD_WIDTH * scale, height: BOARD_HEIGHT * scale }}
        >
          <div className="board-scale__inner" style={{ transform: `scale(${scale})` }}>
            <Board
              key={boardKey}
              cards={session.cards}
              selectedId={session.selectedId}
              hintIds={hintIds}
              status={status}
              busy={busy}
              onCardClick={onCardClick}
            />
          </div>
        </div>
      </main>

      {status === 'stuck' && !stuckOpen ? (
        <div className="stuck-banner" role="status">
          <div className="stuck-banner__text">
            <strong>当前无可消除的对子</strong>
            <span>可以撤销上一步，或重新开始。</span>
          </div>
          <div className="stuck-banner__actions">
            <button type="button" onClick={onUndo} disabled={!canUndo}>
              撤销
            </button>
            <button type="button" onClick={onReplay}>
              重玩本局
            </button>
            <button type="button" onClick={onNewGame}>
              新游戏
            </button>
          </div>
        </div>
      ) : null}

      <ControlPanel
        mode={session.mode}
        status={status}
        busy={busy}
        canUndo={canUndo}
        zoomed={zoomed}
        onNewGame={onNewGame}
        onReplay={onReplay}
        onUndo={onUndo}
        onHint={onHint}
        onPeek={onPeek}
        onRules={onRules}
        onToggleZoom={() => setZoomed((value) => !value)}
      />
    </div>
  );
}