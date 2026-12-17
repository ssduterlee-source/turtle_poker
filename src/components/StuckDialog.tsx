import { useEffect } from 'react';
import { playFailureSound } from '../game/feedback';
import { DialogShell } from './DialogShell';

interface StuckDialogProps {
  removed: number;
  canUndo: boolean;
  onUndo: () => void;
  onReplay: () => void;
  onNewGame: () => void;
  onClose: () => void;
}

export function StuckDialog({
  removed,
  canUndo,
  onUndo,
  onReplay,
  onNewGame,
  onClose,
}: StuckDialogProps) {
  useEffect(() => {
    playFailureSound();
  }, []);

  return (
    <DialogShell onClose={onClose} labelledBy="stuck-dialog-title" className="stuck-dialog">
      <div className="dialog-head">
        <div>
          <p className="dialog-eyebrow">NO MOVES</p>
          <h2 id="stuck-dialog-title">当前无可消除的对子</h2>
        </div>
        <button type="button" className="icon-close" onClick={onClose} aria-label="关闭">
          ×
        </button>
      </div>
      <p className="confirm-description">
        还剩 {54 - removed} 张牌，但当前所有可操作明牌之间没有合法配对。可以撤销上一步，或重开一局。
      </p>
      <div className="dialog-actions dialog-actions--stack">
        <button type="button" className="btn btn--primary" onClick={onUndo} disabled={!canUndo}>
          撤销上一步
        </button>
        <button type="button" className="btn btn--secondary" onClick={onReplay}>
          重玩本局
        </button>
        <button type="button" className="btn btn--ghost" onClick={onNewGame}>
          新游戏
        </button>
      </div>
      <button type="button" className="text-btn stuck-dialog__inspect" onClick={onClose}>
        先看看牌局
      </button>
    </DialogShell>
  );
}