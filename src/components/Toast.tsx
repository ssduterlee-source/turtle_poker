interface ToastProps {
  id: number;
  message: string;
}

export function Toast({ id, message }: ToastProps) {
  return (
    <div key={id} className="toast" role="status" aria-live="polite">
      {message}
    </div>
  );
}