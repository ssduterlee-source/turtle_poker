import { DialogShell } from './DialogShell';

interface ConfirmDialogProps {
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  cancelLabel = '取消',
  danger = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <DialogShell onClose={onCancel} labelledBy="confirm-dialog-title" className="confirm-dialog">
      <div className="dialog-head">
        <div>
          <p className="dialog-eyebrow">{danger ? 'PLEASE CONFIRM' : 'CONFIRM'}</p>
          <h2 id="confirm-dialog-title">{title}</h2>
        </div>
      </div>
      <p className="confirm-description">{description}</p>
      <div className="dialog-actions">
        <button type="button" className="btn btn--ghost" onClick={onCancel}>
          {cancelLabel}
        </button>
        <button
          type="button"
          className={`btn ${danger ? 'btn--danger' : 'btn--primary'}`}
          onClick={onConfirm}
        >
          {confirmLabel}
        </button>
      </div>
    </DialogShell>
  );
}