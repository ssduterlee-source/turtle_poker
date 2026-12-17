import { useEffect, type MouseEvent, type ReactNode } from 'react';

interface DialogShellProps {
  children: ReactNode;
  onClose?: () => void;
  className?: string;
  labelledBy?: string;
}

export function DialogShell({
  children,
  onClose,
  className = '',
  labelledBy,
}: DialogShellProps) {
  useEffect(() => {
    if (!onClose) return;
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  const handleBackdrop = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) onClose?.();
  };

  return (
    <div className="modal-backdrop" onMouseDown={handleBackdrop}>
      <section
        className={`modal-card ${className}`.trim()}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
      >
        {children}
      </section>
    </div>
  );
}