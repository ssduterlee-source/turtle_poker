import { RULES_SECTIONS } from '../game/copy';
import { DialogShell } from './DialogShell';

interface RulesDialogProps {
  onClose: () => void;
}

export function RulesDialog({ onClose }: RulesDialogProps) {
  return (
    <DialogShell onClose={onClose} labelledBy="rules-dialog-title" className="rules-dialog">
      <div className="dialog-head">
        <div>
          <p className="dialog-eyebrow">HOW TO PLAY</p>
          <h2 id="rules-dialog-title">玩法说明</h2>
        </div>
        <button type="button" className="icon-close" onClick={onClose} aria-label="关闭">
          ×
        </button>
      </div>
      <div className="rules-body">
        {RULES_SECTIONS.map((section) => (
          <section key={section.title}>
            <h3>{section.title}</h3>
            <p>{section.body}</p>
          </section>
        ))}
        <p className="rules-note">
          开局即卡局也是合法牌局，不会自动重新洗牌。随机牌局不保证一定能通关。
        </p>
      </div>
      <div className="dialog-actions">
        <button type="button" className="btn btn--primary" onClick={onClose}>
          知道了
        </button>
      </div>
    </DialogShell>
  );
}