export function Toast({ toast }) {
  if (!toast) return null;
  return (
    <div role="status" aria-live="polite" className={`toast ${toast.type === 'error' ? 'error' : ''}`}>
      {toast.message}
    </div>
  );
}
