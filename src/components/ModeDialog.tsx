import { useState } from 'react';
import type { Mode } from '../game/types';
import { DialogShell } from './DialogShell';

interface ModeDialogProps {
  hasSession: boolean;
  defaultMode: Mode;
  onStart: (mode: Mode) => void;
  onClose: () => void;
}

const MODE_OPTIONS: Array<{
  mode: Mode;
  title: string;
  tag: string;
  description: string;
  points: string[];
}> = [
  {
    mode: 'strict',
    title: '严格模式',
    tag: '只看明牌',
    description: '不查看任何尚未解锁的背面牌，只靠明牌和叠压关系判断。',
    points: ['原汁原味的拆阵体验', '不能窥看下层', '胜负全靠推理与运气'],
  },
  {
    mode: 'peek',
    title: '窥牌模式',
    tag: '可看下一层',
    description: '可以查看候选明牌直接压着的下一层牌，但不翻牌、不解锁。',
    points: ['更适合第一次玩', '窥看只展示信息', '仍然不能查看更深层'],
  },
];

export function ModeDialog({ hasSession, defaultMode, onStart, onClose }: ModeDialogProps) {
  const [selected, setSelected] = useState<Mode>(defaultMode);

  return (
    <DialogShell onClose={onClose} labelledBy="mode-dialog-title" className="mode-dialog">
      <div className="dialog-head">
        <div>
          <p className="dialog-eyebrow">NEW ROUND</p>
          <h2 id="mode-dialog-title">选择本局模式</h2>
        </div>
        <button type="button" className="icon-close" onClick={onClose} aria-label="关闭">
          ×
        </button>
      </div>

      {hasSession ? (
        <p className="dialog-warning">开始新游戏会放弃当前牌局，统计中已记录的开局不会回退。</p>
      ) : null}

      <div className="mode-options">
        {MODE_OPTIONS.map((option) => (
          <button
            key={option.mode}
            type="button"
            className={`mode-option${selected === option.mode ? ' is-selected' : ''}`}
            aria-pressed={selected === option.mode}
            onClick={() => setSelected(option.mode)}
          >
            <span className="mode-option__head">
              <b>{option.title}</b>
              <em>{option.tag}</em>
            </span>
            <span className="mode-option__desc">{option.description}</span>
            <span className="mode-option__points">
              {option.points.map((point) => (
                <span key={point}>{point}</span>
              ))}
            </span>
          </button>
        ))}
      </div>

      <div className="dialog-actions">
        <button type="button" className="btn btn--ghost" onClick={onClose}>
          取消
        </button>
        <button type="button" className="btn btn--primary" onClick={() => onStart(selected)}>
          开始游戏
        </button>
      </div>
    </DialogShell>
  );
}